"""A face that keeps getting wider is a person coming closer.

A face twice as close is twice as wide, so growth in width is the cheapest distance signal a camera already gives. The
detector keeps the readings of the last ``APPROACH_WINDOW_S`` and reports an approach once the newest width is
``APPROACH_GROWTH`` above the narrowest reading still inside that window. Growth spread over longer than the window is
not an approach: it is someone standing further away, drifting. Pure and clock injected, like the rest of presence.

Thresholds are UNMEASURED design defaults until a robot run counts them against real walks.
"""

from __future__ import annotations

import math
from collections import deque

APPROACH_GROWTH = 0.35  # this much wider than the narrowest recent reading is walking up
APPROACH_WINDOW_S = 3.0  # the growth has to happen inside this long


class ApproachDetector:
    """Feed it each detected face width with a monotonic time in seconds."""

    def __init__(self, *, growth: float = APPROACH_GROWTH, window_s: float = APPROACH_WINDOW_S) -> None:
        if not 0.0 < growth:
            raise ValueError("growth must be positive")
        if not 0.0 < window_s:
            raise ValueError("window_s must be positive")
        self.growth = float(growth)
        self.window_s = float(window_s)
        self._samples: deque[tuple[float, float]] = deque()  # (when, width), oldest first
        self._fired_at: float | None = None

    @property
    def approaching(self) -> bool:
        """True when the newest usable reading was the one that made it an approach."""
        return self._fired_at is not None

    def reset(self) -> None:
        """Forget the readings, for a new person or a lost track."""
        self._samples.clear()
        self._fired_at = None

    def _prune(self, now: float) -> None:
        while self._samples and now - self._samples[0][0] > self.window_s:
            self._samples.popleft()

    def update(self, now: float, width: float | None) -> bool:
        """One reading in; True on the read that first makes this an approach.

        A missing or empty reading says nothing and changes nothing. After an event the narrowest reading is forgotten,
        so the next approach needs its own growth.
        """
        if width is None:
            return False
        w = float(width)
        if math.isnan(w) or w <= 0.0:
            return False
        self._fired_at = None
        self._samples.append((now, w))
        self._prune(now)
        narrowest = min(sample[1] for sample in self._samples)
        if w < narrowest * (1.0 + self.growth):
            return False
        self._fired_at = now
        self._samples.clear()
        self._samples.append((now, w))
        return True
