"""A push on an antenna, also while the antennas are moving, and what kind of push it was.

A moving antenna trails its command, so it is compared with the whole range commanded over the last ``LAG_WINDOW_S``: only a
reading outside that range by more than ``MARGIN_RAD`` is a hand. A gesture is ``push``, ``double`` (two on one side),
``hold`` or ``both``. Every number is an UNMEASURED design default.
"""

from __future__ import annotations

from collections import deque
from dataclasses import dataclass

from maipai_bot_host.hal.seam import AntennaPositions

LAG_WINDOW_S = 0.3
MARGIN_RAD = 0.3
MIN_SAMPLES = 3
BOTH_S = 0.2
HOLD_S = 1.0
DOUBLE_GAP_S = 0.6
SIDES = ("left", "right")


@dataclass(frozen=True)
class AntennaGesture:
    kind: str  # push, double, hold or both
    side: str  # left, right or both
    at_s: float


class AntennaGestures:
    """Feed it commanded and observed positions; a ``push`` or ``hold`` is reported once, when it is certain."""

    def __init__(self) -> None:
        self._commands: deque[tuple[float, float, float]] = deque()
        self._over = [0, 0]
        self._down: dict[int, float] = {}  # side -> when its push began
        self._used: set[int] = set()  # pushes already reported
        self._pending: tuple[int, float] | None = None  # a released push waiting to see if a second follows

    def update(self, commanded: AntennaPositions, present: AntennaPositions, *, now_s: float) -> AntennaGesture | None:
        self._commands.append((now_s, commanded.left, commanded.right))
        while self._commands[0][0] < now_s - LAG_WINDOW_S:
            self._commands.popleft()
        out: AntennaGesture | None = None
        for side, value in enumerate((present.left, present.right)):
            recent = [c[side + 1] for c in self._commands]
            outside = max(min(recent) - value, value - max(recent))
            if outside > MARGIN_RAD:
                self._over[side] += 1
                if self._over[side] >= MIN_SAMPLES:
                    self._down.setdefault(side, now_s)
                continue
            self._over[side] = 0
            if side in self._down:
                del self._down[side]
                if side in self._used:
                    self._used.discard(side)
                elif self._pending is not None and self._pending[0] == side:
                    self._pending = None
                    out = AntennaGesture("double", SIDES[side], now_s)
                else:
                    self._pending = (side, now_s)
        if len(self._down) == 2 and not self._used and abs(self._down[0] - self._down[1]) <= BOTH_S:
            self._used = {0, 1}
            self._pending = None
            return AntennaGesture("both", "both", now_s)
        for side, since in self._down.items():
            if side not in self._used and now_s - since >= HOLD_S:
                self._used.add(side)
                self._pending = None
                return AntennaGesture("hold", SIDES[side], now_s)
        if out is None and self._pending is not None and self._pending[0] not in self._down and now_s - self._pending[1] > DOUBLE_GAP_S:
            side, self._pending = self._pending[0], None
            out = AntennaGesture("push", SIDES[side], now_s)
        return out
