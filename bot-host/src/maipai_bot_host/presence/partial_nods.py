"""A listening nod while the person is still talking: the words heard so far are enough to answer.

Speech recognition sends the words as they arrive (``partial``) and again once the utterance is finished (``final``). A greeting is
formulaic, so the robot may acknowledge it before the last word lands: this module reads the words heard so far and raises one
``notice`` cue for the utterance, at most once, spaced by ``presence.body_cues.CueGate`` like every other cue. It touches no body:
the caller hands over how a message reaches the bot and runs whatever the cue player makes of it.
"""

from __future__ import annotations

import time
from collections.abc import Awaitable, Callable
from typing import Any

from maipai_bot_host.presence.body_cues import CueGate
from maipai_bot_host.presence.sentence_gesture import GREETINGS

CUE = "notice"


def _words(text: str) -> list[str]:
    return " ".join("".join(" " if c in ".,!?'" else c for c in text.lower()).split()).split()


def greets(text: str) -> bool:
    """True when the words heard so far open with a greeting, however little of the utterance is there yet."""
    words = _words(text)
    return bool(words) and words[0] in GREETINGS


class PartialNods:
    """One nod per utterance, raised from a partial once its first words are a greeting."""

    def __init__(
        self,
        send: Callable[[Any], Awaitable[Any]],
        *,
        gate: CueGate | None = None,
        clock: Callable[[], float] = time.monotonic,
        bearing_rad: float | None = None,
    ) -> None:
        self.send = send
        self.gate = gate or CueGate()
        self.clock = clock
        self.bearing_rad = bearing_rad  # where the voice came from, when the array said
        self.raised = False

    def reset(self) -> None:
        """A new conversation: the next utterance may earn a nod again."""
        self.raised = False

    async def on_event(self, event: Any) -> dict[str, Any] | None:
        """Feed one transcript event. Returns the cue message it raised, or None."""
        kind = getattr(event, "kind", None)
        if kind == "speechStart":
            self.raised = False
        elif kind == "final":
            self.raised = False
        elif kind != "partial":
            return None
        return await self.check(getattr(event, "text", "") or "")

    async def check(self, text: str) -> dict[str, Any] | None:
        """The nod for these words, or None when the words are not a greeting, one was already raised, or the gap is not up."""
        if self.raised or not greets(text):
            return None
        why = self.gate.allow(CUE, self.clock())
        if why is not None:
            return None
        self.raised = True
        bearing = self.bearing_rad
        message: dict[str, Any] = {"type": "cue", "cue": CUE}
        if isinstance(bearing, (int, float)) and not isinstance(bearing, bool):
            message["bearing_rad"] = float(bearing)
        await self.send(message)
        return message
