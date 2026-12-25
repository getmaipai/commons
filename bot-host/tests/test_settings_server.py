"""The shared settings server, local guard and QR helper, with a fake backend and a fake bot identity."""

from __future__ import annotations

import http.client
import json
import re
from pathlib import Path

import pytest

from maipai_bot_host import identity, local_guard, seams, settings_server, settings_ui_p_qr
from maipai_bot_host.identity import BotIdentity

SRC = Path(__file__).resolve().parents[1] / "src" / "maipai_bot_host"


class FakeBackend:
    language = "en"
    token_access = "token-scope"

    def __init__(self) -> None:
        self.posts: list[tuple[str, dict, object]] = []
        self.gets: list[tuple[str, object]] = []

    def route_get(self, path, lang, admin, query):
        self.gets.append((path, admin))
        if path == "/settings":
            return 200, "text/html; charset=utf-8", b"<p>ok</p>"
        return None

    def route_post(self, path, body, admin):
        self.posts.append((path, dict(body), admin))
        return 200, {"ok": True}


@pytest.fixture(autouse=True)
def _wiring():
    old_ident = identity._current
    old_seams = (seams.settings_body_limit, seams.settings_prepare_body, seams.settings_backend_factory)
    identity._current = BotIdentity(command="fakebot", api_prefix="/api/fakebot", settings_port_env="FAKEBOT_PORT")
    seams.settings_body_limit = seams.settings_prepare_body = seams.settings_backend_factory = None
    yield
    identity._current = old_ident
    seams.settings_body_limit, seams.settings_prepare_body, seams.settings_backend_factory = old_seams


@pytest.fixture
def server(tmp_path):
    backend = FakeBackend()
    auth = local_guard.SettingsAuth(tmp_path / "token")
    srv = settings_server.SettingsServer(backend, port=0, auth=auth)
    srv.start()
    srv.fake = backend
    yield srv
    srv.stop()


def _call(srv, method="GET", path="/settings", headers=None, body=None, peer_headers=True):
    conn = http.client.HTTPConnection("127.0.0.1", srv.port, timeout=5)
    hdrs = dict(headers or {})
    conn.putrequest(method, path, skip_host=True)
    conn.putheader("Host", hdrs.pop("Host", f"127.0.0.1:{srv.port}"))
    for key, value in hdrs.items():
        conn.putheader(key, value)
    if body is not None:
        conn.putheader("Content-Length", str(len(body)))
    conn.endheaders(body)
    resp = conn.getresponse()
    data = resp.read()
    return resp, data


def test_loopback_answers_200(server):
    resp, data = _call(server)
    assert resp.status == 200 and b"ok" in data
    assert server.fake.gets == [("/settings", True)]


def test_non_local_peer_without_token_is_refused(server):
    # A proxy header makes the request non-local; without the token it is refused with the login advice.
    resp, data = _call(server, headers={"X-Forwarded-For": "10.0.0.5"})
    assert resp.status == 401
    assert "fakebot settings-token" in json.loads(data)["error"]
    assert server.fake.gets == []


def test_token_login_sets_cookie(server):
    resp, _ = _call(server, path=f"/settings?token={server.auth.token}", headers={"X-Forwarded-For": "10.0.0.5"})
    assert resp.status == 200
    assert f"{local_guard.COOKIE}={server.auth.token}" in resp.getheader("Set-Cookie")
    assert server.fake.gets[-1][1] == "token-scope"
    resp, _ = _call(server, headers={"X-Forwarded-For": "10.0.0.5", "Cookie": f"{local_guard.COOKIE}={server.auth.token}"})
    assert resp.status == 200


def _declare(srv, path, length: int):
    """POST that only declares a body of ``length`` bytes: a refused body is never read, so none is sent."""
    conn = http.client.HTTPConnection("127.0.0.1", srv.port, timeout=5)
    conn.putrequest("POST", path, skip_host=True)
    conn.putheader("Host", f"127.0.0.1:{srv.port}")
    conn.putheader("Content-Type", "application/json")
    conn.putheader("Content-Length", str(length))
    conn.endheaders()
    resp = conn.getresponse()
    return resp, resp.read()


def _post(srv, path, payload: bytes, **headers):
    h = {"Content-Type": "application/json", **headers}
    return _call(srv, "POST", path, h, payload)


def test_body_over_limit_gets_413(server):
    resp, _ = _declare(server, "/api/x", local_guard.MAX_JSON_BODY + 10)
    assert resp.status == 413
    resp, _ = _post(server, "/api/x", b'{"x":1}')
    assert resp.status == 200


def test_body_limit_hook_raises_the_cap(server):
    seams.set_settings_body_limit(lambda path: 4 * local_guard.MAX_JSON_BODY if path.endswith("/big") else None)
    size = local_guard.MAX_JSON_BODY + 10
    assert _declare(server, "/api/x", size)[0].status == 413
    assert _declare(server, "/api/big", 5 * local_guard.MAX_JSON_BODY)[0].status == 413
    big = b'{"x":"' + b"a" * (size - 10) + b'"}'
    assert _post(server, "/api/big", big)[0].status == 200
    assert local_guard.limit_for("/api/x") == local_guard.MAX_JSON_BODY
    assert local_guard.limit_for("/api/big") == 4 * local_guard.MAX_JSON_BODY


def test_prepare_hook_sees_client_ip_and_drops_client_source(server):
    seen = []

    def prepare(path, body, client_ip):
        seen.append((path, client_ip))
        body["_source"] = client_ip

    seams.set_settings_prepare_body(prepare)
    resp, _ = _post(server, "/api/pairings/code-entry", b'{"_source":"evil","code":"1"}')
    assert resp.status == 200
    assert seen == [("/api/pairings/code-entry", "127.0.0.1")]
    assert server.fake.posts[-1][1]["_source"] == "127.0.0.1"
    seams.set_settings_prepare_body(None)
    _post(server, "/api/other", b'{"_source":"evil"}')
    assert "_source" not in server.fake.posts[-1][1]


def test_command_name_comes_from_identity(server):
    identity._current = BotIdentity(command="otherbot", api_prefix="/api/otherbot", settings_port_env="X")
    assert local_guard.token_command() == "otherbot settings-token"
    resp, data = _call(server, headers={"X-Forwarded-For": "10.0.0.5"})
    assert "otherbot settings-token" in json.loads(data)["error"]


def test_non_json_and_foreign_host_are_refused(server):
    assert _post(server, "/api/x", b"{}", **{"Content-Type": "text/plain"})[0].status == 415
    assert _call(server, headers={"Host": "evil.example"})[0].status in (401, 403)


def test_public_bind_needs_a_token():
    with pytest.raises(ValueError):
        settings_server.SettingsServer(FakeBackend(), host="0.0.0.0", port=0)


def test_make_server_uses_the_backend_factory(monkeypatch):
    with pytest.raises(RuntimeError):
        settings_server.make_server(port=0)
    backend = FakeBackend()
    seams.set_settings_backend_factory(lambda: backend)
    monkeypatch.setenv("FAKEBOT_PORT", "0")
    srv = settings_server.make_server()
    try:
        assert srv.backend is backend
    finally:
        srv.server_close()


def test_qr_js_has_the_configured_prefix_and_no_bot_name():
    text = settings_ui_p_qr.js()
    assert "fetch('/api/fakebot/qr?text='" in text
    assert "__API__" not in text and "__QRCSS__" not in text
    identity._current = BotIdentity(command="x", api_prefix="/api/second", settings_port_env="X")
    assert "/api/second/qr?text=" in settings_ui_p_qr.js()


def test_new_modules_name_no_bot():
    pattern = re.compile(r"stackchan|reachy", re.IGNORECASE)
    for name in ("settings_keys", "local_guard", "settings_server", "settings_ui_p_qr"):
        source = (SRC / f"{name}.py").read_text(encoding="utf-8")
        assert not pattern.search(source), name


def test_a_post_from_another_page_or_name_never_reaches_a_handler(server):
    """Admin requests need a same-origin browser or a local tool: a foreign Origin, a foreign Host, or a body that is not JSON is
    refused before any handler runs; no Origin (curl) and the dashboard's own Origin keep working."""
    own = f"127.0.0.1:{server.port}"
    before = len(server.fake.posts)
    assert _post(server, "/api/x", b"{}", Origin="https://evil.example")[0].status == 403
    assert _post(server, "/api/x", b"{}", Origin="http://127.0.0.1:1")[0].status == 403
    assert _post(server, "/api/x", b"{}", Host="evil.example")[0].status in (401, 403)
    assert _post(server, "/api/x", b"{}", Host="rebound.example:80", Origin="http://rebound.example:80")[0].status in (401, 403)
    assert _post(server, "/api/x", b"a=1", **{"Content-Type": "application/x-www-form-urlencoded"})[0].status == 415
    assert _post(server, "/api/x", b"{}", **{"Content-Type": "multipart/form-data; boundary=x"})[0].status == 415
    assert len(server.fake.posts) == before
    assert _post(server, "/api/x", b"{}")[0].status == 200
    assert _post(server, "/api/x", b"{}", Origin=f"http://{own}")[0].status == 200


def test_every_post_reply_is_not_cached(server):
    """A pairing reply carries a one-time token, so no POST answer may be stored by a browser or a proxy."""
    resp, _ = _post(server, "/api/x", b"{}")
    assert resp.status == 200 and resp.getheader("Cache-Control") == "no-store"
