"""Brain stream results shared by body adapters."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any


@dataclass
class TurnEvent:
    cue: Any = None
    reply_text: str | None = None
    conversation_id: str | None = None
    turn_id: str | None = None
    delta_text: str | None = None
    delta_whole: bool = False
    react_move: str | None = None
    generation: int | None = None
    body_cue: Any = None  # a presence.body_cues.HomeCue when Home raised a silent body cue in this turn
