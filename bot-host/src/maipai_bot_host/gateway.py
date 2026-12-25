"""Narrow, per-role HTTP and WebSocket gateway for leased robot ports."""

from __future__ import annotations

import asyncio
import hmac
import ipaddress
import json
import re
import time
from collections import defaultdict, deque
from collections.abc import Callable
from contextlib import asynccontextmanager
from dataclasses import dataclass
from pathlib import Path

# Home sets this in backend/src/lib/session.ts with setCookie(c, "session", ...).
SESSION_COOKIE_NAME = "session"


@dataclass(frozen=True)
class Route:
    method: str
    pattern: re.Pattern[str]
    grant: str
    pairing_group: str
    path: str = ""


def _path_regex(pattern: str) -> re.Pattern[str]:
    pieces = []
    i = 0
    while i < len(pattern):
        if pattern.startswith("(?:", i):
            end = pattern.find(")", i)
            if end < 0:
                raise ValueError(f"invalid route pattern {pattern}")
            pieces.append(pattern[i : end + 1])
            i = end + 1
        elif pattern[i] == ":":
            end = i + 1
            while end < len(pattern) and (pattern[end].isalnum() or pattern[end] == "_"):
                end += 1
            pieces.append("[^/]+")
            i = end
        elif pattern[i] == "/" and i + 1 < len(pattern) and pattern[i + 1] == "?":
            pieces.append("/?")
            i += 2
        elif pattern[i] == "(":
            end = pattern.find(")", i)
            if end < 0:
                raise ValueError(f"invalid route pattern {pattern}")
            pieces.append(pattern[i : end + 1])
            i = end + 1
        else:
            pieces.append(re.escape(pattern[i]))
            i += 1
    return re.compile("^" + "".join(pieces) + "$")


def load_route_spec(path: str | Path) -> list[Route]:
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    return [Route(row["method"], _path_regex(row["path"]), row["grant"], row["pairingGroup"], row["path"]) for row in data["routes"]]


def load_port_range(path: str | Path) -> tuple[int, int]:
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    return data["port_range"]["min"], data["port_range"]["max"]


class Gateway:
    def __init__(
        self,
        *,
        routes: list[Route],
        roles: set[str],
        device_id: str,
        device_token: str = "",
        token_validator: Callable[[str], bool] | None = None,
        home_host: str = "127.0.0.1",
        home_port: int = 3000,
        failure_limit: int = 8,
        failure_window_s: float = 60.0,
        port_roles: dict[int, set[str]] | None = None,
        port_range: tuple[int, int] = (62900, 62999),
        enforce_range: bool = True,
        max_source_connections: int = 16,
        max_connections: int = 64,
        pairing_limit: int = 20,
        pairing_window_s: float = 60.0,
    ):
        self.routes, self.roles, self.device_id, self.device_token = routes, set(roles), device_id, device_token
        self.token_validator = token_validator or (lambda token: hmac.compare_digest(token, self.device_token))
        self.home_host, self.home_port = home_host, home_port
        self.failure_limit, self.failure_window_s = failure_limit, failure_window_s
        self._failures: dict[str, deque[float]] = defaultdict(deque)
        self.home_requests = 0
        self._bound_device_ids: dict[int, str] = {}
        self._port_roles = port_roles or {}
        self.port_min, self.port_max = port_range
        self.enforce_range = enforce_range
        self.max_source_connections, self.max_connections = max_source_connections, max_connections
        self._active_total = 0
        self._active_sources: dict[str, int] = defaultdict(int)
        # Pairing window per port: open only for a robot that has no device token yet, closed for good once Home approves
        # the pairing. Nothing is open until open_pairing() is called, so a gateway that is never told is closed.
        self._pairing_open: set[int] = set()
        self.pairing_limit, self.pairing_window_s = pairing_limit, pairing_window_s
        self._pairing_hits: dict[int, deque[float]] = defaultdict(deque)

    def open_pairing(self, port: int) -> None:
        """Let the not-yet-paired robot on this control port reach the quick-connect routes."""
        self._pairing_open.add(port)

    def close_pairing(self, port: int) -> None:
        self._pairing_open.discard(port)

    def pairing_is_open(self, port: int) -> bool:
        return port in self._pairing_open

    def pairing_rate_limited(self, port: int) -> bool:
        """Count one pairing request against the port; True when it is over the limit."""
        now = time.monotonic()
        events = self._pairing_hits[port]
        while events and now - events[0] > self.pairing_window_s:
            events.popleft()
        if len(events) >= self.pairing_limit:
            return True
        events.append(now)
        return False

    @classmethod
    def from_spec(cls, path: str | Path, **kwargs) -> Gateway:
        return cls(routes=load_route_spec(path), port_range=load_port_range(path), **kwargs)

    @staticmethod
    def source_allowed(source: str) -> bool:
        try:
            address = ipaddress.ip_address(source.split("%", 1)[0])
        except ValueError:
            return False
        return address.is_loopback or address.is_private or address in ipaddress.ip_network("100.64.0.0/10")

    def record_failure(self, source: str) -> bool:
        now = time.monotonic()
        events = self._failures[source]
        while events and now - events[0] > self.failure_window_s:
            events.popleft()
        if len(events) >= self.failure_limit:
            return False
        events.append(now)
        return True

    def source_rate_limited(self, source: str) -> bool:
        events = self._failures[source]
        now = time.monotonic()
        while events and now - events[0] > self.failure_window_s:
            events.popleft()
        return len(events) >= self.failure_limit

    def authorize(
        self,
        device_id: str,
        method: str,
        path: str,
        authorization: str | None,
        roles: set[str] | None = None,
        session_cookie: str | None = None,
        port: int | None = None,
    ) -> int | Route:
        if device_id != self.device_id:
            return 403
        route = next((r for r in self.routes if r.method == method.upper() and r.pattern.fullmatch(path)), None)
        if route is None:
            return 404
        grants = {"control": {"control"}, "voice": {"mic", "speaker"}, "avatar": {"screen"}, "vision": {"camera"}}
        if not any(route.grant in grants.get(role, set()) for role in (roles or self.roles)):
            return 404
        token = authorization.removeprefix("Bearer ") if authorization else ""
        if route.pairing_group == "pairing":
            # The code is the credential, so nothing else is checked, but only while this robot's window is open.
            return route if port is not None and self.pairing_is_open(port) else 404
        if route.pairing_group == "enrollment":
            return route  # the device token in the body is the credential; Home validates it
        bearer_valid = bool(re.fullmatch(r"Bearer [\x21-\x7e]{1,512}", authorization or ""))
        if authorization and not bearer_valid:
            return 401
        if not bearer_valid and session_cookie is None:
            return 401
        if bearer_valid and self.device_token and not self.token_validator(token):
            return 401
        return route

    @asynccontextmanager
    async def serve(self, host: str, port: int):
        if self.enforce_range and not self.port_min <= port <= self.port_max:
            raise ValueError(f"gateway port must be within {self.port_min}-{self.port_max}")
        self._bound_device_ids[port] = self.device_id
        server = await asyncio.start_server(lambda r, w: self._accept(r, w, port), host, port)
        try:
            yield server
        finally:
            server.close()
            await server.wait_closed()

    def _accept(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter, port: int) -> None:
        peer = writer.get_extra_info("peername")
        source = str(peer[0]) if peer else ""
        if self._active_total >= self.max_connections or self._active_sources[source] >= self.max_source_connections:

            async def reject():
                try:
                    await self._reply(writer, 503, b"busy")
                finally:
                    writer.close()

            asyncio.create_task(reject())
            return
        self._active_total += 1
        self._active_sources[source] += 1
        asyncio.create_task(self._handle(reader, writer, port, reserved=True, reserved_source=source))

    async def _handle(
        self,
        reader: asyncio.StreamReader,
        writer: asyncio.StreamWriter,
        port: int | None = None,
        *,
        reserved: bool = False,
        reserved_source: str = "",
    ) -> None:
        peer = writer.get_extra_info("peername")
        source = str(peer[0]) if peer else ""
        acquired = reserved
        if reserved:
            source = reserved_source
        try:
            if not self.source_allowed(source) or self.source_rate_limited(source):
                return await self._reply(writer, 403, b"refused")
            if not reserved:
                if self._active_total >= self.max_connections or self._active_sources[source] >= self.max_source_connections:
                    return await self._reply(writer, 503, b"busy")
                self._active_total += 1
                self._active_sources[source] += 1
                acquired = True
            head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), 5)
            if len(head) > 16384:
                return await self._reply(writer, 431, b"head too large")
            lines = head[:-4].decode("latin1").split("\r\n")
            first = lines[0].split(" ")
            if len(first) != 3:
                return await self._reply(writer, 400, b"bad request")
            method, target, _ = first
            headers_list = [(k.strip().lower(), v.strip()) for line in lines[1:] if ":" in line for k, v in [line.split(":", 1)]]
            counts = defaultdict(int)
            for k, _ in headers_list:
                counts[k] += 1
            headers = dict(headers_list)
            if (
                counts["transfer-encoding"]
                or counts["content-length"] > 1
                or counts["host"] > 1
                or counts["authorization"] > 1
                or counts["cookie"] > 1
                or counts["origin"] > 1
            ):
                self.record_failure(source)
                return await self._reply(writer, 400, b"ambiguous headers")
            if counts["host"] != 1:
                self.record_failure(source)
                return await self._reply(writer, 400, b"host required")
            origin = headers.get("origin")
            if origin:
                from urllib.parse import urlsplit

                origin_parts = urlsplit(origin)
                if not origin_parts.netloc or origin_parts.netloc != headers["host"] or origin_parts.scheme not in {"http", "https"}:
                    self.record_failure(source)
                    return await self._reply(writer, 403, b"origin refused")
            if "content-length" in headers and (not headers["content-length"].isdigit()):
                self.record_failure(source)
                return await self._reply(writer, 400, b"bad content length")
            if not target.startswith("/") or target.startswith("//"):
                return await self._reply(writer, 404, b"refused")
            path, _, query = target.partition("?")
            if any(c in target for c in ("%", "\\", "..", "//", "\x00", " ")) or not target.isascii():
                return await self._reply(writer, 404, b"refused")
            upgrade = headers.get("upgrade", "").lower() == "websocket"
            duplex_path = path in {"/api/voice/duplex", "/api/voice/duplex/"}
            if upgrade and not duplex_path:
                return await self._reply(writer, 400, b"upgrade refused")
            pairing_groups = {"pairing", "enrollment"}
            pairing_route = next(
                (r for r in self.routes if r.method == method.upper() and r.pairing_group in pairing_groups and r.pattern.fullmatch(path)),
                None,
            )
            if pairing_route is not None:
                # Exact path, no smuggled query: only the poll token may ride in a query, and only on the poll route.
                is_poll = path.rstrip("/").endswith("/poll")
                allowed_query = re.fullmatch(r"poll_token=[A-Za-z0-9_.~-]{1,256}", query) if is_poll else not query
                if not allowed_query:
                    self.record_failure(source)
                    return await self._reply(writer, 404, b"refused")
            auth = headers.get("authorization")
            session_cookie = None
            if "cookie" in headers:
                for pair in headers["cookie"].split(";"):
                    name, sep, value = pair.strip().partition("=")
                    if name == SESSION_COOKIE_NAME and sep and re.fullmatch(r"[\x21-\x7e]{1,512}", value):
                        session_cookie = f"{name}={value}"
                        break
            port = port or writer.get_extra_info("sockname")[1]
            bound_device = self._bound_device_ids.get(port, self.device_id)
            role_set = self._port_roles.get(port, self.roles)
            result = self.authorize(bound_device, method, path, auth, role_set, session_cookie, port)
            pairing_hit = not isinstance(result, int) and result.pairing_group in {"pairing", "enrollment"}
            if pairing_hit and self.pairing_rate_limited(port):
                return await self._reply(writer, 429, b"too many pairing requests")
            if isinstance(result, int):
                self.record_failure(source)
                return await self._reply(writer, result, b"refused")
            if upgrade and result.path.startswith("/api/voice/duplex"):
                headers["_session_cookie"] = session_cookie or ""
                headers["_bound_device"] = bound_device
                return await self._websocket(reader, writer, target, headers, source)
            length = int(headers.get("content-length", "0"))
            cap = 8 * 1024 * 1024 if result.grant == "camera" else 1024 * 1024
            if result.pairing_group in {"pairing", "enrollment"}:
                cap = 4096
            if length > cap:
                return await self._reply(writer, 413, b"body too large")
            body = await asyncio.wait_for(reader.readexactly(length), 10) if length else b""
            self.home_requests += 1
            upstream_reader, upstream_writer = await asyncio.open_connection(self.home_host, self.home_port)
            upstream_target = path + (("?" + query) if "?" in target else "")
            safe_headers = [
                ("Host", f"{self.home_host}:{self.home_port}"),
                ("Content-Length", str(len(body))),
                ("Connection", "close"),
                ("X-Maipai-Gateway-Device", bound_device),
            ]
            for name in ("authorization", "content-type"):
                if name in headers:
                    safe_headers.append((name.title(), headers[name]))
            if session_cookie:
                safe_headers.append(("Cookie", session_cookie))
            upstream_writer.write(
                f"{method} {upstream_target} HTTP/1.1\r\n".encode()
                + b"".join(f"{k}: {v}\r\n".encode("latin1") for k, v in safe_headers)
                + b"\r\n"
                + body
            )
            await upstream_writer.drain()
            status_line = await asyncio.wait_for(upstream_reader.readline(), 60)
            try:
                status = int(status_line.split(b" ", 2)[1])
            except (IndexError, ValueError):
                status = 0
            if status in {401, 403}:
                self.record_failure(source)
            writer.write(status_line)
            await writer.drain()
            watch = result.pairing_group == "pairing" and status == 200 and path.rstrip("/").endswith("/poll")
            tail = b""
            while chunk := await asyncio.wait_for(upstream_reader.read(65536), 60):
                if watch and len(tail) < 8192:
                    tail += chunk
                writer.write(chunk)
                await writer.drain()
            if watch and b'"approved"' in tail:
                self.close_pairing(port)  # the robot has its token: the window never opens again until Home says so
            upstream_writer.close()
            await upstream_writer.wait_closed()
        except (asyncio.IncompleteReadError, asyncio.LimitOverrunError, TimeoutError, OSError, ValueError):
            if not writer.is_closing():
                try:
                    await self._reply(writer, 502, b"upstream unavailable")
                except OSError:
                    pass
        finally:
            if acquired:
                self._active_total -= 1
                self._active_sources[source] -= 1
            writer.close()
            try:
                await writer.wait_closed()
            except OSError:
                pass

    async def _websocket(self, reader, writer, target, headers, source="") -> None:
        upstream_reader = upstream_writer = None
        try:
            upstream_reader, upstream_writer = await asyncio.open_connection(self.home_host, self.home_port)
            self.home_requests += 1
            upstream_writer.write(f"GET {target} HTTP/1.1\r\nHost: {self.home_host}:{self.home_port}\r\n".encode())
            upstream_writer.write(b"Connection: Upgrade\r\nUpgrade: websocket\r\n")
            upstream_writer.write(f"X-Maipai-Gateway-Device: {headers.get('_bound_device', self.device_id)}\r\n".encode())
            for name, value in headers.items():
                if name.startswith("sec-websocket-") or name == "authorization":
                    upstream_writer.write(f"{name}: {value}\r\n".encode("latin1"))
            cookie = headers.get("_session_cookie")
            if cookie:
                upstream_writer.write(f"Cookie: {cookie}\r\n".encode("latin1"))
            upstream_writer.write(b"\r\n")
            await upstream_writer.drain()
            response = await asyncio.wait_for(upstream_reader.readuntil(b"\r\n\r\n"), 5)
            if b" 101 " not in response.split(b"\r\n", 1)[0]:
                try:
                    status = int(response.split(b" ", 2)[1])
                except (IndexError, ValueError):
                    status = 0
                if status in {401, 403}:
                    self.record_failure(source)
                writer.write(response)
                await writer.drain()
                return
            writer.write(response)
            await writer.drain()

            async def copy(source, destination):
                while chunk := await asyncio.wait_for(source.read(65536), 300):
                    destination.write(chunk)
                    await destination.drain()

            await asyncio.gather(copy(reader, upstream_writer), copy(upstream_reader, writer))
        except (OSError, TimeoutError, asyncio.IncompleteReadError):
            await self._reply(writer, 502, b"upstream unavailable")
        finally:
            if upstream_writer:
                upstream_writer.close()
                try:
                    await upstream_writer.wait_closed()
                except OSError:
                    pass

    @staticmethod
    async def _reply(writer: asyncio.StreamWriter, status: int, body: bytes) -> None:
        names = {
            401: "Unauthorized",
            403: "Forbidden",
            404: "Not Found",
            413: "Payload Too Large",
            429: "Too Many Requests",
            502: "Bad Gateway",
        }
        reason = names.get(status, "Error")
        writer.write(f"HTTP/1.1 {status} {reason}\r\nContent-Length: {len(body)}\r\nConnection: close\r\n\r\n".encode() + body)
        await writer.drain()
