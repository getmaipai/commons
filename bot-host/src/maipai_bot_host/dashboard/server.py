"""The dashboard's stdlib HTTP server: a page, a JSON API, and a server-sent-event feed.

Shared by every bot. The bot's additions (its own routes, links, page files and server parts) come from ``seams.dashboard_hooks``
(``dashboard.hooks.DashboardHooks``). The bot must import its own ``expression`` package first, so its renderer and its expression hooks
are registered when the engine is built."""

from __future__ import annotations

import json
import math
import threading
from html import escape
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any
from urllib.parse import parse_qs, urlsplit

from maipai_bot_host import (
    capabilities,
    dashboard_shell,
    health_record,
    identity,
    local_guard,
    mind,
    power_panel,
    room_talk_panel,
    seams,
    wake_methods,
)
from maipai_bot_host.cue import Cue, Phase
from maipai_bot_host.dashboard.hooks import DashboardHooks
from maipai_bot_host.dashboard.telemetry import TelemetryPump
from maipai_bot_host.expression.engine import ExpressionEngine
from maipai_bot_host.expression.primitives import PRIMITIVE_NAMES
from maipai_bot_host.expression.suppression import SuppressionContext
from maipai_bot_host.hal.errors import BodyLost, NotSupported, OutOfEnvelope
from maipai_bot_host.hal.seam import BodyProfile
from maipai_bot_host.i18n import normalize
from maipai_bot_host.presence import room_talk_view
from maipai_bot_host.presence.arbitration import ArbitrationState

# The only files served (from the hooks' ``static_dir``): the link page's own index.html is not one of them.
ASSETS = {
    "/": ("dashboard.html", "text/html; charset=utf-8"),
    "/static/dashboard.js": ("dashboard.js", "text/javascript; charset=utf-8"),
    "/static/dashboard.css": ("dashboard.css", "text/css; charset=utf-8"),
}

# One cue per cue-mapped primitive; breathe and track are not cue-mapped
# (scripted_source.py), so they take the renderer column directly; the
# thinking, offer and shake cues belong to later items and are direct too.
_CUES: dict[str, dict[str, Any]] = {
    "listen": {"phase": Phase.HEARD},
    "glance": {"phase": Phase.SIGNAL, "has_target": True},
    "tilt": {"phase": Phase.SIGNAL, "primary_act": "question"},
    "nod": {"phase": Phase.SIGNAL, "primary_act": "inform"},
    "perk": {"phase": Phase.SIGNAL, "expressed_emotion": "happiness", "emotion_intensity": "high"},
    "attend": {"phase": Phase.SIGNAL, "expressed_emotion": "sadness"},
    "settle": {"phase": Phase.DONE},
    "speak": {"phase": Phase.SPEAK},
    "stop": {"phase": Phase.CANCEL},
}
_DIRECT = ("breathe", "track", "thinking", "offer", "shake")


MAX_JSON_BYTES = 1024 * 1024  # every request the bot's ``seams.settings_body_limit`` does not allow more for


def _hooks() -> DashboardHooks:
    return seams.dashboard_hooks or DashboardHooks()


class _Handler(BaseHTTPRequestHandler):
    server: _Server
    protocol_version = "HTTP/1.1"

    def log_message(self, format: str, *args: object) -> None:  # noqa: A002
        return

    # -- plumbing --

    def _send(self, status: int, body: bytes, content_type: str) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _mind_send(self, status: int, body: bytes, content_type: str) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if getattr(self, "_mind_set_cookie", False):
            self.send_header("Set-Cookie", f"{local_guard.COOKIE}={self.server.mind_auth().token}; Path=/; HttpOnly; SameSite=Strict")
        self.end_headers()
        self.wfile.write(body)

    def _json(self, status: int, payload: object) -> None:
        self._send(status, json.dumps(payload).encode(), "application/json")

    def _error(self, status: int, message: str) -> None:
        if getattr(self, "_mind_set_cookie", False):
            return self._mind_send(status, json.dumps({"error": message}).encode(), "application/json")
        self._json(status, {"error": message})

    def _same_origin(self) -> bool:
        """Refuse a page from another origin and a rebound hostname.

        A browser tab on any site can POST to a localhost server; this
        moves a body, so the request must name this server as both Host
        and (when sent) Origin, and carry JSON, which a cross-origin form
        cannot.
        """
        host = self.headers.get("Host", "")
        if host.rsplit(":", 1)[0] not in self.server.allowed_hosts:
            return False
        origin = self.headers.get("Origin")
        return origin is None or urlsplit(origin).netloc == host

    def _local_admin(self) -> bool:
        """The settings page is a local administrator action, never a LAN API."""
        from maipai_bot_host import local_guard

        return local_guard.request_is_local(self.client_address[0], self.headers)

    def _signed_in(self) -> bool:
        """This computer, or another device that sent the settings token: what moving or muting the body needs."""
        query = urlsplit(self.path).query
        return self._local_admin() or self.server.mind_auth().valid(self.headers, query, self.client_address[0])

    def _require_sign_in(self) -> bool:
        """True when the caller may go on; else the 403 that says how to sign in has been sent."""
        from maipai_bot_host import local_guard

        if self._signed_in():
            return True
        command = local_guard.token_command()
        self._error(HTTPStatus.FORBIDDEN, f"Sign in first: open this page with the token from `{command}` on the host computer.")
        return False

    # -- routes --

    def do_GET(self) -> None:  # noqa: N802
        path = urlsplit(self.path).path
        self._mind_set_cookie = False  # one handler serves many requests on a kept-alive connection
        hooks = self.server.hooks
        if path in {"/mind", "/mind/events", "/mind/frame"}:
            if not capabilities.supports("mind_view") or hooks.mind_source is None:
                return self._error(HTTPStatus.NOT_FOUND, "not found")
            local = self._local_admin()
            auth = self.server.mind_auth()
            by_token = auth is not None and auth.valid(self.headers, urlsplit(self.path).query, self.client_address[0])
            if not local and not by_token:
                command = local_guard.token_command()
                return self._error(HTTPStatus.FORBIDDEN, f"Open this page with the token from `{command}` on the host computer.")
            self._mind_set_cookie = bool(by_token and not local and "token=" in urlsplit(self.path).query)
            hub = self.server.mind_hub()
            if path == "/mind":
                page = dashboard_shell.apply(mind.page(), "mind")
                return self._mind_send(HTTPStatus.OK, page.encode(), "text/html; charset=utf-8")
            if path == "/mind/frame":
                frame = hub.frame()
                if frame is None:
                    return self._error(HTTPStatus.NOT_FOUND, "No picture is available yet.")
                return self._mind_send(HTTPStatus.OK, frame, "image/jpeg")
            return self._mind_stream(hub)
        if hooks.get_route is not None and hooks.get_route(self, path):
            return
        settings_prefixes = ("/settings/", f"{identity.current().api_prefix}/settings", *hooks.settings_prefixes)
        if path == "/settings" or path.startswith(settings_prefixes):
            return self._get_settings(path)
        if path in ASSETS:
            if hooks.static_dir is None:
                return self._error(
                    HTTPStatus.NOT_FOUND,
                    "not found: the bot did not say where its dashboard page files are. Register DashboardHooks(static_dir=...).",
                )
            name, content_type = ASSETS[path]
            content = (hooks.static_dir / name).read_bytes()
            # a phone signs in by opening the page with ?token=; the cookie then goes with its button presses
            signing_in = path == "/" and "token=" in urlsplit(self.path).query and not self._local_admin() and self._signed_in()
            if path == "/":
                links = [*hooks.nav_links, ("Settings", "/settings")]
                nav = " ".join(f'<a href="{escape(href)}">{escape(label)}</a>' for label, href in links)
                content = content.replace(b"<main>", f"<nav>{nav}</nav><main>".encode(), 1)
            self._mind_set_cookie = signing_in
            self._mind_send(HTTPStatus.OK, content, content_type)
        elif path == "/favicon.ico":
            self.send_response(HTTPStatus.NO_CONTENT)
            self.send_header("Content-Length", "0")
            self.end_headers()
        elif path == "/api/state":
            self._json(HTTPStatus.OK, self.server.pump.snapshot())
        elif path == power_panel.ROUTE and capabilities.supports(power_panel.CAPABILITY):
            self._json(HTTPStatus.OK, power_panel.reading())
        elif path == room_talk_panel.ROUTE and capabilities.supports(room_talk_panel.CAPABILITY):
            self._json(HTTPStatus.OK, room_talk_view.view())
        elif path == f"{identity.current().api_prefix}/wake":
            methods = wake_methods.current()
            if not methods:
                return self._error(HTTPStatus.NOT_FOUND, "not found")
            self._json(
                HTTPStatus.OK,
                {
                    "methods": [
                        dict(
                            id=m.id,
                            label=m.label,
                            description=wake_methods.describe(m),
                            enabled=methods[m.id].enabled,
                            sensitivity=methods[m.id].sensitivity,
                        )
                        for m in wake_methods.METHODS
                        if m.id in methods
                    ]
                },
            )
        elif path == "/api/resources" and capabilities.supports("health_panel"):
            self._json(HTTPStatus.OK, health_record.record())
        elif path == "/api/primitives":
            self._json(
                HTTPStatus.OK,
                {"body": self.server.profile.id, "primitives": list(PRIMITIVE_NAMES)},
            )
        elif path == "/events":
            self._stream()
        else:
            self._error(HTTPStatus.NOT_FOUND, "not found")

    def _mind_stream(self, hub: mind.MindHub) -> None:
        hub.attach()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", "text/event-stream")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Connection", "close")
        if getattr(self, "_mind_set_cookie", False):
            self.send_header("Set-Cookie", f"{local_guard.COOKIE}={self.server.mind_auth().token}; Path=/; HttpOnly; SameSite=Strict")
        self.end_headers()
        self.close_connection = True
        try:
            initial = hub.snapshot()
            data = {"senses": initial["senses"], "events": initial["events"], "summary_changed": initial["summary_changed"]}
            if initial["frame_seq"] and hub.frame() is not None:  # a picture that already exists; the loop below sends only newer ones
                data["frame"] = initial["frame_seq"]
            self.wfile.write(f"data: {json.dumps(data)}\n\n".encode())
            self.wfile.flush()
            event_seq, frame_seq = initial["seq"], initial["frame_seq"]
            last_senses = initial["senses"]
            while not self.server.stopping.is_set():
                events, frame = hub.wait(event_seq, frame_seq, 1.0)
                senses = hub.senses()
                data = {}
                if senses != last_senses:
                    data["senses"] = senses
                    last_senses = senses
                if events:
                    data["events"] = events
                    data["summary_changed"] = hub.summary_changed()
                    event_seq = events[-1]["seq"]
                if data:
                    self.wfile.write(f"data: {json.dumps(data)}\n\n".encode())
                if frame is not None:
                    self.wfile.write(f"data: {json.dumps({'frame': frame})}\n\n".encode())
                    frame_seq = frame
                if not events and frame is None:
                    self.wfile.write(b": keepalive\n\n")
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, OSError):
            pass
        finally:
            hub.detach()

    def _lang(self) -> str:
        query = parse_qs(urlsplit(self.path).query)
        if "lang" in query:
            return normalize(query["lang"][0])
        accept = self.headers.get("Accept-Language", "")
        return normalize(accept.split(",")[0]) if accept else self.server.settings.language

    def _get_settings(self, path: str) -> None:
        routed = self.server.settings.route_get(path, self._lang(), self._local_admin())
        if routed is None:
            return self._error(HTTPStatus.NOT_FOUND, "not found")
        status, content_type, body = routed
        self._send(status, body, content_type)

    def _post_settings(self, path: str, body: dict[str, Any]) -> bool:
        """Handle a settings POST; returns False when the path is not a settings path."""
        routed = self.server.settings.route_post(path, body, self._local_admin())
        if routed is None:
            return False
        self._json(*routed)
        return True

    def do_POST(self) -> None:  # noqa: N802
        self._mind_set_cookie = False  # never carry a GET's sign-in cookie onto a later request on this connection
        if not self._same_origin():
            return self._error(HTTPStatus.FORBIDDEN, "cross-origin request refused")
        if self.headers.get_content_type() != "application/json":
            return self._error(HTTPStatus.UNSUPPORTED_MEDIA_TYPE, "send application/json")
        try:
            length = int(self.headers.get("Content-Length") or 0)
            from maipai_bot_host import local_guard

            limit = local_guard.limit_for(urlsplit(self.path).path)
            if length < 0 or length > limit:
                return self._error(
                    HTTPStatus.REQUEST_ENTITY_TOO_LARGE,
                    "that upload is too large; use a smaller picture"
                    if limit > MAX_JSON_BYTES
                    else "that request is too large; send less data",
                )
            body = json.loads(self.rfile.read(length) or b"{}")
            if not isinstance(body, dict):
                raise ValueError("body must be a JSON object")
        except ValueError as error:
            return self._error(HTTPStatus.BAD_REQUEST, str(error))

        path = urlsplit(self.path).path
        if self._post_settings(path, body):
            return
        try:
            hooks = self.server.hooks
            if hooks.post_route is not None and hooks.post_route(self, path, body):
                return
            if path == "/api/muted":
                if not self._require_sign_in():
                    return
                muted = body.get("muted")
                if not isinstance(muted, bool):
                    return self._error(HTTPStatus.BAD_REQUEST, "muted must be true or false")
                return self._json(HTTPStatus.OK, self.server.set_muted(muted))
            if path == f"{identity.current().api_prefix}/wake":
                if not self._local_admin():
                    return self._error(HTTPStatus.FORBIDDEN, "Open the dashboard on the robot host to change wake settings.")
                method = body.get("method")
                enabled = body.get("enabled")
                sensitivity = body.get("sensitivity")
                if "enabled" not in body:
                    enabled = None
                if "sensitivity" not in body:
                    sensitivity = None
                try:
                    setting = wake_methods.change(method, enabled=enabled, sensitivity=sensitivity)
                except ValueError as error:
                    return self._error(HTTPStatus.BAD_REQUEST, str(error))
                return self._json(HTTPStatus.OK, {"method": method, "enabled": setting.enabled, "sensitivity": setting.sensitivity})
            prefix = "/api/primitive/"
            if path.startswith(prefix) and path[len(prefix) :] in PRIMITIVE_NAMES:
                if not self._require_sign_in():
                    return
                direction = body.get("direction_rad")
                if direction is not None and (isinstance(direction, bool) or not isinstance(direction, int | float)):
                    return self._error(HTTPStatus.BAD_REQUEST, "direction_rad must be a number")
                if direction is not None and not math.isfinite(direction):
                    return self._error(HTTPStatus.BAD_REQUEST, "direction_rad must be finite")
                outcome = self.server.render(path[len(prefix) :], direction)
                return self._json(HTTPStatus.OK, outcome)
        except BodyLost as error:
            self.server.pump.mark_lost()
            return self._error(HTTPStatus.SERVICE_UNAVAILABLE, f"body lost: {error}")
        except OutOfEnvelope as error:
            return self._error(HTTPStatus.UNPROCESSABLE_ENTITY, str(error))
        except NotSupported as error:
            return self._error(HTTPStatus.NOT_IMPLEMENTED, str(error))
        self._error(HTTPStatus.NOT_FOUND, "not found")

    def _stream(self) -> None:
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", "text/event-stream")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Connection", "close")
        self.end_headers()
        self.close_connection = True
        stopping = self.server.stopping
        try:
            while not stopping.is_set():
                data = json.dumps(self.server.pump.snapshot())
                self.wfile.write(f"data: {data}\n\n".encode())
                self.wfile.flush()
                stopping.wait(self.server.event_period_s)
        except (BrokenPipeError, ConnectionResetError):
            pass


class _Server(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, address: tuple[str, int], dashboard: DashboardServer) -> None:
        super().__init__(address, _Handler)
        self._dashboard = dashboard
        self.allowed_hosts = {address[0], "localhost", "127.0.0.1"}

    def __getattr__(self, name: str) -> Any:
        if name == "_dashboard":
            raise AttributeError(name)
        return getattr(self._dashboard, name)


class DashboardServer:
    """Serves one body's live state and primitive buttons over HTTP on ``host:port``.

    ``port=0`` picks a free port (read ``.port`` after construction).
    ``client`` is whatever the body's HAL seam gives: the actuator,
    state-feed and presence protocols, never a vendor type.
    """

    def __init__(
        self,
        client: Any,
        profile: BodyProfile,
        *,
        host: str = "127.0.0.1",
        port: int = 8050,
        state_hz: float = 10.0,
        settings: Any = None,
        extras: dict[str, Any] | None = None,
    ) -> None:
        self.client = client
        self.profile = profile
        self.hooks = _hooks()
        self._auth: local_guard.SettingsAuth | None = None
        self._auth_lock = threading.Lock()
        self._mind_hub: mind.MindHub | None = None
        self._mind_lock = threading.Lock()
        # the bot's own server parts (a pairing store, for example); its route hooks read them as ``handler.server.extras[...]``
        self.extras: dict[str, Any] = dict(extras) if extras is not None else (self.hooks.make_extras() if self.hooks.make_extras else {})
        self.settings = settings or self._default_settings()
        self.engine = ExpressionEngine(client, profile)
        # The dashboard is the expression driver here: tracking and service
        # are not its to claim, so only the expression flag is ever set.
        self.arbitration = ArbitrationState(expression_active=True)
        self.pump = TelemetryPump(client, profile, self.arbitration, hz=state_hz)
        self.stopping = threading.Event()
        self.event_period_s = 1.0 / state_hz
        self._muted = False
        self._cue_seq = 0
        self._lock = threading.Lock()
        self._httpd = _Server((host, port), self)
        self._thread = threading.Thread(
            target=lambda: self._httpd.serve_forever(poll_interval=0.05),
            name="dashboard-http",
            daemon=True,
        )

    def _default_settings(self) -> Any:
        if self.hooks.make_settings is not None:
            return self.hooks.make_settings(self.extras)
        factory = seams.settings_backend_factory
        if factory is None:
            raise RuntimeError(
                "The dashboard has no settings backend. Pass settings=..., or have the bot call "
                "maipai_bot_host.seams.set_settings_backend_factory(...) or register DashboardHooks(make_settings=...)."
            )
        return factory()

    @property
    def host(self) -> str:
        return self._httpd.server_address[0]

    @property
    def port(self) -> int:
        return self._httpd.server_address[1]

    @property
    def auth(self) -> local_guard.SettingsAuth | None:
        return self._auth

    @auth.setter
    def auth(self, value: local_guard.SettingsAuth | None) -> None:
        self._auth = value

    def mind_auth(self) -> local_guard.SettingsAuth:
        with self._auth_lock:
            if self._auth is None:
                from maipai_bot_host.service_cmd import _data_dir

                self._auth = local_guard.SettingsAuth(_data_dir() / "settings-token")
            return self._auth

    def mind_hub(self) -> mind.MindHub:
        with self._mind_lock:
            if self._mind_hub is None:
                if self.hooks.mind_source is None:
                    raise RuntimeError("mind source is not configured")
                self._mind_hub = mind.MindHub(self.hooks.mind_source(self))
            return self._mind_hub

    def start(self) -> None:
        self.pump.start()
        self._thread.start()

    def stop(self) -> None:
        self.stopping.set()
        self._httpd.shutdown()
        self._httpd.server_close()
        self._thread.join(timeout=5)
        self.pump.stop()

    def _context(self) -> SuppressionContext:
        return SuppressionContext(muted=self._muted)

    def _next_seq(self) -> int:
        with self._lock:
            self._cue_seq += 1
            return self._cue_seq

    def render(self, primitive: str, direction_rad: float | None) -> dict[str, Any]:
        """Render one primitive by name and report what the engine did with it."""
        direction = float(direction_rad) if direction_rad is not None else None
        live_doa = self.pump.latest_doa_angle()
        if primitive in _DIRECT:
            result = self.engine.render_primitive(
                primitive,
                self._context(),
                doa_angle_rad=live_doa,
                target_direction_rad=direction,
                cue_seq=self._next_seq(),
            )
        else:
            cue = Cue(cue_seq=self._next_seq(), target_direction_rad=direction, **_CUES[primitive])
            result = self.engine.handle(cue, self._context(), doa_angle_rad=live_doa)
        outcome = {
            "primitive": result.primitive,
            "rendered": result.rendered,
            "suppressed_reason": result.suppressed_reason,
            "rendered_primitive": result.rendered_primitive,
        }
        self.pump.record_outcome(outcome)
        return outcome

    def set_muted(self, muted: bool) -> dict[str, Any]:
        result = self.engine.set_muted(muted, self.arbitration)
        if result is not None:
            self._muted = muted
            self.pump.set_muted(muted)
        outcome = {
            "primitive": None,
            "rendered": result is not None and result.rendered,
            "suppressed_reason": None,
            "rendered_primitive": result.rendered_primitive if result else None,
        }
        self.pump.record_outcome(outcome)
        return outcome
