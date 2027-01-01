"""The state report with a bot's own sign-in (link.state.StateReporter plus signed_request), and the deploy stamp it reports."""

from __future__ import annotations

import ssl
import threading
from collections.abc import Callable
from typing import Any

from maipai_bot_host.link.signed_request import signed_request
from maipai_bot_host.link.state import StateReporter


def stamp_version(path: str) -> str | None:
    """The commit from a deploy stamp ("commit=abc1234 dirty=1"): "abc1234" or "abc1234-dirty". None when there is no commit."""
    try:
        with open(path) as handle:
            fields = dict(part.split("=", 1) for part in handle.read().split() if "=" in part)
    except OSError:
        return None
    commit = fields.get("commit", "")
    if not commit or commit == "unknown":
        return None
    return commit + ("-dirty" if fields.get("dirty") == "1" else "")


class SignedReporter:
    """Sends the state frame every ``every`` seconds on its own thread. ``session`` is the one ``signed_request`` takes, with
    ``ports.base_for``; ``context`` returns the TLS context for Home."""

    def __init__(
        self,
        session: Any,
        snapshot: Callable[[], dict],
        *,
        every: float,
        log: Callable[[str], object] = print,
        context: Callable[[], ssl.SSLContext | None] = lambda: None,
    ) -> None:
        self.session = session
        self.context = context
        self.stopped = threading.Event()
        self._reporter = StateReporter(
            lambda: ("", ""),
            self.stopped,
            snapshot,
            threading.Event(),
            interval_s=every,
            put=self._put,
            on_auth_failure=self._sign_in_again,
            log=log,
        )

    def start(self) -> None:
        threading.Thread(target=self._reporter.run, daemon=True, name="home-report").start()

    def stop(self) -> None:
        self.stopped.set()

    def _sign_in_again(self) -> None:
        self.session.cookie = None

    def _put(self, body: bytes) -> None:
        signed_request(
            self.session,
            self.session.ports.base_for("control"),
            "/api/devices/me/state",
            data=body,
            method="PUT",
            content_type="application/json",
            timeout=8,
            context=self.context(),
        )
