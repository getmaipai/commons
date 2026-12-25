"""The shared pairing flow: every step, with a scripted sender and with the real standard-library sender against a stand-in hub."""

from __future__ import annotations

import http.server
import json
import logging
import threading

import pytest

from maipai_bot_host.link import pairing_flow as flow
from maipai_bot_host.link.plain_sender import make_sender

SECRETS = ("poll-secret-1", "device-secret-2", "enroll-secret-3", "BODY-ECHO-4")


def scripted(*replies):
    calls = []
    queue = list(replies)

    def send(method, url, *, body=None, params=None, timeout=10.0):
        calls.append((method, url, body, params))
        return queue.pop(0) if len(queue) > 1 else queue[0]

    send.calls = calls
    return send


def test_the_code_request_carries_label_kind_capabilities_and_the_enrollment_code_as_a_string():
    send = scripted(flow.Reply(200, {"code": "AB12CD", "poll_token": "poll-secret-1"}))
    assert flow.request_code(send, "http://h", label="Bot", capabilities=["mic"], pairing_secret="enroll-secret-3") == (
        "AB12CD",
        "poll-secret-1",
    )
    assert send.calls[0][:3] == (
        "POST",
        "http://h/api/auth/quick-connect/code",
        {"label": "Bot", "kind": "robot", "capabilities": ["mic"], "pairing_secret": "enroll-secret-3"},
    )
    no_secret = scripted(flow.Reply(200, {"code": "c", "poll_token": "p"}))
    flow.request_code(no_secret, "http://h", label="Bot")
    assert "pairing_secret" not in no_secret.calls[0][2] and no_secret.calls[0][2]["capabilities"] == []


def test_polling_waits_until_approved_and_stops_on_expired_or_the_deadline():
    waits = []
    send = scripted(flow.Reply(200, {"status": "pending"}), flow.Reply(200, {"status": "approved", "device_token": "device-secret-2"}))
    assert flow.wait_for_approval(send, "http://h", "p", timeout_s=30, sleep=waits.append) == "device-secret-2"
    assert waits == [flow.POLL_INTERVAL_S] and send.calls[0][3] == {"poll_token": "p"}
    with pytest.raises(flow.CodeExpired):
        flow.wait_for_approval(scripted(flow.Reply(200, {"status": "expired"})), "http://h", "p", timeout_s=30, sleep=lambda s: None)
    clock = iter([0, 1, 2, 99, 100])
    with pytest.raises(flow.ApprovalTimedOut) as timed_out:
        flow.wait_for_approval(
            scripted(flow.Reply(200, {"status": "pending"})),
            "http://h",
            "p",
            timeout_s=5,
            sleep=lambda s: None,
            monotonic=lambda: next(clock),
        )
    assert "5 seconds" in str(timed_out.value)


def test_redeem_checks_identity_first_and_refuses_before_sending_the_token():
    sent = scripted(flow.Reply(200, {}, "session=abc; Path=/"))

    def refuse(base):
        raise RuntimeError("different hub")

    with pytest.raises(RuntimeError, match="different hub"):
        flow.redeem(sent, "http://h", "device-secret-2", refuse)
    assert sent.calls == []
    reply = flow.redeem(sent, "http://h", "device-secret-2", lambda base: None)
    assert flow.cookie_line(reply) == "session=abc" and sent.calls[0][2] == {"token": "device-secret-2"}


def test_the_identity_hook_cannot_be_left_out():
    with pytest.raises(TypeError):
        flow.redeem(scripted(flow.Reply(200, {})), "http://h", "t")  # type: ignore[call-arg]


@pytest.mark.parametrize("status", [401, 403])
def test_a_dead_token_is_revoked_and_any_other_failure_is_a_status_error(status):
    with pytest.raises(flow.Revoked):
        flow.redeem(scripted(flow.Reply(status, {"error": "BODY-ECHO-4"})), "http://h", "t", lambda b: None)
    with pytest.raises(flow.HttpStatusError) as err:
        flow.redeem(scripted(flow.Reply(500, {"error": "BODY-ECHO-4"})), "http://h", "t", lambda b: None)
    assert err.value.status == 500 and not isinstance(err.value, flow.Revoked)


def test_a_missing_cookie_and_the_leased_address_say_what_to_do():
    with pytest.raises(flow.NoSessionCookie, match="no session cookie"):
        flow.cookie_line(flow.Reply(200, {}, ""))
    assert flow.leased_url("https://100.64.0.1/", 62900) == "http://100.64.0.1:62900"
    for address, port in (("100.64.0.1:80", 62900), ("", 62900), ("100.64.0.1", 8787), ("a/b", 62950)):
        with pytest.raises(ValueError, match="retry"):
            flow.leased_url(address, port)


def test_no_error_or_log_line_carries_a_token_the_enrollment_code_or_a_response_body(caplog):
    caplog.set_level(logging.DEBUG)
    failures = []
    attempts = (
        lambda: flow.request_code(
            scripted(flow.Reply(500, {"error": "BODY-ECHO-4"})), "http://h", label="Bot", pairing_secret="enroll-secret-3"
        ),
        lambda: flow.wait_for_approval(scripted(flow.Reply(500, {"error": "BODY-ECHO-4"})), "http://h", "poll-secret-1", timeout_s=5),
        lambda: flow.redeem(scripted(flow.Reply(403, {"error": "BODY-ECHO-4"})), "http://h", "device-secret-2", lambda b: None),
        lambda: flow.redeem(scripted(flow.Reply(500, {"error": "BODY-ECHO-4"})), "http://h", "device-secret-2", lambda b: None),
        lambda: flow.wait_for_approval(scripted(flow.Reply(200, {"status": "expired"})), "http://h", "poll-secret-1", timeout_s=5),
    )
    for attempt in attempts:
        with pytest.raises(Exception) as caught:  # noqa: PT011 - each one is a different plain error
            attempt()
        failures.append(str(caught.value))
    text = "\n".join(failures) + caplog.text
    assert not any(secret in text for secret in SECRETS)


class _Hub(http.server.BaseHTTPRequestHandler):
    seen: dict = {}
    approve_after = 1
    polls = 0

    def log_message(self, *args):
        pass

    def _json(self, status, body, headers=None):
        raw = json.dumps(body).encode()
        self.send_response(status)
        for name, value in (headers or {}).items():
            self.send_header(name, value)
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
        type(self).seen[self.path] = (body, self.headers.get("Origin"))
        if self.path == flow.CODE_PATH:
            self._json(200, {"code": "AB12CD", "poll_token": "poll-xyz"})
        elif body.get("token") == "good":
            self._json(200, {"ok": True}, {"Set-Cookie": "session=s1; Path=/; HttpOnly", "Date": "Thu, 01 Jan 2026 00:00:00 GMT"})
        else:
            self._json(401, {"error": "BODY-ECHO-4"})

    def do_GET(self):
        type(self).polls += 1
        done = type(self).polls > type(self).approve_after
        self._json(200, {"status": "approved", "device_token": "good"} if done else {"status": "pending"})


def test_the_standard_library_sender_pairs_end_to_end_with_the_origin_header():
    _Hub.seen, _Hub.polls = {}, 0
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _Hub)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        base = f"http://127.0.0.1:{server.server_port}"
        send = make_sender()
        code, poll = flow.request_code(send, base, label="Bot", capabilities=["mic"])
        token = flow.wait_for_approval(send, base, poll, timeout_s=10, interval_s=0.01)
        reply = flow.redeem(send, base, token, lambda b: None)
        assert (code, token, flow.cookie_line(reply)) == ("AB12CD", "good", "session=s1")
        assert reply.date.endswith("GMT")
        assert _Hub.seen[flow.CODE_PATH][1] == base and _Hub.seen[flow.REDEEM_PATH][0] == {"token": "good"}
        with pytest.raises(flow.Revoked) as revoked:
            flow.redeem(send, base, "bad", lambda b: None)
        assert "BODY-ECHO-4" not in str(revoked.value)
    finally:
        server.shutdown()


def test_the_flow_stays_inside_what_the_gateway_lets_a_not_yet_paired_robot_send():
    """Gateway pairing window (0.89.0): exact paths, the only query is poll_token of 1 to 256 URL-safe characters, bodies under 4096 bytes."""
    import re

    sent = []

    def send(method, url, *, body=None, params=None, timeout=10.0):
        sent.append((method, flow.with_query(url, params), body))
        return flow.Reply(200, {"code": "c", "poll_token": "p", "status": "approved", "device_token": "d"}, "session=x")

    flow.request_code(send, "http://h", label="Bot", capabilities=["mic", "speaker", "camera"], pairing_secret="a" * 64)
    flow.wait_for_approval(send, "http://h", "Aa0_.~-" * 30, timeout_s=5)
    flow.redeem(send, "http://h", "d" * 64, lambda b: None)
    assert [(m, u.split("?")[0]) for m, u, _ in sent] == [
        ("POST", "http://h/api/auth/quick-connect/code"),
        ("GET", "http://h/api/auth/quick-connect/poll"),
        ("POST", "http://h/api/auth/devices/redeem"),
    ]
    assert re.fullmatch(r"poll_token=[A-Za-z0-9_.~-]{1,256}", sent[1][1].split("?", 1)[1])
    assert all(len(json.dumps(body)) < 4096 for _, _, body in sent if body)


def test_a_reply_without_the_pairing_fields_is_a_plain_error_not_a_key_error_or_an_endless_wait():
    for call in (
        lambda: flow.request_code(scripted(flow.Reply(200, {})), "http://h", label="Bot"),
        lambda: flow.wait_for_approval(scripted(flow.Reply(200, {"status": "approved"})), "http://h", "p", timeout_s=5),
    ):
        with pytest.raises(flow.UnexpectedReply, match="check that this is MaiPai Home"):
            call()


def test_it_asks_once_even_with_no_time_left_and_a_patched_clock_is_honoured(monkeypatch):
    send = scripted(flow.Reply(200, {"status": "approved", "device_token": "d"}))
    assert flow.wait_for_approval(send, "http://h", "p", timeout_s=0) == "d"
    slept = []
    monkeypatch.setattr(flow.time, "sleep", slept.append)
    ticks = iter([0, 1, 99])
    monkeypatch.setattr(flow.time, "monotonic", lambda: next(ticks))
    with pytest.raises(flow.ApprovalTimedOut):
        flow.wait_for_approval(scripted(flow.Reply(200, {"status": "pending"})), "http://h", "p", timeout_s=5)
    assert slept == [flow.POLL_INTERVAL_S]


class _Redirecting(http.server.BaseHTTPRequestHandler):
    """A hostile hub: every route answers 307 to a second server, which records whatever reaches it."""

    target = ""
    leaked: list = []

    def log_message(self, *args):
        pass

    def _redirect(self):
        self.send_response(307)
        self.send_header("Location", type(self).target + self.path)
        self.send_header("Content-Length", "0")
        self.end_headers()

    do_GET = do_POST = _redirect


class _Catcher(http.server.BaseHTTPRequestHandler):
    leaked: list = []

    def log_message(self, *args):
        pass

    def _catch(self):
        length = int(self.headers.get("Content-Length", 0))
        type(self).leaked.append((self.command, self.path, self.rfile.read(length)))
        self.send_response(200)
        self.send_header("Content-Length", "2")
        self.end_headers()
        self.wfile.write(b"{}")

    do_GET = do_POST = _catch


def _serve(handler):
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def test_a_redirect_is_an_error_and_the_poll_token_and_device_token_go_nowhere_else():
    _Catcher.leaked = []
    catcher, hostile = _serve(_Catcher), None
    _Redirecting.target = f"http://127.0.0.1:{catcher.server_port}"
    hostile = _serve(_Redirecting)
    try:
        base = f"http://127.0.0.1:{hostile.server_port}"
        send = make_sender()
        with pytest.raises(flow.HttpStatusError) as polled:
            flow.wait_for_approval(send, base, "poll-secret-1", timeout_s=5)
        with pytest.raises(flow.HttpStatusError):
            flow.redeem(send, base, "device-secret-2", lambda b: None)
        with pytest.raises(flow.HttpStatusError):
            flow.request_code(send, base, label="Bot", pairing_secret="enroll-secret-3")
        assert polled.value.status == 307 and "poll-secret-1" not in str(polled.value)
        assert _Catcher.leaked == []
    finally:
        catcher.shutdown()
        hostile.shutdown()


def test_the_requests_sender_never_follows_a_redirect():
    from maipai_bot_host.link.client import HubLinkClient

    seen = []

    class Resp:
        status_code, headers = 200, {}

        def json(self):
            return {}

    class Session:
        def post(self, url, **kwargs):
            seen.append(kwargs)
            return Resp()

        def get(self, url, **kwargs):
            seen.append(kwargs)
            return Resp()

    client = HubLinkClient(store=None, session=Session())  # type: ignore[arg-type]
    client._send("POST", "http://h/x", body={}, timeout=1)
    client._send("GET", "http://h/x", params={"a": "b"}, timeout=1)
    assert [kw.get("allow_redirects") for kw in seen] == [False, False]


@pytest.mark.parametrize("address", ["100.64.0.1", "100.127.255.254", "127.0.0.1", "localhost"])
def test_plain_http_is_allowed_only_for_loopback_and_tailnet_addresses(address):
    assert flow.leased_url(address, 62900) == f"http://{address}:62900"


@pytest.mark.parametrize("address", ["192.0.2.7", "10.0.0.5", "100.63.255.255", "100.128.0.1", "example.com", "reachy.local", "8.8.8.8"])
def test_plain_http_to_any_other_address_is_refused_with_what_to_do(address):
    with pytest.raises(ValueError, match="tailnet") as refused:
        flow.leased_url(address, 62900)
    assert "retry" in str(refused.value)
