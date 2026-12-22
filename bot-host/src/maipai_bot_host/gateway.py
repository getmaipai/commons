"""Narrow, per-role HTTP and WebSocket gateway for leased robot ports."""

from __future__ import annotations

import asyncio
import ipaddress
import json
import re
import time
from collections import defaultdict, deque
from collections.abc import Callable
from contextlib import asynccontextmanager
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlsplit


@dataclass(frozen=True)
class Route:
    method: str
    pattern: re.Pattern[str]
    grant: str
    pairing_group: str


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
    return [Route(row["method"], _path_regex(row["path"]), row["grant"], row["pairingGroup"]) for row in data["routes"]]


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
        device_token: str,
        token_validator: Callable[[str], bool] | None = None,
        home_host: str = "127.0.0.1",
        home_port: int = 3000,
        failure_limit: int = 8,
        failure_window_s: float = 60.0,
        port_roles: dict[int, set[str]] | None = None,
        port_range: tuple[int, int] = (62900, 62999),
        enforce_range: bool = True,
    ):
        self.routes, self.roles, self.device_id, self.device_token = routes, set(roles), device_id, device_token
        self.token_validator = token_validator or (lambda token: token == self.device_token)
        self.home_host, self.home_port = home_host, home_port
        self.failure_limit, self.failure_window_s = failure_limit, failure_window_s
        self._failures: dict[str, deque[float]] = defaultdict(deque)
        self.home_requests = 0
        self._bound_device_ids: dict[int, str] = {}
        self._port_roles = port_roles or {}
        self.port_min, self.port_max = port_range
        self.enforce_range = enforce_range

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

    def authorize(self, device_id: str, method: str, path: str, authorization: str | None, roles: set[str] | None = None) -> int | Route:
        if device_id != self.device_id:
            return 403
        route = next((r for r in self.routes if r.method == method.upper() and r.pattern.fullmatch(path)), None)
        if route is None:
            return 404
        grants = {"control": {"control"}, "voice": {"mic", "speaker"}, "avatar": {"screen"}, "vision": {"camera"}}
        if not any(route.grant in grants.get(role, set()) for role in (roles or self.roles)):
            return 404
        token = authorization.removeprefix("Bearer ") if authorization else ""
        if route.pairing_group in {"pairing", "enrollment"}:
            return route
        if not token or not self.token_validator(token):
            return 401
        return route

    @asynccontextmanager
    async def serve(self, host: str, port: int):
        if self.enforce_range and not self.port_min <= port <= self.port_max:
            raise ValueError(f"gateway port must be within {self.port_min}-{self.port_max}")
        self._bound_device_ids[port] = self.device_id
        server = await asyncio.start_server(lambda r, w: self._handle(r, w, port), host, port)
        try:
            yield server
        finally:
            server.close()
            await server.wait_closed()

    async def _handle(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter, port: int | None = None) -> None:
        peer = writer.get_extra_info("peername")
        source = str(peer[0]) if peer else ""
        try:
            if not self.source_allowed(source) or self.source_rate_limited(source):
                return await self._reply(writer, 403, b"refused")
            head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), 5)
            lines = head.decode("latin1").split("\r\n")
            method, target, _ = lines[0].split(" ", 2)
            headers = {k.strip().lower(): v.strip() for line in lines[1:] if ":" in line for k, v in [line.split(":", 1)]}
            path = urlsplit(target).path
            auth = headers.get("authorization")
            port = port or writer.get_extra_info("sockname")[1]
            bound_device = self._bound_device_ids.get(port, self.device_id)
            role_set = self._port_roles.get(port, self.roles)
            result = self.authorize(headers.get("x-device-id", bound_device), method, path, auth, role_set)
            if isinstance(result, int):
                self.record_failure(source)
                if len(self._failures[source]) >= self.failure_limit:
                    return
                return await self._reply(writer, result, b"refused")
            if headers.get("upgrade", "").lower() == "websocket":
                return await self._websocket(reader, writer, target, headers)
            length = int(headers.get("content-length", "0"))
            body = await reader.readexactly(length) if length else b""
            self.home_requests += 1
            upstream_reader, upstream_writer = await asyncio.open_connection(self.home_host, self.home_port)
            upstream_writer.write(head + body)
            await upstream_writer.drain()
            while chunk := await upstream_reader.read(65536):
                writer.write(chunk)
                await writer.drain()
            upstream_writer.close()
            await upstream_writer.wait_closed()
        except (asyncio.IncompleteReadError, asyncio.LimitOverrunError, TimeoutError, OSError, ValueError):
            pass
        finally:
            writer.close()
            try:
                await writer.wait_closed()
            except OSError:
                pass

    async def _websocket(self, reader, writer, target, headers) -> None:
        upstream_reader = upstream_writer = None
        try:
            upstream_reader, upstream_writer = await asyncio.open_connection(self.home_host, self.home_port)
            self.home_requests += 1
            upstream_writer.write(f"GET {target} HTTP/1.1\r\nHost: {self.home_host}:{self.home_port}\r\n".encode())
            for name, value in headers.items():
                if name != "host":
                    upstream_writer.write(f"{name}: {value}\r\n".encode("latin1"))
            upstream_writer.write(b"\r\n")
            await upstream_writer.drain()
            response = await asyncio.wait_for(upstream_reader.readuntil(b"\r\n\r\n"), 5)
            if b" 101 " not in response.split(b"\r\n", 1)[0]:
                writer.write(response)
                await writer.drain()
                return
            writer.write(response)
            await writer.drain()

            async def copy(source, destination):
                while chunk := await source.read(65536):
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
        reason = {401: "Unauthorized", 403: "Forbidden", 404: "Not Found", 502: "Bad Gateway"}.get(status, "Error")
        writer.write(f"HTTP/1.1 {status} {reason}\r\nContent-Length: {len(body)}\r\nConnection: close\r\n\r\n".encode() + body)
        await writer.drain()
