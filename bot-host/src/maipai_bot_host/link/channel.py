"""The authenticated Home-to-robot command WebSocket."""

from __future__ import annotations

import json
import logging
import queue
import threading
import time
from collections import deque
from collections.abc import Callable, Mapping
from datetime import UTC, datetime
from urllib.parse import urlparse

from websockets.exceptions import ConnectionClosed
from websockets.sync.client import ClientConnection, connect

logger = logging.getLogger("maipai_bot_host.link.channel")

Handler = Callable[[dict], dict | None]

# Home sends a heartbeat every 15 s; three missed ones mean the link is dead even though the socket still looks open.
SILENCE_LIMIT_S = 45.0
STABLE_CONNECTION_S = 60.0
SEEN_ID_LIMIT = 4096
STOP_DRAIN_S = 5.0  # how long run() waits at stop for commands already received


def _refused_sign_in(exc: Exception) -> bool:
    """Home answered the connect with HTTP 401 or 403 (the session ran out)."""
    status = getattr(getattr(exc, "response", None), "status_code", None)
    return status in (401, 403) or "HTTP 401" in str(exc) or "HTTP 403" in str(exc)


def _epoch(value: object) -> float | None:
    """An ISO 8601 wire time as epoch seconds; None when absent or unreadable."""
    if not isinstance(value, str):
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00")).timestamp()
    except ValueError:
        return None


class CommandChannel:
    """Reconnect, replay and dispatch durable hub commands once per id."""

    def __init__(
        self,
        base_url: str,
        session_cookie: str,
        *,
        handlers: Mapping[str, Handler] | None = None,
        time_handler: Callable[[str], None] | None = None,
        settings_handler: Callable[[dict], None] | None = None,
        on_drop: Callable[[str], None] | None = None,
        credentials: Callable[[], tuple[str, str]] | None = None,
        wall_clock: Callable[[], float] = time.time,
        reconnect_delay_s: float = 1.0,
        connector: Callable = connect,
        clock: Callable[[], float] = time.monotonic,
        silence_limit_s: float = SILENCE_LIMIT_S,
        default_handler: Callable[[str, dict], dict | None] | None = None,
        ack_fields: Callable[[dict | None], dict] | None = None,
        ack_on_error: bool = False,
        header_hook: Callable[[dict[str, str]], dict[str, str]] | None = None,
        ssl_context: object | None = None,
        heartbeat_s: float | None = None,
        on_auth_failure: Callable[[], None] | None = None,
        reply_handler: Callable[[dict], None] | None = None,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.session_cookie = session_cookie
        self.handlers = dict(handlers or {})
        self.last_hub_time: str | None = None
        self.last_settings_change: dict | None = None
        self.handlers.setdefault("time", self._time_command)
        self.handlers.setdefault("settings_changed", self._settings_command)
        self._time_handler = time_handler
        self._settings_handler = settings_handler
        self._on_drop = on_drop
        self._credentials = credentials or (lambda: (self.base_url, self.session_cookie))
        self._wall_clock = wall_clock
        self._reconnect_delay_s = reconnect_delay_s
        self._connect = connector
        self._clock = clock
        self._silence_limit_s = silence_limit_s
        # Optional, for a bot whose Home link differs a little (all off by default, so a bot that sets none behaves as before):
        # ``default_handler(kind, payload)`` takes every kind with no handler; ``ack_fields(result)`` builds extra top-level ack keys from
        # a handler's answer (instead of ``state``); ``ack_on_error`` still acknowledges a command whose handler raised; ``header_hook``
        # may rewrite the connect headers (cookie shape, origin); ``ssl_context`` is used for ``wss``; ``heartbeat_s`` sends our own
        # heartbeat that often; ``on_auth_failure`` runs when Home refuses the sign-in (HTTP 401 or 403), so the bot can sign in again.
        self._default_handler = default_handler
        self._ack_fields = ack_fields
        self._ack_on_error = ack_on_error
        self._header_hook = header_hook
        self._ssl_context = ssl_context
        self._heartbeat_s = heartbeat_s
        self._on_auth_failure = on_auth_failure
        self._reply_handler = reply_handler
        self._processed_ids: set[str] = set()
        self._processed_order: deque[str] = deque()
        self.last_event_id: str | None = None
        self._hub_clock: tuple[float, float] | None = None  # (hub epoch seconds, our monotonic time when heard)
        self._ws_lock = threading.Lock()
        self._ws: ClientConnection | None = None
        self._drop_listeners: list[Callable[[], None]] = []

    @property
    def connected(self) -> bool:
        with self._ws_lock:
            return self._ws is not None

    def add_drop_listener(self, listener: Callable[[], None]) -> None:
        """Called (on the channel thread) every time an open connection is lost."""
        self._drop_listeners.append(listener)

    def send_frame(self, frame: dict) -> bool:
        """Send one robot channel frame on the open socket; False when there is none."""
        with self._ws_lock:
            ws = self._ws
            if ws is None:
                return False
            try:
                ws.send(json.dumps(frame))
            except (ConnectionClosed, OSError):
                return False
        return True

    def _set_ws(self, ws: ClientConnection | None) -> None:
        with self._ws_lock:
            self._ws = ws
        if ws is None:
            for listener in list(self._drop_listeners):
                try:
                    listener()
                except Exception:
                    logger.warning("command channel drop listener failed", exc_info=True)

    def _time_command(self, payload: dict) -> None:
        hub_time = payload.get("hub_time")
        if isinstance(hub_time, str):
            self.last_hub_time = hub_time
            if self._time_handler is not None:
                self._time_handler(hub_time)

    def _settings_command(self, payload: dict) -> None:
        self.last_settings_change = dict(payload)
        if self._settings_handler is not None:
            self._settings_handler(payload)

    def _url(self, base_url: str | None = None) -> str:
        parsed = urlparse(base_url or self.base_url)
        if parsed.scheme not in {"http", "https"}:
            raise ValueError("hub URL must use HTTP or HTTPS")
        scheme = "wss" if parsed.scheme == "https" else "ws"
        return f"{scheme}://{parsed.netloc}/api/devices/me/events"

    def _headers(self, session_cookie: str | None = None) -> dict[str, str]:
        cookie = self.session_cookie if session_cookie is None else session_cookie
        headers = {"Cookie": f"session={cookie}"}
        if self.last_event_id:
            headers["Last-Event-ID"] = self.last_event_id
        return self._header_hook(headers) if self._header_hook is not None else headers

    def _send_heartbeat(self, ws: ClientConnection) -> None:
        device_time = datetime.fromtimestamp(self._wall_clock(), UTC).isoformat(timespec="seconds").replace("+00:00", "Z")
        ws.send(json.dumps({"type": "heartbeat", "device_time": device_time}))

    def _observe_hub_clock(self, message: dict) -> None:
        """Heartbeats are live, so their ``hub_time`` is safe to keep; a replayed ``time`` command can be hours old."""
        heard = _epoch(message.get("hub_time"))
        if heard is not None:
            self._hub_clock = (heard, self._clock())

    def _expired(self, message: dict) -> bool:
        """Judged on the hub's clock once heard, because a robot's own clock can be wrong after boot."""
        expires = _epoch(message.get("expires_at"))
        if expires is None:
            return False
        if self._hub_clock is None:
            return expires <= self._wall_clock()
        hub_time, heard_at = self._hub_clock
        return expires <= hub_time + (self._clock() - heard_at)

    def _handle_text(self, raw: str, ws: ClientConnection, commands: queue.Queue | None = None) -> None:
        """One frame from the hub. A command goes to ``commands`` when given, so this thread stays free for heartbeats."""
        try:
            message = json.loads(raw)
        except (json.JSONDecodeError, TypeError):
            logger.warning("ignored malformed hub channel message")
            return
        if not isinstance(message, dict):
            logger.warning("ignored non-object hub channel message")
            return
        message_type = message.get("type")
        if message_type in ("heartbeat", "heartbeat_ack"):
            self._observe_hub_clock(message)
        if message_type == "heartbeat":
            device_time = datetime.fromtimestamp(self._wall_clock(), UTC).isoformat(timespec="seconds").replace("+00:00", "Z")
            ws.send(json.dumps({"type": "heartbeat", "device_time": device_time}))
            return
        if message_type != "device-command":
            if self._reply_handler is not None:
                try:
                    self._reply_handler(message)
                except Exception:
                    logger.warning("command channel reply handler failed", exc_info=True)
            return
        if commands is None:
            self._run_command(message, ws)
        else:
            commands.put((message, ws))

    def _command_worker(self, commands: queue.Queue) -> None:
        """Run commands one at a time in the order received, which also keeps the once-per-id rule."""
        while (item := commands.get()) is not None:
            message, ws = item
            try:
                self._run_command(message, ws)
            except (ConnectionClosed, OSError):
                logger.info("hub command ack not sent; the link dropped")
            except Exception:
                logger.warning("hub command failed", exc_info=True)

    def _run_command(self, message: dict, ws: ClientConnection) -> None:
        event_id = message.get("id")
        kind = message.get("kind")
        payload = message.get("payload", {})
        if not isinstance(event_id, str) or not event_id or not isinstance(kind, str):
            logger.warning("ignored hub command without an id or kind")
            return
        response_state = None
        if event_id not in self._processed_ids:
            if self._expired(message):
                logger.info("hub command %s expired before it could run", kind)
                self._send_ack(ws, {"type": "ack", "id": event_id, "result": "expired"})
                return
            handler = self.handlers.get(kind)
            if handler is None and self._default_handler is not None:
                default = self._default_handler

                def handler(body: dict, _kind: str = kind) -> dict | None:
                    return default(_kind, body)

            if handler is not None:
                try:
                    response_state = handler(payload if isinstance(payload, dict) else {})
                except Exception:
                    logger.warning("hub command %s failed", kind, exc_info=True)
                    if not self._ack_on_error:
                        return
            # Record before sending the ack so an interrupted ack cannot
            # repeat a successful side effect when the event is replayed.
            self._processed_ids.add(event_id)
            self._processed_order.append(event_id)
            if len(self._processed_order) > SEEN_ID_LIMIT:
                self._processed_ids.remove(self._processed_order.popleft())
        ack: dict = {"type": "ack", "id": event_id}
        if self._ack_fields is not None:
            ack.update(self._ack_fields(response_state if isinstance(response_state, dict) else None))
        elif response_state:
            ack["state"] = response_state
        self._send_ack(ws, ack)

    def _send_ack(self, ws: ClientConnection, ack: dict) -> None:
        with self._ws_lock:
            ws = self._ws or ws  # the link may have reconnected while the handler ran
        ws.send(json.dumps(ack))
        self.last_event_id = ack["id"]

    def _receive(self, ws: ClientConnection, stop_event: threading.Event, commands: queue.Queue) -> None:
        heard = self._clock()
        beat_at = heard
        while not stop_event.is_set():
            if self._heartbeat_s is not None and self._clock() - beat_at >= self._heartbeat_s:
                beat_at = self._clock()
                self._send_heartbeat(ws)
            try:
                message = ws.recv(timeout=0.5)
            except TimeoutError:
                if self._clock() - heard > self._silence_limit_s:
                    raise TimeoutError("nothing heard from the hub; the link is half open") from None
                continue
            heard = self._clock()
            if not isinstance(message, str):
                continue
            self._handle_text(message, ws, commands)

    def run(self, stop_event: threading.Event) -> None:
        commands: queue.Queue = queue.Queue()
        worker = threading.Thread(target=self._command_worker, args=(commands,), daemon=True, name="hub-commands")
        worker.start()
        try:
            self._run_link(stop_event, commands)
        finally:
            commands.put(None)
            worker.join(STOP_DRAIN_S)

    def _run_link(self, stop_event: threading.Event, commands: queue.Queue) -> None:
        delay = self._reconnect_delay_s
        while not stop_event.is_set():
            try:
                base_url, session_cookie = self._credentials()
                url = self._url(base_url)
                extra = {"ssl": self._ssl_context} if self._ssl_context is not None and url.startswith("wss:") else {}
                with self._connect(
                    url,
                    additional_headers=self._headers(session_cookie),
                    open_timeout=10,
                    close_timeout=2,
                    ping_interval=None,
                    **extra,
                ) as ws:
                    opened_at = self._clock()
                    self._set_ws(ws)
                    try:
                        self._receive(ws, stop_event, commands)
                    finally:
                        if self._clock() - opened_at >= STABLE_CONNECTION_S:
                            delay = self._reconnect_delay_s
                        self._set_ws(None)
            except (ConnectionClosed, OSError, TimeoutError, ValueError) as exc:
                if not stop_event.is_set():
                    logger.info(
                        "hub command channel reconnecting after %s: %s",
                        type(exc).__name__,
                        str(exc)[:200],
                        exc_info=isinstance(exc, ValueError),
                    )
                    if self._on_drop is not None:
                        try:
                            self._on_drop(f"command channel lost: {type(exc).__name__}")
                        except Exception:
                            logger.warning("command channel drop callback failed", exc_info=True)
            except Exception as exc:
                if not stop_event.is_set():
                    logger.warning("hub command channel failed", exc_info=True)
                    if self._on_auth_failure is not None and _refused_sign_in(exc):
                        self._on_auth_failure()
                    if self._on_drop is not None:
                        try:
                            self._on_drop("command channel failed")
                        except Exception:
                            logger.warning("command channel drop callback failed", exc_info=True)
            stop_event.wait(delay)
            delay = min(max(delay * 2, self._reconnect_delay_s), 30.0)
