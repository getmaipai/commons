"""ROBOT-NET-08: one named test per gateway row of the robot threat model.

Rows already covered by name in test_gateway.py (kept there, listed so the map is whole):
public source refused: test_public_source_is_refused; rate limit: test_rate_limit_trips,
test_wrong_token_counts_and_slow_body_times_out; Origin guard and Origin never forwarded:
test_cookie_and_origin_gateway_behavior; client-supplied device stamp replaced:
test_http_forwarding_stamps_device_replaces_client_header_and_counts_home_401.
"""

import asyncio
import json
import logging
from pathlib import Path

import pytest

from maipai_bot_host.gateway import Gateway

SPEC = Path(__file__).parents[2] / "spec/vocab/robot-network.json"
ROUTES = json.loads(SPEC.read_text())["routes"]


async def _exchange(roles, raw, *, bound="robot-a", home_seen=None):
    """Send raw bytes through a gateway on loopback to a fake Home; return the reply."""

    async def home(reader, writer):
        data = await reader.readuntil(b"\r\n\r\n")
        if home_seen is not None:
            home_seen.append(data)
        writer.write(b"HTTP/1.1 200 OK\r\nContent-Length: 0\r\n\r\n")
        await writer.drain()
        writer.close()

    server = await asyncio.start_server(home, "127.0.0.1", 0)
    gateway = Gateway.from_spec(SPEC, roles=roles, device_id=bound, home_port=server.sockets[0].getsockname()[1], enforce_range=False)
    async with gateway.serve("127.0.0.1", 0) as listener:
        port = listener.sockets[0].getsockname()[1]
        reader, writer = await asyncio.open_connection("127.0.0.1", port)
        writer.write(raw.replace(b"{port}", str(port).encode()))
        await writer.drain()
        reply = await reader.read()
        writer.close()
    server.close()
    await server.wait_closed()
    return reply, gateway


def _run(roles, raw, **kw):
    return asyncio.run(_exchange(roles, raw, **kw))


def _sample(grant, method=None):
    return next(r for r in ROUTES if r["grant"] == grant and (method is None or r["method"] == method))


@pytest.mark.parametrize(
    "role,other_grant", [("voice", "control"), ("voice", "camera"), ("avatar", "mic"), ("vision", "mic"), ("vision", "control")]
)
def test_a_role_port_refuses_routes_of_another_role(role, other_grant):
    route = _sample(other_grant)
    path = route["path"].replace(":turnId", "t1").replace("/?", "")
    seen = []
    raw = (
        f"{route['method']} {path} HTTP/1.1\r\nHost: 127.0.0.1:{{port}}\r\nAuthorization: Bearer tok\r\nContent-Length: 0\r\n\r\n".encode()
    )
    reply, gateway = _run({role}, raw, home_seen=seen)
    assert b" 404" in reply.split(b"\r\n")[0]
    assert seen == [] and gateway.home_requests == 0


def test_token_in_the_query_string_is_not_a_credential():
    seen = []
    route = _sample("control", "POST")
    path = route["path"].replace("/?", "").replace(":turnId", "t1")
    raw = f"POST {path}?token=abc&session=abc HTTP/1.1\r\nHost: 127.0.0.1:{{port}}\r\nContent-Length: 0\r\n\r\n".encode()
    reply, gateway = _run({"control"}, raw, home_seen=seen)
    assert b" 401" in reply.split(b"\r\n")[0]
    assert seen == [] and gateway.home_requests == 0


def test_unauthenticated_request_forwards_nothing():
    seen = []
    route = _sample("control", "POST")
    path = route["path"].replace("/?", "").replace(":turnId", "t1")
    raw = f"POST {path} HTTP/1.1\r\nHost: 127.0.0.1:{{port}}\r\nContent-Length: 0\r\n\r\n".encode()
    reply, _ = _run({"control"}, raw, home_seen=seen)
    assert b" 401" in reply.split(b"\r\n")[0] and seen == []


@pytest.mark.parametrize("method", ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"])
@pytest.mark.parametrize("role", ["control", "voice", "avatar", "vision"])
@pytest.mark.parametrize("path", ["/api/admin/users", "/api/settings", "/api/robots/other/token", "/"])
def test_off_list_route_is_refused_on_every_role_and_method(role, method, path):
    seen = []
    raw = f"{method} {path} HTTP/1.1\r\nHost: 127.0.0.1:{{port}}\r\nAuthorization: Bearer tok\r\nContent-Length: 0\r\n\r\n".encode()
    reply, gateway = _run({role}, raw, home_seen=seen)
    assert b" 404" in reply.split(b"\r\n")[0]
    assert seen == [] and gateway.home_requests == 0


def test_secrets_never_appear_in_log_lines(caplog):
    route = _sample("control", "POST")
    path = route["path"].replace("/?", "").replace(":turnId", "t1")
    raw = (
        f"POST {path} HTTP/1.1\r\nHost: 127.0.0.1:{{port}}\r\nAuthorization: Bearer SECRET-TOKEN-1\r\n"
        "Cookie: session=SECRET-COOKIE-2\r\nContent-Length: 0\r\n\r\n"
    ).encode()
    with caplog.at_level(logging.DEBUG):
        _run({"control"}, raw)
        _run({"control"}, raw.replace(b"Bearer SECRET-TOKEN-1", b"Bearer"))
    text = "\n".join(r.getMessage() for r in caplog.records)
    assert "SECRET-TOKEN-1" not in text and "SECRET-COOKIE-2" not in text


@pytest.mark.parametrize(
    "extra",
    [
        "Content-Length: 0\r\nContent-Length: 0\r\n",
        "Content-Length: 0\r\nTransfer-Encoding: chunked\r\n",
        "Transfer-Encoding: chunked\r\n",
    ],
)
def test_smuggling_header_forms_are_refused(extra):
    seen = []
    route = _sample("control", "POST")
    path = route["path"].replace("/?", "").replace(":turnId", "t1")
    raw = f"POST {path} HTTP/1.1\r\nHost: 127.0.0.1:{{port}}\r\nAuthorization: Bearer tok\r\n{extra}\r\n".encode()
    reply, _ = _run({"control"}, raw, home_seen=seen)
    assert b" 400" in reply.split(b"\r\n")[0] and seen == []


def test_absolute_form_target_is_refused():
    seen = []
    raw = b"POST http://evil.example/api/turn HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nAuthorization: Bearer tok\r\nContent-Length: 0\r\n\r\n"
    reply, _ = _run({"control"}, raw, home_seen=seen)
    assert b" 404" in reply.split(b"\r\n")[0] and seen == []


def test_another_robots_device_id_cannot_be_used_on_this_port():
    gateway = Gateway.from_spec(SPEC, roles={"control"}, device_id="robot-a", enforce_range=False)
    route = _sample("control", "POST")
    path = route["path"].replace("/?", "").replace(":turnId", "t1")
    assert gateway.authorize("robot-b", "POST", path, "Bearer tok") == 403
