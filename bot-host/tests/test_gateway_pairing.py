"""Gateway pairing exception: the one-time code is the credential, so every guard around it has a test that fails without it."""

import asyncio
import json
import logging
from pathlib import Path

from maipai_bot_host.gateway import Gateway

SPEC = Path(__file__).parents[2] / "spec/vocab/robot-network.json"
CODE = "c0de" * 16  # a stand-in for the 64 hex character enrollment code
APPROVED = json.dumps({"status": "approved", "device_token": "t"}).encode()


async def _session(requests, *, roles=("control",), open_window=True, open_other=False, home_body=b"{}", **kw):
    """Send each raw request in turn through a gateway to a fake Home; return (replies, home_seen, gateway)."""
    seen = []

    async def home(reader, writer):
        data = await reader.readuntil(b"\r\n\r\n")
        length = (
            int([ln for ln in data.split(b"\r\n") if ln.lower().startswith(b"content-length")][0].split(b":")[1])
            if b"ontent-" in data
            else 0
        )
        data += await reader.readexactly(length) if length else b""
        seen.append(data)
        body = APPROVED if b"/poll" in data.split(b"\r\n")[0] else home_body
        writer.write(b"HTTP/1.1 200 OK\r\nContent-Length: " + str(len(body)).encode() + b"\r\n\r\n" + body)
        await writer.drain()
        writer.close()

    server = await asyncio.start_server(home, "127.0.0.1", 0)
    gateway = Gateway.from_spec(
        SPEC, roles=set(roles), device_id="robot-a", home_port=server.sockets[0].getsockname()[1], enforce_range=False, **kw
    )
    replies = []
    async with gateway.serve("127.0.0.1", 0) as listener:
        port = listener.sockets[0].getsockname()[1]
        if open_window:
            gateway.open_pairing(port)
        if open_other:
            gateway.open_pairing(port + 1)
        for raw in requests:
            reader, writer = await asyncio.open_connection("127.0.0.1", port)
            writer.write(raw.replace(b"{port}", str(port).encode()))
            await writer.drain()
            replies.append(await reader.read())
            writer.close()
    server.close()
    await server.wait_closed()
    gateway.test_port = port
    return replies, seen, gateway


def run(requests, **kw):
    return asyncio.run(_session(requests, **kw))


def post(path, body=b"", extra=""):
    return (
        f"POST {path} HTTP/1.1\r\nHost: 127.0.0.1:{{port}}\r\nContent-Type: application/json\r\nContent-Length: {len(body)}\r\n{extra}\r\n"
    ).encode() + body


def get(path):
    return f"GET {path} HTTP/1.1\r\nHost: 127.0.0.1:{{port}}\r\n\r\n".encode()


def status(reply):
    return int(reply.split(b" ", 2)[1])


CODE_BODY = json.dumps({"label": "Reachy", "kind": "robot", "pairing_secret": CODE}).encode()


def test_the_code_route_is_closed_until_a_window_is_opened():
    replies, seen, _ = run([post("/api/auth/quick-connect/code", CODE_BODY)], open_window=False)
    assert status(replies[0]) == 404 and seen == []


def test_an_open_window_forwards_code_poll_and_redeem_without_any_token():
    replies, seen, _ = run(
        [
            post("/api/auth/quick-connect/code", CODE_BODY),
            get("/api/auth/quick-connect/poll?poll_token=abc-123"),
            post("/api/auth/devices/redeem", b'{"token":"t"}'),
        ]
    )
    assert [status(r) for r in replies] == [200, 200, 200] and len(seen) == 3


def test_a_paired_robot_is_refused_once_home_approves_the_poll():
    replies, seen, gateway = run(
        [
            post("/api/auth/quick-connect/code", CODE_BODY),
            get("/api/auth/quick-connect/poll?poll_token=abc"),
            post("/api/auth/quick-connect/code", CODE_BODY),
        ]
    )
    assert [status(r) for r in replies] == [200, 200, 404]
    assert len(seen) == 2 and not gateway.pairing_is_open(gateway.test_port)


def test_another_robots_port_is_refused():
    # The window is open for a different port number only; this robot's port stays closed.
    replies, seen, _ = run([post("/api/auth/quick-connect/code", CODE_BODY)], open_window=False, open_other=True)
    assert status(replies[0]) == 404 and seen == []


def test_a_port_for_another_role_never_reaches_the_pairing_routes():
    replies, seen, _ = run([post("/api/auth/quick-connect/code", CODE_BODY), post("/api/auth/devices/redeem", b"{}")], roles=("voice",))
    assert [status(r) for r in replies] == [404, 404] and seen == []


def test_wrong_methods_are_refused_even_with_the_window_open():
    replies, seen, _ = run(
        [
            get("/api/auth/quick-connect/code"),
            post("/api/auth/quick-connect/poll?poll_token=a"),
            get("/api/auth/devices/redeem"),
            b"PUT /api/auth/quick-connect/code HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nContent-Length: 0\r\n\r\n",
        ]
    )
    assert all(status(r) == 404 for r in replies) and seen == []


def test_query_smuggling_is_refused():
    replies, seen, _ = run(
        [
            post("/api/auth/quick-connect/code?x=1", CODE_BODY),
            post("/api/auth/devices/redeem?token=t", b"{}"),
            get("/api/auth/quick-connect/poll?poll_token=a&role=admin"),
            get("/api/auth/quick-connect/poll?token=a"),
            get("/api/auth/quick-connect/poll?poll_token=a%0d%0aX:1"),
            get("/api/auth/quick-connect/poll"),
        ]
    )
    assert all(status(r) == 404 for r in replies) and seen == []


def test_an_oversize_body_is_refused_before_it_is_read():
    big = b'{"pairing_secret":"' + b"a" * 5000 + b'"}'
    replies, seen, _ = run([post("/api/auth/quick-connect/code", big), post("/api/auth/devices/redeem", big)])
    assert [status(r) for r in replies] == [413, 413] and seen == []


def test_pairing_requests_are_rate_limited_per_port():
    replies, seen, _ = run([post("/api/auth/quick-connect/code", CODE_BODY)] * 4, pairing_limit=3)
    assert [status(r) for r in replies] == [200, 200, 200, 429] and len(seen) == 3


def test_the_code_never_appears_in_a_log_line_or_a_reply(caplog):
    with caplog.at_level(logging.DEBUG):
        replies, _, _ = run([post("/api/auth/quick-connect/code", CODE_BODY), post("/api/auth/quick-connect/code?x=1", CODE_BODY)])
    assert CODE not in caplog.text
    assert all(CODE.encode() not in r for r in replies[1:])


def test_normal_routes_still_need_a_credential_while_the_window_is_open():
    replies, seen, _ = run([post("/api/turn", b"{}")])
    assert status(replies[0]) == 401 and seen == []
