"""A small set of antenna poses that say what the bot is doing, so a person can tell at a glance without sound or a screen.

The bot supplies ``move(left_deg, right_deg)``. A sign is sent once when the state changes; a state with no sign rests them.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

REST = (0.0, 0.0)
# state -> (left, right) in degrees from upright
SIGNS: dict[str, tuple[float, float]] = {
    "recording": (30.0, -30.0),  # both out: it is taking this down
    "thinking": (25.0, 25.0),  # both one way
    "muted": (-90.0, 90.0),  # folded down
    "error": (60.0, 0.0),  # one up, one bent
}


class AntennaSigns:
    def __init__(self, move: Callable[[float, float], Any]) -> None:
        self.move = move
        self.pose = REST

    def show(self, state: str | None) -> None:
        pose = SIGNS.get(state or "", REST)
        if pose != self.pose:
            self.pose = pose
            self.move(*pose)
