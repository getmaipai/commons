"""Command entry point for shared host modes."""

from __future__ import annotations

import argparse
import asyncio
import os
from pathlib import Path

from maipai_bot_host import spec_pin
from maipai_bot_host.gateway import Gateway


def _gateway(args: argparse.Namespace) -> int:
    spec_dir = Path(args.spec_dir) if args.spec_dir else spec_pin.spec_root()
    gateway = Gateway.from_spec(
        spec_dir / "vocab/robot-network.json",
        roles=set(args.roles.split(",")),
        device_id=args.device_id,
        device_token=args.device_token,
        home_host="127.0.0.1",
        home_port=args.home_port,
    )

    pairing_ports = {p for p in (args.pairing_ports or "").split(",") if p}

    async def serve() -> None:
        async with asyncio.TaskGroup() as group:
            for item in args.ports.split(","):
                role, raw_port = item.split(":", 1)
                if role not in gateway.roles:
                    raise ValueError(f"port role {role!r} is not in --roles")
                gateway._port_roles[int(raw_port)] = {role}
                if role == "control" and raw_port in pairing_ports:
                    gateway.open_pairing(int(raw_port))
                group.create_task(_serve_port(gateway, args.bind, int(raw_port)))

    asyncio.run(serve())
    return 0


async def _serve_port(gateway: Gateway, host: str, port: int) -> None:
    async with gateway.serve(host, port) as server:
        await server.serve_forever()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="maipai-bot-host")
    sub = parser.add_subparsers(dest="command", required=True)
    run = sub.add_parser("run")
    run.add_argument("--gateway", action="store_true")
    run.add_argument("--bind", default="0.0.0.0")
    run.add_argument("--roles", default="control")
    run.add_argument(
        "--pairing-ports",
        default=os.environ.get("MAIPAI_GATEWAY_PAIRING_PORTS", ""),
        help="comma-separated control ports of robots that have no device token yet; only these admit quick-connect pairing",
    )
    run.add_argument("--ports", default=os.environ.get("MAIPAI_GATEWAY_PORTS", "control:62900"))
    run.add_argument("--device-id", default=os.environ.get("MAIPAI_DEVICE_ID", ""))
    run.add_argument(
        "--device-token", default=os.environ.get("MAIPAI_DEVICE_TOKEN", ""), help="deprecated; Home validates the bearer token"
    )
    run.add_argument("--home-port", type=int, default=3000)
    run.add_argument("--spec-dir", default=os.environ.get("MAIPAI_SPEC_DIR"))
    args = parser.parse_args(argv)
    if args.command == "run" and args.gateway:
        if not args.device_id:
            parser.error("--gateway requires a device id")
        return _gateway(args)
    parser.error("run requires --gateway in the shared host package")
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
