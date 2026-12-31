"""Blinks and glances while awake and idle, on a clock the caller drives.

Pure like ``idle_gaze``: it holds no robot and no real clock. The caller
notifies speech and asks for what is due each tick. Blinks happen while
idle and are withheld during speech, so a blink lands at the end of an
utterance. Glances are rare while nothing is said and get more likely
the longer the bot has been talking, so the person who is being talked to
is noticed more the longer the talk runs.
"""

from __future__ import annotations

import random

BLINK_GAP_S = (1.0, 12.0)  # quiet time between two blinks
GLANCE_GAP_S = (20.0, 90.0)  # quiet time between two glances
GLANCE_BASE_CHANCE = 0.1  # glance chance at the start of an utterance
GLANCE_RAMP_S = 30.0  # speech time over which the chance grows to its top
GLANCE_TOP_CHANCE = 0.6
GLANCE_HOLD_S = (1.5, 3.5)  # how long a glance holds on its target


class IdleTiming:
    """One bot's blink and glance plan. All times are seconds on the caller's clock."""

    def __init__(self, rng: random.Random | None = None, now: float = 0.0) -> None:
        self._rng = rng or random.Random()
        self._next_blink = now + self._rng.uniform(*BLINK_GAP_S)
        self._next_glance = now + self._rng.uniform(*GLANCE_GAP_S)
        self._blink_queued = False
        self._glance_due_at: float | None = None
        self._speaking_since: float | None = None

    def tick(self, now: float) -> None:
        """One quiet tick: draw the next gaps and let a glance come due."""
        if now >= self._next_blink:
            if self._speaking_since is None:
                self._blink_queued = True
            self._next_blink = now + self._rng.uniform(*BLINK_GAP_S)
        if now >= self._next_glance:
            if self._rng.random() < self._glance_chance(now):
                self._glance_due_at = now
            self._next_glance = now + self._rng.uniform(*GLANCE_GAP_S)

    def note_speech(self, now: float, speaking: bool) -> None:
        """The speech flag changed: start of an utterance, or its end."""
        if speaking:
            if self._speaking_since is None:
                self._speaking_since = now
        elif self._speaking_since is not None:
            self._speaking_since = None
            self._next_blink = now + self._rng.uniform(*BLINK_GAP_S)
            self._blink_queued = True

    def _glance_chance(self, now: float) -> float:
        if self._speaking_since is None:
            return GLANCE_BASE_CHANCE
        progress = (now - self._speaking_since) / GLANCE_RAMP_S
        progress = min(1.0, max(0.0, progress))
        span = GLANCE_TOP_CHANCE - GLANCE_BASE_CHANCE
        return GLANCE_BASE_CHANCE + span * progress

    def due(self, now: float) -> tuple[str, float] | None:
        """``("blink", now)``, ``("glance", hold_seconds)`` or None. Blinks win when both are due."""
        if self._blink_queued:
            self._blink_queued = False
            return "blink", now
        if self._glance_due_at is not None:
            self._glance_due_at = None
            return "glance", self._rng.uniform(*GLANCE_HOLD_S)
        return None
