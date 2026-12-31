"""Presence gating over distance with a dead band between two thresholds.

A person counts as present once they come within ``NEAR_M``, and counts as gone
only after they move past ``FAR_M``. The gap between the two
distances is the dead band: a reading wobbling around either edge never flips
the state twice in a row, so downstream listeners see exactly one enter and one
leave per visit. Pure and clock-free: time is passed in, nothing is stored but
the boolean. Design defaults, UNMEASURED until a robot run.
"""

from __future__ import annotations

import math
from typing import Literal

NEAR_M = 1.5  # closer than this counts as present (design default)
FAR_M = 3.0  # farther than this counts as gone (design default)

Edge = Literal["enter", "leave"]


class EnterLeave:
    """Two-distance gate over distance readings in meters."""

    def __init__(self, *, near_m: float = NEAR_M, far_m: float = FAR_M) -> None:
        if not 0.0 < near_m < far_m:
            raise ValueError("near_m must be positive and smaller than far_m")
        self.near_m = near_m
        self.far_m = far_m
        self._present = False

    @property
    def present(self) -> bool:
        return self._present

    def update(self, now: float, distance_m: float) -> list[Edge]:
        """One reading; the edges it crosses since the last call, in order."""
        d = float(distance_m)
        if math.isnan(d) or d <= 0.0:
            return []
        events: list[Edge] = []
        if not self._present and d <= self.near_m:
            self._present = True
            events.append("enter")
        elif self._present and d > self.far_m:
            self._present = False
            events.append("leave")
        return events
