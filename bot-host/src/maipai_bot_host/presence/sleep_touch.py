"""A touch on a sleeping body, read from the bot's own polling of its antenna (or any pair of) positions (capability ``sleep_touch``).

Only a sleeping body counts, and nothing counts for ``QUIET_S`` after the bot moved the body itself (a wake or sleep move swings the
antennas). A press needs two readings in a row, so one noisy sample is not a touch; after a press it waits until the antenna is back
near rest. Slow drift moves the resting reference instead of counting. Positions are radians in any fixed order.
"""

from __future__ import annotations

import time
from collections.abc import Callable, Sequence


class SleepTouch:
    PRESS_RAD = 0.25
    RELEASE_RAD = 0.10
    DRIFT_RAD = 0.10  # slower changes than this move the resting reference instead of counting as a press
    QUIET_S = 20.0

    def __init__(self, clock: Callable[[], float] = time.monotonic):
        self.clock = clock
        self.ref: tuple[float, ...] | None = None
        self.armed = True
        self.pending = 0
        self.quiet_until = 0.0

    def quiet(self, seconds: float | None = None) -> None:
        """The bot just moved the body: ignore the antennas for a while and forget the resting reference."""
        self.quiet_until = self.clock() + (self.QUIET_S if seconds is None else seconds)
        self.ref, self.pending = None, 0

    def update(self, present: Sequence[float] | None, asleep: bool) -> bool:
        """One reading of the positions (radians); True once when a touch starts."""
        if not asleep or not present or self.clock() < self.quiet_until:
            self.ref, self.pending = None, 0
            return False
        present = tuple(present)
        if self.ref is None:
            self.ref, self.armed, self.pending = present, True, 0
            return False
        delta = max(abs(p - r) for p, r in zip(present, self.ref, strict=False))
        if not self.armed:
            if delta <= self.RELEASE_RAD:
                self.armed = True
            return False
        if delta >= self.PRESS_RAD:
            self.pending += 1
            if self.pending >= 2:
                self.armed, self.pending = False, 0
                return True
            return False
        self.pending = 0
        if delta <= self.DRIFT_RAD:
            self.ref = tuple(r + 0.1 * (p - r) for p, r in zip(present, self.ref, strict=False))
        return False
