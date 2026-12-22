"""Home's silent body cues: the words, the message, and how often a body may play one.

During a turn Home may raise one cue: ``notice`` (a quick glance at the speaker and back), ``offer`` (lean in and hold,
when there is something to offer) or ``relax`` (end a held offer). It sends ``{"type": "cue", "cue": name}`` on the turn
stream and on the two-way voice socket, with ``bearing_rad`` when it knows where the speaker is. Each body makes the move
its own way; this module is what every body shares: the three words, reading the message, and the gap between cues.
The numbers are starting values from the first bot that played them, unmeasured.
"""

from __future__ import annotations

import math
from collections.abc import Mapping
from dataclasses import dataclass
from typing import Any

CUES = ("notice", "offer", "relax")
CUE_GAP_S = 3.0  # at least this long between the starts of two cues, whatever the hub asks
NOTICE_HOLD_S = 1.0  # how long the glance stays on the speaker
OFFER_HOLD_S = 2.0  # how long the offered pose is held


@dataclass(frozen=True)
class HomeCue:
    name: str
    bearing_rad: float | None = None  # where the speaker is, positive to the bot's left; None when Home did not say


def parse(message: Any) -> HomeCue | None:
    """The cue in one message from Home, or None when the message is not a cue a body plays."""
    if not isinstance(message, Mapping) or message.get("type") != "cue" or message.get("cue") not in CUES:
        return None
    bearing = message.get("bearing_rad")
    if isinstance(bearing, bool) or not isinstance(bearing, int | float) or not math.isfinite(bearing):
        bearing = None
    return HomeCue(str(message["cue"]), None if bearing is None or message["cue"] == "relax" else float(bearing))


class CueGate:
    """Whether a cue may start now: never two inside ``CUE_GAP_S``, and ``relax`` only ends a held offer."""

    def __init__(self) -> None:
        self.last_start: float | None = None
        self.offered = False

    def allow(self, name: str, now: float, *, busy: bool = False) -> str | None:
        """None when the cue may start (and it is counted), else a short reason why not."""
        if name not in CUES:
            return "unknown cue"
        if name == "relax":
            if not self.offered:
                return "nothing to relax"
            self.offered = False
            return None
        if busy:
            return "busy"
        if self.last_start is not None and now - self.last_start < CUE_GAP_S:
            return "too soon"
        self.last_start = now
        self.offered = name == "offer"
        return None
