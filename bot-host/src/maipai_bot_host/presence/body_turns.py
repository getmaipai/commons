"""One rule that turns what the body felt (picked up, shaken, fell over) into a model turn, with a cooldown.

Without it every event is its own line and a bot that is shaken twice talks twice. Pure and clock injected: the bot supplies
``turn``, which sends one line of text to its model.
"""

from __future__ import annotations

import time
from collections.abc import Callable
from typing import Any

COOLDOWN_S = 120.0  # at most one body turn in this long, whatever was felt


class BodyFeltTurns:
    """One per body. ``felt(event)`` starts a turn unless one started within the cooldown."""

    def __init__(self, turn: Callable[[str], Any], *, cooldown_s: float = COOLDOWN_S, clock: Callable[[], float] = time.monotonic) -> None:
        self.turn = turn
        self.cooldown_s = float(cooldown_s)
        self.clock = clock
        self.last_at: float | None = None

    def felt(self, event: str) -> bool:
        now = self.clock()
        if self.last_at is not None and now - self.last_at < self.cooldown_s:
            return False
        self.last_at = now
        self.turn(f"The body felt this: {event}.")
        return True
