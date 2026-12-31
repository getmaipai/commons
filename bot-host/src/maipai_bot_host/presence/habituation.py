"""A sound that keeps coming from one side stops being news.

``SoundHabituation.note`` is told the bearing of each non-speech sound and answers whether it is still worth a glance.
Readings that follow each other within ``SAME_SOUND_S`` are one sound (a held direction reading is not many sounds).
"""

from __future__ import annotations

import math

WINDOW_S = 180.0
NEWS_COUNT = 3  # the fourth sound from one side inside the window is ignored
SAME_SIDE_RAD = math.radians(20)
SAME_SOUND_S = 2.0


class SoundHabituation:
    def __init__(self) -> None:
        self._heard: list[tuple[float, float]] = []  # (start, bearing) of each sound
        self._last: tuple[float, float] | None = None  # (time, bearing) of the latest reading

    def note(self, now: float, bearing: float) -> bool:
        """Record a reading; False when this side has been heard too often lately."""
        self._heard = [(t, b) for t, b in self._heard if now - t < WINDOW_S]
        same = self._last is not None and now - self._last[0] <= SAME_SOUND_S and _near(bearing, self._last[1])
        self._last = (now, bearing)
        if not same:
            self._heard.append((now, bearing))
        return sum(_near(bearing, b) for _, b in self._heard) <= NEWS_COUNT


def _near(a: float, b: float) -> bool:
    return abs(math.remainder(a - b, math.tau)) <= SAME_SIDE_RAD
