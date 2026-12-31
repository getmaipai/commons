"""The smile gate: answer a smile that is held, at most once a minute, and only when Home allows reading faces.

Bot-neutral and clock injected: it decides only. A body supplies ``classify(crop) -> bool`` (its expression model) and
``cue()`` (its happy look). No expression model is pinned yet, so a body with none never builds the reflex and the
feature stays hidden. Off until Home turns on ``robot.perception.attributes`` with the camera setting continual.
Moved in from the first bot that ran it.
"""

from __future__ import annotations

import random
import time
from collections.abc import Callable, Mapping
from typing import Any

KEYS = ("robot.perception.attributes", "robot.vision")
EVERY_S = 0.5  # the classifier runs at most twice a second
COOLDOWN_S = 60.0  # one answered smile a minute
SIZE_DEG = (4.0, 10.0)  # the happy look's head roll, drawn from this band


def sized_cue(cue: Callable[[float], object], rng: random.Random | None = None) -> Callable[[], object]:
    """A ``cue()`` for ``SmileReflex`` that hands ``cue`` a fresh size in degrees each time, so two smiles are answered differently."""
    draw = rng or random.Random()
    return lambda: cue(draw.uniform(*SIZE_DEG))


class SmileSettings:
    """Home sends one changed setting at a time, so both are remembered here."""

    def __init__(self) -> None:
        self._known: dict[str, Any] = {}

    def apply(self, values: Any) -> bool | None:
        """Whether the reflex is wanted now, or None when this change is about neither setting."""
        if not isinstance(values, Mapping) or not any(key in values for key in KEYS):
            return None
        self._known.update({key: values[key] for key in KEYS if key in values})
        # Home sends only settings somebody stored, so an unsaid camera setting is its default, continual.
        return self._known.get(KEYS[0]) is True and self._known.get(KEYS[1], "continual") == "continual"


class SmileReflex:
    """Run a supplied expression classifier at most twice per second; cue on the second smiling read in a row."""

    def __init__(self, classify: Callable[[Any], bool], cue: Callable[[], object], clock: Callable[[], float] = time.monotonic) -> None:
        self.classify, self.cue, self.clock = classify, cue, clock
        self.last_check = float("-inf")
        self.last_smile = float("-inf")
        self.previous_smiling = False
        self.count = 0

    def observe(self, crop: Any, *, enabled: bool, held: bool = False, lying: bool = False, asleep: bool = False) -> bool:
        now = self.clock()
        if not enabled or held or lying or asleep or crop is None:
            self.previous_smiling = False
            return False
        if now - self.last_check < EVERY_S:
            return False
        self.last_check = now
        smiling = bool(self.classify(crop))
        returned = smiling and self.previous_smiling and now - self.last_smile >= COOLDOWN_S
        self.previous_smiling = smiling
        if returned:
            self.last_smile = now
            self.count += 1
            self.cue()
        return returned
