import asyncio
from pathlib import Path

import pytest

from maipai_bot_host.gateway import Gateway, load_route_spec


def test_off_list_route_never_reaches_home(tmp_path):
    spec = Path(__file__).parents[2] / "spec/vocab/robot-network.json"
    routes = load_route_spec(spec)
    gateway = Gateway(routes=routes, roles={"control"}, device_id="robot-a", device_token="secret", token_validator=lambda t: t == "secret")
    assert gateway.authorize("robot-a", "GET", "/api/admin/users", "Bearer secret") == 404
    assert gateway.home_requests == 0


def test_wrong_device_token_is_refused():
    gateway = Gateway(routes=[], roles={"control"}, device_id="robot-a", device_token="secret", token_validator=lambda t: t == "secret")
    assert gateway.authorize("robot-b", "POST", "/api/turn", "Bearer secret") == 403


def test_bearer_is_syntax_checked_and_legacy_exact_match_is_optional():
    gateway = Gateway(
        routes=load_route_spec(Path(__file__).parents[2] / "spec/vocab/robot-network.json"), roles={"control"}, device_id="robot-a"
    )
    assert gateway.authorize("robot-a", "POST", "/api/turn", "Bearer issued-after-start")
    assert gateway.authorize("robot-a", "POST", "/api/turn", "Bearer bad token") == 401
    old = Gateway(routes=gateway.routes, roles={"control"}, device_id="robot-a", device_token="static")
    assert old.authorize("robot-a", "POST", "/api/turn", "Bearer static")
    assert old.authorize("robot-a", "POST", "/api/turn", "Bearer other") == 401


def test_http_forwarding_stamps_device_replaces_client_header_and_counts_home_401():
    async def run():
        seen = []

        async def home(reader, writer):
            request = await reader.readuntil(b"\r\n\r\n")
            seen.append(request)
            writer.write(b"HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n")
            await writer.drain()
            writer.close()

        home_server = await asyncio.start_server(home, "127.0.0.1", 0)
        home_port = home_server.sockets[0].getsockname()[1]
        gateway = Gateway.from_spec(
            Path(__file__).parents[2] / "spec/vocab/robot-network.json",
            roles={"control"},
            device_id="bound-robot",
            home_port=home_port,
            failure_limit=3,
            enforce_range=False,
        )
        async with gateway.serve("127.0.0.1", 0) as listener:
            port = listener.sockets[0].getsockname()[1]
            for _ in range(3):
                reader, writer = await asyncio.open_connection("127.0.0.1", port)
                writer.write(
                    b"POST /api/turn HTTP/1.1\r\nHost: test\r\nAuthorization: Bearer issued-token\r\nX-Maipai-Gateway-Device: attacker\r\nContent-Length: 0\r\n\r\n"
                )
                await writer.drain()
                await reader.read()
                writer.close()
                await writer.wait_closed()
            assert gateway.source_rate_limited("127.0.0.1")
        home_server.close()
        await home_server.wait_closed()
        assert len(seen) == 3
        for request in seen:
            assert b"Authorization: Bearer issued-token\r\n" in request
            assert b"X-Maipai-Gateway-Device: bound-robot\r\n" in request
            assert b"attacker" not in request

    asyncio.run(run())


def test_token_for_another_device_is_rejected_even_when_valid():
    gateway = Gateway(
        routes=load_route_spec(Path(__file__).parents[2] / "spec/vocab/robot-network.json"),
        roles={"control"},
        device_id="robot-a",
        device_token="token-a",
        token_validator=lambda token: token in {"token-a", "token-b"},
    )
    assert gateway.authorize("robot-b", "POST", "/api/turn", "Bearer token-b") == 403


def test_cookie_and_origin_gateway_behavior():
    async def run():
        seen = []

        async def home(reader, writer):
            seen.append(await reader.readuntil(b"\r\n\r\n"))
            writer.write(b"HTTP/1.1 200 OK\r\nContent-Length: 0\r\n\r\n")
            await writer.drain()
            writer.close()

        server = await asyncio.start_server(home, "127.0.0.1", 0)
        gateway = Gateway.from_spec(
            Path(__file__).parents[2] / "spec/vocab/robot-network.json",
            roles={"control"},
            device_id="robot-a",
            home_port=server.sockets[0].getsockname()[1],
            enforce_range=False,
        )
        async with gateway.serve("127.0.0.1", 0) as listener:
            port = listener.sockets[0].getsockname()[1]

            async def request(extra):
                reader, writer = await asyncio.open_connection("127.0.0.1", port)
                writer.write(
                    b"POST /api/turn HTTP/1.1\r\nHost: robot.local:" + str(port).encode() + b"\r\n" + extra + b"Content-Length: 0\r\n\r\n"
                )
                await writer.drain()
                response = await reader.read()
                writer.close()
                await writer.wait_closed()
                return response

            assert b"200" in await request(b"Cookie: other=x; session=abc123; theme=dark\r\n")
            assert b"Cookie: session=abc123\r\n" in seen[-1] and b"other=x" not in seen[-1] and b"theme=dark" not in seen[-1]
            before = len(seen)
            assert b"403" in await request(b"Origin: https://evil.example\r\nCookie: session=abc123\r\n")
            assert len(seen) == before
            assert b"200" in await request(b"Origin: http://robot.local:" + str(port).encode() + b"\r\nCookie: session=abc123\r\n")
            assert b"Origin:" not in seen[-1]
            assert b"Host: 127.0.0.1:" in seen[-1]
            assert b"401" in await request(b"")
            assert b"200" in await request(b"Authorization: Bearer legacy-token\r\n")
        server.close()
        await server.wait_closed()

    asyncio.run(run())


def test_public_source_is_refused():
    gateway = Gateway(routes=[], roles={"control"}, device_id="robot-a", device_token="secret")
    assert not gateway.source_allowed("8.8.8.8")


def test_rate_limit_trips():
    gateway = Gateway(routes=[], roles={"control"}, device_id="robot-a", device_token="secret", failure_limit=2, failure_window_s=60)
    assert gateway.record_failure("192.168.1.2")
    assert gateway.record_failure("192.168.1.2")
    assert not gateway.record_failure("192.168.1.2")
    assert gateway.source_rate_limited("192.168.1.2")


def test_duplex_websocket_forwards_frames_both_ways():
    async def run():
        websockets = pytest.importorskip("websockets")
        seen = []

        async def home_handler(ws):
            seen.append(await ws.recv())
            await ws.send("home:" + await ws.recv())

        async with websockets.serve(home_handler, "127.0.0.1", 0) as server:
            home_port = server.sockets[0].getsockname()[1]
            gateway = Gateway.from_spec(
                Path(__file__).parents[2] / "spec/vocab/robot-network.json",
                roles={"voice"},
                device_id="robot-a",
                device_token="secret",
                home_port=home_port,
                token_validator=lambda t: t == "secret",
                enforce_range=False,
            )
            async with gateway.serve("127.0.0.1", 0) as listener:
                port = listener.sockets[0].getsockname()[1]
                async with websockets.connect(
                    f"ws://127.0.0.1:{port}/api/voice/duplex", additional_headers={"Authorization": "Bearer secret"}
                ) as ws:
                    await ws.send("audio")
                    await ws.send("frame")
                    assert await ws.recv() == "home:frame"
            assert seen == ["audio"]

    asyncio.run(run())


def test_duplex_websocket_forwards_session_cookie():
    async def run():
        websockets = pytest.importorskip("websockets")
        seen = []

        async def home_handler(ws):
            seen.append(ws.request.headers.get("Cookie"))
            await ws.send("home:" + await ws.recv())

        async with websockets.serve(home_handler, "127.0.0.1", 0) as server:
            gateway = Gateway.from_spec(
                Path(__file__).parents[2] / "spec/vocab/robot-network.json",
                roles={"voice"},
                device_id="robot-a",
                home_port=server.sockets[0].getsockname()[1],
                enforce_range=False,
            )
            async with gateway.serve("127.0.0.1", 0) as listener:
                port = listener.sockets[0].getsockname()[1]
                async with websockets.connect(
                    f"ws://127.0.0.1:{port}/api/voice/duplex",
                    additional_headers={"Cookie": "other=x; session=robot-session; theme=dark", "Origin": f"http://127.0.0.1:{port}"},
                ) as ws:
                    await ws.send("robot")
                    assert await ws.recv() == "home:robot"
            assert seen == ["session=robot-session"]

    asyncio.run(run())


def test_upgrade_without_token_is_rejected():
    async def run():
        websockets = pytest.importorskip("websockets")
        gateway = Gateway.from_spec(
            Path(__file__).parents[2] / "spec/vocab/robot-network.json",
            roles={"voice"},
            device_id="robot-a",
            device_token="secret",
            enforce_range=False,
        )
        async with gateway.serve("127.0.0.1", 0) as listener:
            port = listener.sockets[0].getsockname()[1]
            with pytest.raises(websockets.exceptions.InvalidStatus):
                async with websockets.connect(f"ws://127.0.0.1:{port}/api/voice/duplex"):
                    pass

    asyncio.run(run())


def test_smuggling_paths_and_limits_are_refused():
    async def run():
        gateway = Gateway.from_spec(
            Path(__file__).parents[2] / "spec/vocab/robot-network.json",
            roles={"control"},
            device_id="robot-a",
            device_token="secret",
            enforce_range=False,
        )
        async with gateway.serve("127.0.0.1", 0) as server:
            port = server.sockets[0].getsockname()[1]

            async def request(raw):
                r, w = await asyncio.open_connection("127.0.0.1", port)
                w.write(raw)
                await w.drain()
                data = await asyncio.wait_for(r.read(), 1)
                w.close()
                await w.wait_closed()
                return data

            base = b"POST /api/turn HTTP/1.1\r\nHost: x\r\nAuthorization: Bearer secret\r\n"
            assert b"400" in await request(base + b"Content-Length: 0\r\nContent-Length: 0\r\n\r\n")
            assert b"400" in await request(base + b"Transfer-Encoding: chunked\r\n\r\n")
            assert b"404" in await request(b"POST /api/%74urn HTTP/1.1\r\nHost: x\r\nAuthorization: Bearer secret\r\n\r\n")
            assert b"404" in await request(b"POST /api/../turn HTTP/1.1\r\nHost: x\r\nAuthorization: Bearer secret\r\n\r\n")
            assert b"431" in await request(b"GET /api/turn HTTP/1.1\r\nX: " + b"a" * 17000 + b"\r\n\r\n")
            assert b"413" in await request(base + b"Content-Length: 1048577\r\n\r\n")
            assert b"400" in await request(
                b"GET /api/turn HTTP/1.1\r\nHost: x\r\nAuthorization: Bearer secret\r\nUpgrade: websocket\r\n\r\n"
            )

    asyncio.run(run())


def test_wrong_token_counts_and_slow_body_times_out():
    async def run():
        gateway = Gateway.from_spec(
            Path(__file__).parents[2] / "spec/vocab/robot-network.json",
            roles={"control"},
            device_id="robot-a",
            device_token="secret",
            failure_limit=2,
            enforce_range=False,
        )
        async with gateway.serve("127.0.0.1", 0) as server:
            port = server.sockets[0].getsockname()[1]
            for _ in range(2):
                r, w = await asyncio.open_connection("127.0.0.1", port)
                w.write(b"POST /api/turn HTTP/1.1\r\nHost: x\r\nAuthorization: Bearer wrong\r\n\r\n")
                await w.drain()
                assert b"401" in await r.read()
                w.close()
                await w.wait_closed()
            assert gateway.source_rate_limited("127.0.0.1")

    asyncio.run(run())


def test_per_source_connection_cap():
    async def run():
        gateway = Gateway(
            routes=[], roles={"control"}, device_id="robot-a", device_token="secret", max_source_connections=1, enforce_range=False
        )
        async with gateway.serve("127.0.0.1", 0) as server:
            port = server.sockets[0].getsockname()[1]
            r1, w1 = await asyncio.open_connection("127.0.0.1", port)
            await asyncio.sleep(0.05)
            r2, w2 = await asyncio.open_connection("127.0.0.1", port)
            assert b"503" in await r2.read()
            w1.close()
            w2.close()

    asyncio.run(run())
