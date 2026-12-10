"""Serve a body's dashboard: ``python -m <the bot's package>.dashboard``.

``--fake`` replays recorded fixtures with no daemon. Without it, the bot connects to its body's daemon (the simulator or the unit) at
``--daemon-host:--daemon-port``. The bot's own body factory (``DashboardHooks.body_factory``) is the one place a body is named; the page
and the server never do.
"""

from __future__ import annotations

import argparse
import signal
import sys
import threading

from maipai_bot_host import identity, seams


def _prog() -> str:
    try:
        return f"{identity.current().package}.dashboard"
    except RuntimeError:
        return "maipai_bot_host.dashboard"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog=_prog(), description=__doc__)
    parser.add_argument("--fake", action="store_true", help="replay recorded fixtures")
    parser.add_argument("--daemon-host", default="localhost")
    parser.add_argument("--daemon-port", type=int, default=8000)
    parser.add_argument("--host", default="127.0.0.1", help="address to serve on")
    parser.add_argument("--port", type=int, default=8050)
    args = parser.parse_args(argv)

    hooks = seams.dashboard_hooks
    if hooks is None or hooks.body_factory is None:
        print(
            "This bot has not said how to build its body. It must register "
            "DashboardHooks(body_factory=...) with maipai_bot_host.seams.set_dashboard_hooks when its package is imported.",
            file=sys.stderr,
        )
        return 2
    body = hooks.body_factory(args)

    from .server import DashboardServer

    server = DashboardServer(
        body.client,
        body.profile,
        host=args.host,
        port=args.port,
        settings=body.settings,
        extras=dict(body.extras) if body.extras else None,
    )
    server.start()
    print(f"dashboard for {body.profile.id} on http://{server.host}:{server.port}/", flush=True)
    done = threading.Event()
    signal.signal(signal.SIGINT, lambda *_: done.set())
    signal.signal(signal.SIGTERM, lambda *_: done.set())
    done.wait()
    server.stop()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
