# ruff: noqa: E501
"""The core settings page served by the running host (loopback only).

The same routes the dashboard has, hosted next to the live voice link so the page shows live robot
state. Only the machine running the host can open it, or a phone with the settings token.

The bot supplies the page logic: a backend object (see ``SettingsBackendLike``), passed to ``SettingsServer`` or made by
``seams.settings_backend_factory`` through ``make_server``. Two optional hooks in ``seams`` adjust a POST: a per-path body limit
and a step that prepares the body.
"""

from __future__ import annotations

import json
import logging
import threading
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any, Protocol
from urllib.parse import parse_qs, urlsplit

from maipai_bot_host import identity, local_guard, seams
from maipai_bot_host.i18n import normalize

LOG = logging.getLogger(__name__)


class SettingsBackendLike(Protocol):
    """What the server needs from a bot's settings page logic."""

    language: str

    def route_get(self, path: str, lang: str, admin: Any, query: str) -> Any:
        """None for an unknown path, a ``(status, content_type, body)`` tuple, or a streamed reply with ``chunks``,
        ``content_type`` and ``status``. ``admin`` is True on the host computer, ``token_access`` for a phone, False otherwise."""
        ...

    def route_post(self, path: str, body: dict, admin: Any) -> tuple[int, Any] | None:
        """None for an unknown path, else ``(status, JSON-able payload)``."""
        ...

LOOPBACK = {"127.0.0.1", "::1"}
FAILED = (
    "The host hit an unexpected problem with that action and nothing was changed. "
    "Press the button again; if it keeps failing, restart the host and check its log."
)


class _Handler(BaseHTTPRequestHandler):
    server: SettingsServer
    timeout = 10  # a client that sends headers and no body is dropped after ten seconds (review fix)

    def log_message(self, *_args: object) -> None:
        return

    def _reply(self, status: int, body: bytes, content_type: str) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if getattr(self, "_set_cookie", False):
            self.send_header(
                "Set-Cookie",
                f"{local_guard.COOKIE}={self.server.auth.token}; Path=/; HttpOnly; SameSite=Strict",
            )
        self.end_headers()
        self.wfile.write(body)

    def _not_found(self, path: str) -> None:
        """An address nothing answers: a browser gets a plain page with a way back, a program gets one plain sentence in JSON."""
        if path == "/":
            self.send_response(HTTPStatus.FOUND)
            self.send_header("Location", "/settings")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        if "text/html" in self.headers.get("Accept", ""):
            line = "That page does not exist."
            page = (
                "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'>"
                f"<title>Not found</title><body style='font:16px system-ui;margin:2rem auto;max-width:32rem;padding:0 16px'><p>{line}</p>"
                "<p><a href='/settings'>Open the dashboard</a></p></body>"
            )
            return self._reply(HTTPStatus.NOT_FOUND, page.encode(), "text/html; charset=utf-8")
        self._error(HTTPStatus.NOT_FOUND, "That address does not exist. Open the dashboard at /settings.")

    def _error(self, status: int, message: str) -> None:
        self._reply(status, json.dumps({"error": message}).encode(), "application/json")

    def _local(self) -> bool:
        return local_guard.request_is_local(self.client_address[0], self.headers)

    def _token_login(self) -> bool:
        """A phone (or a proxied page) logged in with the settings token."""
        auth = self.server.auth
        return auth is not None and auth.valid(self.headers, urlsplit(self.path).query, self.client_address[0])

    def _admin(self):
        """True on the host computer; the token scope for a phone; False otherwise."""
        if self._local():
            return True
        return self.server.token_access if self._token_login() else False

    def _login_needed(self) -> bool:
        """Refuse a request that is neither local nor logged in; says how to log in."""
        if self._admin():
            return False
        if self.server.auth is None:
            return False  # no login configured: the Host check and the local flag decide
        self._error(
            HTTPStatus.UNAUTHORIZED,
            f"Open the settings page with your settings token. Run `{local_guard.token_command()}` on "
            "the host computer, then open /settings?token=<the token> once on this device.",
        )
        return True

    def _host_refused(self) -> bool:
        """A name that is not this computer (a rebound hostname) reads nothing."""
        if local_guard.host_is_local(self.headers.get("Host", "")):
            return False
        self._error(
            HTTPStatus.FORBIDDEN,
            "That request named another address. Open the settings page on this host at "
            "http://127.0.0.1.",
        )
        return True

    def do_GET(self) -> None:  # noqa: N802
        if self._login_needed():
            return
        self._set_cookie = (
            self.server.auth is not None
            and not self._local()
            and "token=" in urlsplit(self.path).query
        )
        if not self._token_login() and self._host_refused():
            return
        parts = urlsplit(self.path)
        lang = (parse_qs(parts.query).get("lang") or [""])[0] or self.headers.get(
            "Accept-Language", ""
        ).split(",")[0] or self.server.backend.language
        try:
            routed = self.server.backend.route_get(parts.path, normalize(lang), self._admin(), parts.query)
        except Exception:
            LOG.warning("settings page GET %s failed", parts.path, exc_info=True)
            return self._error(HTTPStatus.INTERNAL_SERVER_ERROR, FAILED)
        if routed is None:
            return self._not_found(parts.path)
        if hasattr(routed, "chunks") and hasattr(routed, "content_type"):
            self.send_response(routed.status)
            self.send_header("Content-Type", routed.content_type)
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Accel-Buffering", "no")
            self.end_headers()
            try:
                for chunk in routed.chunks:
                    self.wfile.write(chunk)
                    self.wfile.flush()
            except (BrokenPipeError, ConnectionResetError):
                pass
            finally:
                close = getattr(routed.chunks, "close", None)
                if callable(close):
                    close()
            return
        status, content_type, body = routed
        self._reply(status, body, content_type)

    def do_POST(self) -> None:  # noqa: N802
        self._set_cookie = False
        if self._login_needed():
            return
        host, origin = self.headers.get("Host", ""), self.headers.get("Origin")
        by_token = not self._local() and self._token_login()
        if (not by_token and not local_guard.host_is_local(host)) or (
            origin is not None and urlsplit(origin).netloc != host
        ):
            return self._error(
                HTTPStatus.FORBIDDEN,
                "That request came from another page. Open the settings page on this host.",
            )
        if self.headers.get_content_type() != "application/json":
            return self._error(HTTPStatus.UNSUPPORTED_MEDIA_TYPE, "Send application/json.")
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            return self._error(HTTPStatus.BAD_REQUEST, "The Content-Length header is not a number.")
        post_path = urlsplit(self.path).path
        limit = local_guard.limit_for(post_path)
        if length < 0 or length > limit:
            return self._error(
                HTTPStatus.REQUEST_ENTITY_TOO_LARGE,
                "That request is too large. Send less data and try again.",
            )
        try:
            body = json.loads(self.rfile.read(length) or b"{}")
            if not isinstance(body, dict):
                raise ValueError("The body must be a JSON object.")
        except ValueError as error:
            return self._error(HTTPStatus.BAD_REQUEST, str(error))
        body.pop("_source", None)
        prepare = seams.settings_prepare_body
        if prepare is not None:  # the bot sets any server-made field here, after "_source" was dropped, never taken from the client
            prepare(urlsplit(self.path).path, body, self.client_address[0])
        try:
            routed = self.server.backend.route_post(urlsplit(self.path).path, body, self._admin())
        except Exception:
            LOG.warning("settings page POST %s failed", urlsplit(self.path).path, exc_info=True)
            return self._error(HTTPStatus.INTERNAL_SERVER_ERROR, FAILED)
        if routed is None:
            return self._error(HTTPStatus.NOT_FOUND, "That address does not exist. Open the dashboard at /settings.")
        status, payload = routed
        self._reply(status, json.dumps(payload).encode(), "application/json")


class SettingsServer(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(
        self,
        backend: SettingsBackendLike,
        host: str = "127.0.0.1",
        port: int = 8051,
        auth: local_guard.SettingsAuth | None = None,
        token_access: Any = None,
    ) -> None:
        if auth is None and host not in LOOPBACK:
            # A page that listens beyond this computer must ask for the settings token; refuse the combination so a later change cannot open it.
            raise ValueError("The settings page cannot listen beyond this computer without a settings token. Pass a SettingsAuth, or bind to 127.0.0.1.")
        super().__init__((host, port), _Handler)
        self.backend = backend
        self.auth = auth  # None: loopback only, no login
        # What a token login passes to the backend as ``admin``: this argument, else the backend's ``token_access`` attribute, else True.
        self.token_access = token_access if token_access is not None else getattr(backend, "token_access", True)
        self._thread: threading.Thread | None = None

    @property
    def port(self) -> int:
        return self.server_address[1]

    def start(self) -> None:
        self._thread = threading.Thread(target=self.serve_forever, name="settings-page", daemon=True)
        self._thread.start()

    def stop(self) -> None:
        self.shutdown()
        self.server_close()


def make_server(host: str = "127.0.0.1", port: int | None = None, auth: local_guard.SettingsAuth | None = None) -> SettingsServer:
    """A server for the backend the bot's ``seams.settings_backend_factory`` makes. The port defaults to the identity's
    environment variable, then its default port."""
    factory = seams.settings_backend_factory
    if factory is None:
        raise RuntimeError("No settings backend is set. The bot's package must call maipai_bot_host.seams.set_settings_backend_factory(...) when it is imported.")
    if port is None:
        import os

        ident = identity.current()
        port = int(os.environ.get(ident.settings_port_env) or ident.settings_port_default)
    return SettingsServer(factory(), host=host, port=port, auth=auth)
