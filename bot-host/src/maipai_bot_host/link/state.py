"""Push the body's current robot.state frame to the paired hub."""

from __future__ import annotations

import json
import logging
import threading
import time
import urllib.error
from collections.abc import Callable, Mapping
from typing import Any

import requests

logger = logging.getLogger("maipai_bot_host.link.state")


def send_frame(frame: Mapping[str, Any], put: Callable[[bytes], object]) -> None:
    """PUT one frame through ``put``. A hub older than the health record refuses it (400), so it goes again without the new keys."""
    try:
        put(json.dumps(frame).encode())
    except urllib.error.HTTPError as exc:
        if exc.code != 400 or not ("power" in frame or "health" in frame):
            raise
        put(json.dumps({k: v for k, v in frame.items() if k not in ("power", "health", "on_battery")}).encode())


class StateReporter:
    """Send state on changes and periodically refresh the hub's snapshot."""

    def __init__(
        self,
        hub_credentials: Callable[[], tuple[str, str]],
        stop_event: threading.Event,
        snapshot: Callable[[], dict[str, Any]],
        on_change: threading.Event,
        *,
        interval_s: float = 15.0,
        timeout: float = 5.0,
        session: requests.Session | None = None,
        put: Callable[[bytes], object] | None = None,
        on_auth_failure: Callable[[], object] | None = None,
        log: Callable[[str], object] | None = None,
    ) -> None:
        # ``put(bytes)``, when given, makes the request itself (a bot with no HTTP package signs in and sends it); the credentials are
        # then not used. ``on_auth_failure`` runs when Home answers 401 or 403 so the bot can sign in again; ``log`` takes the one plain
        # line a failure is said in (the same failure is said once until it clears).
        self._put = put
        self._on_auth_failure = on_auth_failure
        self._log = log or logger.warning
        self._said = ""
        self._hub_credentials = hub_credentials
        self._stop_event = stop_event
        self._snapshot = snapshot
        self._on_change = on_change
        self._interval_s = interval_s
        self._timeout = timeout
        self._session = session or requests.Session()

    def run(self) -> None:
        while not self._stop_event.is_set():
            self._on_change.clear()
            try:
                if self._put is not None:
                    send_frame(self._snapshot(), self._put)
                else:
                    cookie, base_url = self._hub_credentials()
                    frame = self._snapshot()
                    response = self._session.put(
                        f"{base_url}/api/devices/me/state",
                        json=frame,
                        headers={"Cookie": f"session={cookie}"},
                        timeout=self._timeout,
                    )
                    if not 200 <= response.status_code < 300:
                        logger.warning("robot state report returned HTTP %s", response.status_code)
                self._said = ""
            except Exception as exc:  # noqa: BLE001  (any failure is said the same way, in one plain line)
                if isinstance(exc, urllib.error.HTTPError) and exc.code in (401, 403) and self._on_auth_failure is not None:
                    self._on_auth_failure()
                if str(exc) != self._said:
                    self._said = str(exc)
                    self._log(f"could not tell MaiPai Home how the robot is ({exc}); check that Home is on. It is tried again.")
            if self._stop_event.is_set():
                return
            deadline = time.monotonic() + self._interval_s
            while not self._stop_event.is_set():
                remaining = deadline - time.monotonic()
                if remaining <= 0 or self._on_change.wait(min(remaining, 0.25)):
                    break
