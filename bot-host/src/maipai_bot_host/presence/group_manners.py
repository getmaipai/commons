"""Manners with more than one person in view: glance at someone who arrives mid-reply, turn to a person before speaking to
them, and stop when the listener leaves.

Pure and clock injected. The bot feeds the faces its camera sees with their direction; this returns the same ``cue`` messages
the cue player already takes. Ending the reply is ``presence.listener_left.ListenerLeft``.
"""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

from maipai_bot_host.presence.body_cues import CueGate

# A face not seen for this long is a new arrival when it comes back; shorter gaps are a blink or a turned head.
FORGET_S = 5.0


def _cue(bearing_rad: float) -> dict[str, Any]:
    return {"type": "cue", "cue": "notice", "bearing_rad": float(bearing_rad)}


class GroupManners:
    """One per body. ``faces`` maps a face id to its direction in radians from the body's front."""

    def __init__(self, *, gate: CueGate | None = None) -> None:
        self.gate = gate or CueGate()
        self.seen: dict[str, float] = {}  # face id -> when it was last in view
        self.facing: str | None = None

    def see(self, now: float, faces: Mapping[str, float], *, speaking: bool) -> dict[str, Any] | None:
        """One camera reading. Returns a glance cue when someone new appears while a reply is being spoken."""
        known = {face for face, at in self.seen.items() if now - at < FORGET_S}
        self.seen = {face: at for face, at in self.seen.items() if face in known}
        self.seen.update(dict.fromkeys(faces, now))
        newcomers = [face for face in faces if face not in known]
        if not speaking or not known or not newcomers or self.gate.allow("notice", now) is not None:
            return None
        return _cue(faces[newcomers[0]])

    def address(self, face: str, faces: Mapping[str, float]) -> dict[str, Any] | None:
        """Call before a line meant for ``face``: the turn toward them, or None when the body already faces them."""
        if face == self.facing or face not in faces:
            return None
        self.facing = face
        return _cue(faces[face])
