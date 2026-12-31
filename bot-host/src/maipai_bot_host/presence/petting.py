"""The petting ladder: strokes are welcome, then nearly too many, then enough, until the bot has been left alone for a while.

The body detects a stroke (for example ``presence/touch``) and calls ``stroke``; the answer says how to react. Nothing here speaks.
"""

from __future__ import annotations

import time
from collections.abc import Callable

CONTENT, WARNING, ENOUGH = "content", "warning", "enough"
WARN_AT = 5  # strokes in one bout
ENOUGH_AT = 8
BOUT_GAP_S = 30.0  # a pause this long starts a new bout
COOLDOWN_S = 120.0


class PettingLadder:
    def __init__(self, *, clock: Callable[[], float] = time.monotonic) -> None:
        self._clock = clock
        self._count = 0
        self._last = float("-inf")
        self._enough_until = float("-inf")

    def stroke(self) -> str:
        now = self._clock()
        if now < self._enough_until:
            return ENOUGH  # strokes during the cooldown do not extend it
        if now - self._last >= BOUT_GAP_S or self._enough_until > self._last:
            self._count = 0
        self._last = now
        self._count += 1
        if self._count >= ENOUGH_AT:
            self._enough_until = now + COOLDOWN_S
            return ENOUGH
        return WARNING if self._count >= WARN_AT else CONTENT
