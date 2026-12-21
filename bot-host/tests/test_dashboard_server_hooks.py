"""The shared dashboard server: its own routes, and each addition a bot registers with ``seams.set_dashboard_hooks``
(page files, nav links, settings prefixes, extra GET and POST routes, server extras, the settings default and the command line body factory)."""

from __future__ import annotations

import dataclasses
import http.client
import json
import types
from pathlib import Path
from types import SimpleNamespace
from typing import Any

import pytest

from maipai_bot_host import identity, seams
from maipai_bot_host.dashboard import DashboardServer
from maipai_bot_host.dashboard import __main__ as dashboard_main
from maipai_bot_host.dashboard.hooks import DashboardBody, DashboardHooks
from maipai_bot_host.expression import renderers
from maipai_bot_host.expression.hooks import ExpressionHooks
from maipai_bot_host.expression.primitives import PRIMITIVE_NAMES
from maipai_bot_host.hal.errors import BodyLost, NotSupported, OutOfEnvelope

from .test_expression_engine_hooks import FakeWorker, _kit, _profile  # the recording motion kit


class _Client:
    """A body with no frames: the telemetry pump idles."""

    def state_feed(self, hz):
        return (frame for frame in ())


class _Backend:
    """A settings backend that records what the server asked of it."""

    language = "en"

    def __init__(self) -> None:
        self.gets: list[tuple] = []
        self.posts: list[tuple] = []

    def route_get(self, path, lang, admin):
        self.gets.append((path, lang, admin))
        return (200, "text/plain", f"settings {path} {lang}".encode()) if path.endswith("ok") or path == "/settings" else None

    def route_post(self, path, body, admin):
        self.posts.append((path, body, admin))
        return (200, {"saved": path}) if path.endswith("/settings/save") else None


@pytest.fixture
def table():
    """Clean seams for the test: the hook tables, the dashboard hooks and the body limit, put back afterwards."""
    saved = (
        dict(seams.expression_hooks),
        dict(renderers._RENDERERS),
        seams.dashboard_hooks,
        seams.settings_body_limit,
        seams.settings_backend_factory,
    )
    seams.expression_hooks.clear()
    seams.set_dashboard_hooks(None)
    seams.set_settings_body_limit(None)
    seams.set_settings_backend_factory(None)
    built: list[FakeWorker] = []
    renderers.register_renderer("arm", lambda *a, **k: None)
    seams.set_expression_hooks("arm", ExpressionHooks(motion=_kit(built)))
    try:
        yield SimpleNamespace(workers=built)
    finally:
        seams.expression_hooks.clear()
        seams.expression_hooks.update(saved[0])
        renderers._RENDERERS.clear()
        renderers._RENDERERS.update(saved[1])
        seams.dashboard_hooks = saved[2]
        seams.settings_body_limit = saved[3]
        seams.settings_backend_factory = saved[4]


@pytest.fixture
def serve(table, bot):
    """Start a server (``serve(**kwargs)``), return a tiny http client for it, and stop every server at the end."""
    servers: list[DashboardServer] = []

    def start(settings: Any = None, extras: dict | None = None) -> SimpleNamespace:
        server = DashboardServer(_Client(), _profile("arm"), port=0, settings=settings, extras=extras)
        server.start()
        servers.append(server)

        def call(
            method: str, path: str, body: Any = None, headers: dict | None = None, raw: bytes | None = None
        ) -> tuple[int, dict, bytes]:
            conn = http.client.HTTPConnection(server.host, server.port, timeout=5)
            sent = {"Content-Type": "application/json", **(headers or {})}
            payload = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
            conn.request(method, path, body=payload, headers=sent if method == "POST" else (headers or {}))
            response = conn.getresponse()
            data = response.read()
            conn.close()
            return response.status, dict(response.getheaders()), data

        return SimpleNamespace(server=server, call=call, json=lambda *a, **k: _as_json(call(*a, **k)))

    yield start
    for server in servers:
        server.stop()


def _as_json(result):
    status, _, data = result
    return status, json.loads(data)


def _register(**fields) -> DashboardHooks:
    hooks = DashboardHooks(**fields)
    seams.set_dashboard_hooks(hooks)
    return hooks


# ---- the server's own routes ---------------------------------------------------------------------------------------------


def test_the_server_reports_the_body_and_the_primitives_it_can_render(serve) -> None:
    app = serve(settings=_Backend())
    status, data = app.json("GET", "/api/primitives")
    assert status == 200 and data == {"body": "arm", "primitives": list(PRIMITIVE_NAMES)}
    status, snapshot = app.json("GET", "/api/state")
    assert status == 200 and snapshot["body"] == "arm" and snapshot["connected"] is True and snapshot["muted"] is False


def test_resources_route_needs_health_panel_capability(serve) -> None:
    identity.configure(
        identity.BotIdentity(command="demo", api_prefix="/api/demo", settings_port_env="MAIPAI_DEMO_PORT", capabilities=frozenset())
    )
    app = serve(settings=_Backend())
    assert app.json("GET", "/api/resources") == (404, {"error": "not found"})
    identity.configure(dataclasses.replace(identity.current(), capabilities=frozenset({"health_panel"})))
    status, record = app.json("GET", "/api/resources")
    assert status == 200 and record["state"] == "unknown"


def test_an_unknown_path_is_a_plain_404_and_the_favicon_is_empty(serve) -> None:
    app = serve(settings=_Backend())
    assert app.json("GET", "/nothing") == (404, {"error": "not found"})
    status, headers, data = app.call("GET", "/favicon.ico")
    assert status == 204 and data == b""


def test_a_primitive_button_renders_through_the_engine_and_the_outcome_is_recorded(serve, table) -> None:
    app = serve(settings=_Backend())
    status, outcome = app.json("POST", "/api/primitive/nod", {"direction_rad": 0.3})
    assert status == 200
    assert outcome == {"primitive": "nod", "rendered": True, "suppressed_reason": None, "rendered_primitive": "nod"}
    assert table.workers[-1].sequences  # it reached the motion worker
    assert app.json("GET", "/api/state")[1]["last_outcome"] == outcome


def test_the_mute_button_toggles_and_reports_the_edge(serve) -> None:
    app = serve(settings=_Backend())
    status, outcome = app.json("POST", "/api/muted", {"muted": True})
    assert status == 200 and outcome["rendered_primitive"] == "muted"
    assert app.json("GET", "/api/state")[1]["muted"] is True
    status, outcome = app.json("POST", "/api/muted", {"muted": True})
    assert outcome["rendered"] is False and outcome["rendered_primitive"] is None
    assert app.json("POST", "/api/muted", {"muted": "yes"}) == (400, {"error": "muted must be true or false"})


@pytest.mark.parametrize("direction", ["left", True, float("inf")])
def test_a_bad_direction_is_refused_with_a_sentence(serve, direction) -> None:
    app = serve(settings=_Backend())
    status, data = app.json("POST", "/api/primitive/listen", raw=json.dumps({"direction_rad": direction}).encode())
    assert status == 400 and data["error"].startswith("direction_rad must be")


def test_the_body_errors_map_to_their_statuses(serve, table) -> None:
    app = serve(settings=_Backend())
    for error, status in ((BodyLost("unplugged"), 503), (OutOfEnvelope("too far"), 422), (NotSupported("no arm"), 501)):

        def boom(*args, _error=error, **kwargs):
            raise _error

        table.workers[-1].submit_sequence = boom
        got, data = app.json("POST", "/api/primitive/nod", {})
        assert got == status and data["error"].endswith(str(error)), error
    assert app.json("GET", "/api/state")[1]["connected"] is False  # BodyLost marks the pump lost


def test_the_event_stream_sends_the_snapshot(serve) -> None:
    app = serve(settings=_Backend())
    conn = http.client.HTTPConnection(app.server.host, app.server.port, timeout=5)
    conn.request("GET", "/events")
    response = conn.getresponse()
    assert response.status == 200 and response.getheader("Content-Type") == "text/event-stream"
    line = response.fp.readline().decode()
    assert line.startswith("data: ") and json.loads(line[6:])["body"] == "arm"
    conn.close()


# ---- the origin, type and size guards on a POST --------------------------------------------------------------------------


def test_a_post_from_another_origin_or_a_rebound_host_is_refused(serve) -> None:
    app = serve(settings=_Backend())
    assert app.json("POST", "/api/muted", {"muted": True}, headers={"Origin": "http://evil.example"}) == (
        403,
        {"error": "cross-origin request refused"},
    )
    assert app.json("POST", "/api/muted", {"muted": True}, headers={"Host": "evil.example"}) == (
        403,
        {"error": "cross-origin request refused"},
    )


def test_a_post_must_be_json_and_a_json_object(serve) -> None:
    app = serve(settings=_Backend())
    assert app.json("POST", "/api/muted", {"muted": True}, headers={"Content-Type": "text/plain"}) == (
        415,
        {"error": "send application/json"},
    )
    status, data = app.json("POST", "/api/muted", raw=b"[1]")
    assert status == 400 and data == {"error": "body must be a JSON object"}
    assert app.json("POST", "/api/muted", raw=b"{nope")[0] == 400


def _post_declaring(app, path: str, length: int, body: bytes = b"{}") -> tuple[int, dict]:
    """POST with a Content-Length of ``length`` and a short body: the server must answer from the header alone, as it does for a real upload."""
    import socket

    with socket.create_connection((app.server.host, app.server.port), timeout=5) as sock:
        host = f"{app.server.host}:{app.server.port}"
        head = f"POST {path} HTTP/1.1\r\nHost: {host}\r\nContent-Type: application/json\r\nContent-Length: {length}\r\nConnection: close\r\n\r\n"
        sock.sendall(head.encode() + body)
        data = b""
        while chunk := sock.recv(4096):
            data += chunk
    head_text, _, payload = data.partition(b"\r\n\r\n")
    return int(head_text.split()[1]), json.loads(payload)


def test_the_body_limit_is_the_bots_per_path_cap_and_the_message_names_the_kind(serve) -> None:
    from maipai_bot_host import local_guard

    mb = local_guard.MAX_JSON_BODY
    seams.set_settings_body_limit(lambda path: 5 * mb if "picture" in path else None)
    app = serve(settings=_Backend())
    assert _post_declaring(app, "/api/muted", mb + 1) == (413, {"error": "that request is too large; send less data"})
    assert _post_declaring(app, "/api/unit/picture", 5 * mb + 1) == (413, {"error": "that upload is too large; use a smaller picture"})
    assert _post_declaring(app, "/api/muted", -1)[0] == 413
    # at the cap the body is read: here it is short, so the read ends early and routing answers
    assert _post_declaring(app, "/api/unit/picture", 2)[0] == 404


# ---- the settings routes -------------------------------------------------------------------------------------------------


def test_settings_paths_go_to_the_backend_with_the_language_and_the_admin_flag(serve, bot) -> None:
    backend = _Backend()
    app = serve(settings=backend)
    prefix = identity.current().api_prefix
    assert app.call("GET", "/settings")[2] == b"settings /settings en"
    assert app.call("GET", f"{prefix}/settings/ok?lang=de")[2] == f"settings {prefix}/settings/ok de".encode()
    assert app.call("GET", f"{prefix}/settings/ok", headers={"Accept-Language": "fr-FR,fr;q=0.8"})[2].endswith(b" fr")
    assert all(admin is True for _, _, admin in backend.gets)  # a loopback request is the local administrator
    assert app.json("GET", f"{prefix}/settings/missing") == (404, {"error": "not found"})
    assert app.json("POST", f"{prefix}/settings/save", {"a": 1}) == (200, {"saved": f"{prefix}/settings/save"})
    assert backend.posts[0][:2] == (f"{prefix}/settings/save", {"a": 1})


def test_a_bot_prefix_is_routed_to_the_settings_backend_and_others_are_not(serve) -> None:
    _register(settings_prefixes=("/api/demo/faces/", "/api/demo/people"))
    backend = _Backend()
    app = serve(settings=backend)
    app.call("GET", "/api/demo/faces/ok")
    app.call("GET", "/api/demo/people")
    assert app.json("GET", "/api/demo/other") == (404, {"error": "not found"})
    assert [path for path, _, _ in backend.gets] == ["/api/demo/faces/ok", "/api/demo/people"]


# ---- the page and its links ----------------------------------------------------------------------------------------------


def _static(tmp_path: Path) -> Path:
    (tmp_path / "dashboard.html").write_text("<html><body><main>page</main></body></html>")
    (tmp_path / "dashboard.js").write_text("const x = 1;")
    (tmp_path / "dashboard.css").write_text("body{}")
    return tmp_path


def test_without_page_files_the_page_says_what_to_register(serve) -> None:
    app = serve(settings=_Backend())
    status, data = app.json("GET", "/")
    assert status == 404 and "static_dir" in data["error"]


def test_the_page_and_its_files_come_from_the_bots_folder_with_the_right_types(serve, tmp_path) -> None:
    _register(static_dir=_static(tmp_path))
    app = serve(settings=_Backend())
    status, headers, data = app.call("GET", "/")
    assert status == 200 and headers["Content-Type"] == "text/html; charset=utf-8" and headers["Cache-Control"] == "no-store"
    assert data == b'<html><body><nav><a href="/settings">Settings</a></nav><main>page</main></body></html>'
    assert app.call("GET", "/static/dashboard.js")[1]["Content-Type"] == "text/javascript; charset=utf-8"
    assert app.call("GET", "/static/dashboard.css")[2] == b"body{}"


def test_the_bots_nav_links_come_before_settings_and_are_escaped(serve, tmp_path) -> None:
    _register(static_dir=_static(tmp_path), nav_links=(("Demo pairing", "/pairing"), ("A & B", "/a?b=1&c=2")))
    app = serve(settings=_Backend())
    assert (
        b'<nav><a href="/pairing">Demo pairing</a> <a href="/a?b=1&amp;c=2">A &amp; B</a> <a href="/settings">Settings</a></nav><main>'
        in app.call("GET", "/")[2]
    )


# ---- the bot's own routes ------------------------------------------------------------------------------------------------


def test_a_get_route_answers_first_and_a_false_lets_the_server_carry_on(serve) -> None:
    seen = []

    def get_route(handler, path):
        seen.append(path)
        if path == "/pairing":
            handler._send(200, b"<h1>pairing</h1>", "text/html; charset=utf-8")
            return True
        if path == "/api/demo/pairings/code":
            handler._error(405, "Start pairing with a POST.")
            return True
        return False

    _register(get_route=get_route)
    app = serve(settings=_Backend())
    assert app.call("GET", "/pairing")[2] == b"<h1>pairing</h1>"
    assert app.json("GET", "/api/demo/pairings/code") == (405, {"error": "Start pairing with a POST."})
    assert app.json("GET", "/api/primitives")[0] == 200  # not claimed: the server's own route
    assert seen == ["/pairing", "/api/demo/pairings/code", "/api/primitives"]


def test_a_get_route_may_use_the_local_admin_check_and_the_servers_extras(serve) -> None:
    def get_route(handler, path):
        if path == "/api/demo/pending":
            if not handler._local_admin():
                handler._error(403, "local only")
            else:
                handler._json(200, handler.server.extras["pending"])
            return True
        return False

    _register(get_route=get_route)
    app = serve(settings=_Backend(), extras={"pending": ["device-1"]})
    assert app.json("GET", "/api/demo/pending") == (200, ["device-1"])
    assert (
        app.json(
            "GET",
            "/api/demo/pending",
        )[0]
        == 200
    )
    status, _ = app.json("GET", "/api/demo/pending", headers={"Host": "lan-name.example"})
    assert status == 403  # a request that names another host is not the local administrator


def test_a_post_route_runs_after_the_settings_routes_and_before_the_shared_ones(serve) -> None:
    calls = []

    def post_route(handler, path, body):
        calls.append((path, body))
        if path == "/api/demo/pairings/redeem":
            handler._json(200, {"token": "t", "client": handler.client_address[0]})
            return True
        if path == "/api/demo/boom":
            raise OutOfEnvelope("bot route out of range")
        return False

    _register(post_route=post_route)
    backend = _Backend()
    app = serve(settings=backend)
    assert app.json("POST", "/api/demo/pairings/redeem", {"code": "1"}) == (200, {"token": "t", "client": "127.0.0.1"})
    assert app.json("POST", "/api/demo/boom", {}) == (422, {"error": "bot route out of range"})  # the server's own error mapping covers it
    assert app.json("POST", "/api/muted", {"muted": True})[0] == 200  # a route the bot did not claim
    assert app.json("POST", "/api/demo/settings/save", {"a": 1})[0] == 200
    assert [p for p, _ in calls] == [
        "/api/demo/pairings/redeem",
        "/api/demo/boom",
        "/api/muted",
    ]  # the settings POST was answered before the hook


def test_an_unclaimed_post_is_a_404(serve) -> None:
    app = serve(settings=_Backend())
    assert app.json("POST", "/api/nothing", {}) == (404, {"error": "not found"})


# ---- the server's extras and its settings default -----------------------------------------------------------------------


def test_extras_default_to_the_hooks_factory_and_a_given_mapping_replaces_it(serve) -> None:
    made = []
    _register(make_extras=lambda: made.append(1) or {"store": "made"})
    assert serve(settings=_Backend()).server.extras == {"store": "made"}
    assert serve(settings=_Backend(), extras={"store": "given"}).server.extras == {"store": "given"}
    assert made == [1]


def test_with_no_hooks_the_extras_are_empty(serve) -> None:
    assert serve(settings=_Backend()).server.extras == {}


def test_the_settings_default_is_the_hooks_factory_which_sees_the_extras(serve) -> None:
    backend = _Backend()
    seen = []
    _register(make_extras=lambda: {"store": 7}, make_settings=lambda extras: seen.append(extras) or backend)
    assert serve().server.settings is backend
    assert seen == [{"store": 7}]


def test_the_settings_default_falls_back_to_the_seams_backend_factory(serve) -> None:
    backend = _Backend()
    seams.set_settings_backend_factory(lambda: backend)
    assert serve().server.settings is backend


def test_with_no_settings_backend_anywhere_the_server_says_what_to_do(serve) -> None:
    with pytest.raises(RuntimeError, match=r"no settings backend.*set_settings_backend_factory"):
        serve()


# ---- the command line launcher -------------------------------------------------------------------------------------------


def test_the_launcher_without_a_body_factory_explains_what_to_register(table, bot, capsys) -> None:
    assert dashboard_main.main(["--fake"]) == 2
    assert "DashboardHooks(body_factory=...)" in capsys.readouterr().err
    _register(static_dir=Path("."))
    assert dashboard_main.main(["--fake"]) == 2


def test_the_launcher_builds_the_body_from_the_factory_serves_it_and_stops(table, bot, capsys, monkeypatch) -> None:
    seen: dict[str, Any] = {}
    backend = _Backend()

    def factory(args):
        seen["args"] = args
        return DashboardBody(client=_Client(), profile=_profile("arm"), settings=backend, extras={"store": 1})

    _register(body_factory=factory)
    stopped = []
    from maipai_bot_host.dashboard import server as server_module

    original_stop = server_module.DashboardServer.stop
    monkeypatch.setattr(server_module.DashboardServer, "stop", lambda self: (stopped.append(self.extras), original_stop(self)))
    handlers: list = []
    monkeypatch.setattr(
        dashboard_main, "signal", types.SimpleNamespace(SIGINT=2, SIGTERM=15, signal=lambda number, handler: handlers.append(number))
    )
    monkeypatch.setattr(
        dashboard_main, "threading", types.SimpleNamespace(Event=lambda: types.SimpleNamespace(wait=lambda: None, set=lambda: None))
    )

    assert dashboard_main.main(["--fake", "--port", "0", "--daemon-host", "robot.local", "--daemon-port", "9"]) == 0
    args = seen["args"]
    assert (args.fake, args.daemon_host, args.daemon_port, args.host, args.port) == (True, "robot.local", 9, "127.0.0.1", 0)
    assert handlers == [2, 15] and stopped == [{"store": 1}]
    assert capsys.readouterr().out.startswith("dashboard for arm on http://127.0.0.1:")


def test_the_launcher_is_named_after_the_bots_package(table, bot, capsys) -> None:
    with pytest.raises(SystemExit):
        dashboard_main.main(["--help"])
    assert f"usage: {identity.current().package}.dashboard" in capsys.readouterr().out


def test_the_power_record_is_served_only_to_a_bot_with_power(serve, bot) -> None:
    app = serve(settings=_Backend())
    assert app.call("GET", "/api/power")[0] == 404
    before = identity.current()
    identity.configure(dataclasses.replace(before, capabilities=frozenset({"power"})))
    seams.set_power_source(lambda: {"state": "plugged", "volts": 7.3})
    try:
        assert app.json("GET", "/api/power") == (200, {"state": "plugged", "volts": 7.3})
    finally:
        seams.set_power_source(None)
        identity.configure(before)


def test_wake_route_lists_only_declared_methods_and_requires_local_admin_to_change(serve, bot) -> None:
    values = {}
    identity.configure(dataclasses.replace(identity.current(), capabilities=frozenset({"wake_word", "wake_stare"})))
    seams.set_wake_store(lambda: values, values.__setitem__)
    app = serve(settings=_Backend())
    status, data = app.json("GET", f"{identity.current().api_prefix}/wake")
    assert status == 200 and [m["id"] for m in data["methods"]] == ["voice_word", "stare"]
    assert app.json("POST", f"{identity.current().api_prefix}/wake", {"method": "stare", "enabled": True}) == (
        200,
        {"method": "stare", "enabled": True, "sensitivity": "medium"},
    )
    status, data = app.json("POST", f"{identity.current().api_prefix}/wake", {"method": "stare", "sensitivity": "max"})
    assert status == 400 and "Choose low, medium or high" in data["error"]
    status, data = app.json(
        "POST", f"{identity.current().api_prefix}/wake", {"method": "stare", "enabled": False}, headers={"Host": "lan-name.example"}
    )
    assert status == 403
    identity.configure(dataclasses.replace(identity.current(), capabilities=frozenset()))
    assert app.json("GET", f"{identity.current().api_prefix}/wake")[0] == 404
