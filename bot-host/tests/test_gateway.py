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


def test_token_for_another_device_is_rejected_even_when_valid():
    gateway = Gateway(
        routes=load_route_spec(Path(__file__).parents[2] / "spec/vocab/robot-network.json"),
        roles={"control"},
        device_id="robot-a",
        device_token="token-a",
        token_validator=lambda token: token in {"token-a", "token-b"},
    )
    assert gateway.authorize("robot-b", "POST", "/api/turn", "Bearer token-b") == 403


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
