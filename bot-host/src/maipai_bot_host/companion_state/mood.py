"""A stored mood that fades: a pleasure, arousal, dominance vector, each in -1..1, halved every ``HALF_LIFE_S``.

The file holds the vector and when it was written; the fade is worked out on every read, so nothing has to run while the bot is off.
"""

from __future__ import annotations

import os
import threading
import time
from collections.abc import Callable

from maipai_bot_host.companion_state import store

HALF_LIFE_S = 3 * 3600.0
PET_PLEASURE = 0.2
PET_AROUSAL = -0.05  # petting calms


def _clamp(value: float) -> float:
    return max(-1.0, min(1.0, value))


class MoodState:
    def __init__(self, path: str | os.PathLike[str], *, clock: Callable[[], float] = time.time) -> None:
        self.path = path
        self._clock = clock  # wall clock: the file outlives the process
        self._lock = threading.Lock()

    def read(self) -> tuple[float, float, float]:
        data = store.load(self.path)
        at = store.number(data.get("at"), self._clock())
        fade = 0.5 ** (max(0.0, self._clock() - at) / HALF_LIFE_S)
        return tuple(_clamp(store.number(data.get(key))) * fade for key in ("pleasure", "arousal", "dominance"))

    def nudge(self, pleasure: float = 0.0, arousal: float = 0.0, dominance: float = 0.0) -> tuple[float, float, float]:
        """Add to what is left of the mood and store it."""
        with self._lock:
            now = tuple(_clamp(v + d) for v, d in zip(self.read(), (pleasure, arousal, dominance), strict=True))
            store.save(self.path, {"pleasure": now[0], "arousal": now[1], "dominance": now[2], "at": self._clock()})
        return now

    def petted(self) -> tuple[float, float, float]:
        """A stroke or pat lifts the mood; it fades like any other mood."""
        return self.nudge(pleasure=PET_PLEASURE, arousal=PET_AROUSAL)
