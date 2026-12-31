"""A pat on the head, read from how far the head is from where it was told to be.

A servo gives a little under a hand. The head also trails every commanded move, so the command is first put through a lag model
(a first order follow with ``LAG_S``) and only what is left over counts as a push. While the command itself is moving fast,
and for ``SETTLE_S`` afterwards, nothing counts. One push and release is a stroke; a single stroke is a bump, so the pat ladder
hears of strokes from the second one inside ``PAIR_S``. Angles are radians. Every number is an UNMEASURED design default.
"""

from __future__ import annotations

import math
import time
from collections.abc import Callable

from maipai_bot_host.hal.seam import HeadPose
from maipai_bot_host.presence.petting import PettingLadder

LAG_S = 0.15
STILL_RAD_S = 0.3  # a command moving faster than this is the body's own move
SETTLE_S = 0.5
PRESS_RAD = 0.05
RELEASE_RAD = 0.02
MAX_PUSH_S = 1.5  # a push held longer than this is a lean or a sag, not a stroke
PAIR_S = 2.0


class HeadPatDetector:
    """Feed it each commanded and observed head pose; ``update`` answers with the ladder's verdict when a stroke counts."""

    def __init__(self, ladder: PettingLadder | None = None, *, clock: Callable[[], float] = time.monotonic) -> None:
        self.ladder = ladder or PettingLadder(clock=clock)
        self._at: float | None = None
        self._model = (0.0, 0.0)
        self._last_command = (0.0, 0.0)
        self._quiet_until = float("-inf")
        self._pushed_at: float | None = None
        self._previous_stroke = float("-inf")

    def update(self, commanded: HeadPose, present: HeadPose, *, now_s: float, held: bool = False) -> str | None:
        command = (commanded.pitch, commanded.roll)
        if self._at is None:
            self._at, self._model, self._last_command = now_s, command, command
            return None
        dt = max(now_s - self._at, 1e-3)
        speed = max(abs(a - b) for a, b in zip(command, self._last_command)) / dt
        follow = 1.0 - math.exp(-dt / LAG_S)
        self._model = tuple(m + follow * (c - m) for m, c in zip(self._model, command))
        self._at, self._last_command = now_s, command
        if held or speed > STILL_RAD_S:
            self._quiet_until = now_s + SETTLE_S
        if now_s < self._quiet_until:
            self._pushed_at = None
            return None
        error = max(abs(present.pitch - self._model[0]), abs(present.roll - self._model[1]))
        if self._pushed_at is None:
            if error >= PRESS_RAD:
                self._pushed_at = now_s
            return None
        if error > RELEASE_RAD:
            return None
        lasted, self._pushed_at = now_s - self._pushed_at, None
        if lasted > MAX_PUSH_S:
            return None
        paired, self._previous_stroke = now_s - self._previous_stroke <= PAIR_S, now_s
        return self.ladder.stroke() if paired else None
