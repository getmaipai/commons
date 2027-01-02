"""Moving the body and muting it from another device need a sign-in; this computer needs none."""

from __future__ import annotations

import http.client

from maipai_bot_host import local_guard
from maipai_bot_host.dashboard.server import _Handler

from .test_dashboard_server_hooks import _Backend, _register, serve, table  # noqa: F401  (fixtures)


def _remote(serve, monkeypatch, tmp_path):  # noqa: F811
    monkeypatch.setattr(_Handler, "_local_admin", lambda _self: False)
    app = serve(settings=_Backend())
    app.server.auth = local_guard.SettingsAuth(tmp_path / "settings-token")
    return app, app.server.auth.token


def test_another_device_cannot_move_or_mute_without_signing_in(serve, monkeypatch, tmp_path):  # noqa: F811
    app, _token = _remote(serve, monkeypatch, tmp_path)
    moves: list = []
    monkeypatch.setattr(app.server, "render", lambda *a: moves.append(a), raising=False)
    for headers in ({}, {"Authorization": "Bearer wrong"}):
        for path, body in (("/api/muted", {"muted": True}), ("/api/primitive/nod", {})):
            status, data = app.json("POST", path, body, headers=headers)
            assert status == 403 and "settings-token" in data["error"]
    assert app.json("GET", "/api/state")[1]["muted"] is False
    assert moves == []


def test_another_device_can_move_and_mute_after_signing_in(serve, monkeypatch, tmp_path):  # noqa: F811
    app, token = _remote(serve, monkeypatch, tmp_path)
    for headers in ({"Authorization": f"Bearer {token}"}, {"Cookie": f"{local_guard.COOKIE}={token}"}):
        assert app.json("POST", "/api/muted", {"muted": True}, headers=headers)[0] == 200
        assert app.json("POST", "/api/primitive/nod", {}, headers=headers)[0] == 200


def test_opening_the_page_with_the_token_signs_the_device_in(serve, monkeypatch, tmp_path):  # noqa: F811
    (tmp_path / "dashboard.html").write_text("<main></main>")
    _register(static_dir=tmp_path)
    app, token = _remote(serve, monkeypatch, tmp_path)
    status, headers, _data = app.call("GET", f"/?token={token}")
    assert status == 200 and headers["Set-Cookie"].startswith(f"{local_guard.COOKIE}={token};")
    assert "Set-Cookie" not in app.call("GET", "/?token=wrong")[1]
    assert "Set-Cookie" not in app.call("GET", "/")[1]


def test_this_computer_needs_no_sign_in(serve):  # noqa: F811
    app = serve(settings=_Backend())
    assert app.json("POST", "/api/muted", {"muted": True})[0] == 200


def test_a_refused_press_on_a_reused_connection_hands_out_no_token(serve, monkeypatch, tmp_path):  # noqa: F811
    (tmp_path / "dashboard.html").write_text("<main></main>")
    _register(static_dir=tmp_path)
    app, token = _remote(serve, monkeypatch, tmp_path)
    conn = http.client.HTTPConnection(app.server.host, app.server.port, timeout=5)
    conn.request("GET", f"/?token={token}")
    conn.getresponse().read()
    conn.request("POST", "/api/muted", body=b'{"muted": true}', headers={"Content-Type": "application/json"})
    response = conn.getresponse()
    response.read()
    conn.close()
    assert response.status == 403 and response.getheader("Set-Cookie") is None


def test_a_bots_own_front_page_signs_the_device_in_too(serve, monkeypatch, tmp_path):  # noqa: F811
    def own_page(handler, path):
        if path != "/":
            return False
        handler._send(200, b"<main></main>", "text/html")
        return True

    _register(get_route=own_page)
    app, token = _remote(serve, monkeypatch, tmp_path)
    assert app.call("GET", f"/?token={token}")[1]["Set-Cookie"].startswith(f"{local_guard.COOKIE}={token};")
    assert "Set-Cookie" not in app.call("GET", "/?token=wrong")[1]
