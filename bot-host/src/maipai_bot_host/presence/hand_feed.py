"""HUM-95: a wave greets back and an open palm holds the robot still. The feed every bot shares.

Off until Home turns on ``robot.hand_gestures``. While it is on and the body says a person is in view, one camera frame goes
to Home four times a second and Home answers with the hand points (``POST /api/devices/me/hands``); never more than one
request is out, and nothing is written or logged. The gesture rules are ``presence.hand_gestures.HandGestureDetector``.
A body supplies the frame, the call to Home and what a gesture does; a gesture never does anything but those two moves.
"""

from __future__ import annotations

import json
import logging
import ssl
import threading
import time
import urllib.error
import urllib.request
from collections.abc import Callable
from typing import Any

from maipai_bot_host.presence.hand_gestures import HandGestureDetector

logger = logging.getLogger("maipai_bot_host.presence.hand_feed")

KEY_ON = "robot.hand_gestures"
HANDS_PATH = "/api/devices/me/hands"
EVERY_S = 0.25
OFF_S = 60.0  # Home said no (403)
NOT_INSTALLED_S = 3600.0  # Home has no hand model


def post_hands(
    base: str, cookie: str, jpeg: bytes, *, context: ssl.SSLContext | None = None, timeout: float = 3.0
) -> tuple[int, dict[str, Any]]:
    """(status, body) from Home's hands route. Status 0 when Home cannot be reached."""
    base = base.rstrip("/")
    request = urllib.request.Request(
        base + HANDS_PATH,
        data=jpeg,
        method="POST",
        headers={"Content-Type": "image/jpeg", "Cookie": cookie, "Origin": base},
    )
    try:
        with urllib.request.urlopen(request, timeout=timeout, context=context) as response:  # noqa: S310
            return response.status, json.loads(response.read() or b"{}")
    except urllib.error.HTTPError as exc:
        try:
            return exc.code, json.loads(exc.read() or b"{}")
        except ValueError:
            return exc.code, {}
    except (OSError, ValueError):
        return 0, {}


class HandFeed:
    """One frame out, one answer in, the shared detector decides.

    ``grab`` returns a JPEG or nothing; ``post`` returns (status, body) as ``post_hands`` does; ``on_gesture`` gets
    ``"wave"`` or ``"open_palm"``; ``eligible`` says whether a person is in view and the body is free to watch.
    """

    def __init__(
        self,
        grab: Callable[[], bytes | None],
        post: Callable[[bytes], tuple[int, dict[str, Any]]],
        on_gesture: Callable[[str], object],
        eligible: Callable[[], bool],
        detector: HandGestureDetector | None = None,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self.grab, self.post, self.on_gesture, self.eligible, self.clock = grab, post, on_gesture, eligible, clock
        self.detector = detector if detector is not None else HandGestureDetector()
        self.blocked_until = 0.0

    def step(self, on: bool) -> None:
        """One tick: at most one frame out and its answer in."""
        self.detector.enabled = on
        now = self.clock()
        if not on or now < self.blocked_until or not self.eligible():
            self.detector.step(now, [])  # forget any half-made gesture
            return
        jpeg = self.grab()
        if not jpeg:
            return
        status, body = self.post(jpeg)
        if status == 403:
            self.blocked_until = self.clock() + OFF_S
        elif status == 503 and body.get("code") == "not_installed":
            self.blocked_until = self.clock() + NOT_INSTALLED_S
        elif status == 200:
            hands = [[(x, y) for x, y in hand["points"]] for hand in body.get("hands", [])]
            for gesture in self.detector.step(self.clock(), hands):
                self.on_gesture(gesture.value)

    def run(self, enabled: threading.Event, stopping: threading.Event) -> None:
        """Tick until ``stopping`` is set. One bad answer never ends the feature."""
        while not stopping.wait(EVERY_S):
            try:
                self.step(enabled.is_set())
            except Exception as exc:
                logger.warning("hand gestures stopped for a moment (%s)", type(exc).__name__)
                stopping.wait(OFF_S)
