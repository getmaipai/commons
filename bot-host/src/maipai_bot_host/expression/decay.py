"""A shown mood does not stick: it steps down a chain to neutral, and a touch starts the current step's time again.

The bot calls ``start`` with the mood it shows (a ``reply_tags.MOODS`` name), ``tick`` from its loop and ``touch`` on a touch.
``show`` receives each new mood name.
"""

from __future__ import annotations

import time
from collections.abc import Callable

IDLE = "neutral"
HOLD_S = 5.0
# mood -> the mood it fades into. A mood not listed fades straight to IDLE.
NEXT: dict[str, str] = {
    "angry": "doubt",
    "crying": "sad",
    "embarrassed": "happy",
    "funny": "happy",
    "kissy": "loving",
    "love": "happy",
    "loving": "happy",
    "surprised": "happy",
}


class MoodChain:
    def __init__(self, show: Callable[[str], object], *, clock: Callable[[], float] = time.monotonic) -> None:
        self._show = show
        self._clock = clock
        self.mood = IDLE
        self._since = 0.0

    def start(self, mood: str | None) -> None:
        if mood:
            self._set(mood)

    def touch(self) -> None:
        self._since = self._clock()

    def tick(self) -> None:
        """Move at most one step, so a late call never skips a face."""
        if self.mood != IDLE and self._clock() - self._since >= HOLD_S:
            self._set(NEXT.get(self.mood, IDLE))

    def _set(self, mood: str) -> None:
        self.mood, self._since = mood, self._clock()
        self._show(mood)
