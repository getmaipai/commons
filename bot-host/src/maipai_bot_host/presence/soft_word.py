"""Soft wake word: say the robot's name in a sentence and, if Home judges you were talking to it, it wakes quietly and answers.

Commons defines the behavior (capability ``wake_soft_word``). A bot implements two seams only:

* ``NameSpotter.feed(block)``: one block of microphone audio in, a ``NameHit`` (a confidence and how long ago the name ended)
  or ``None`` out. It may run on the bot (a small model beside the wake word) or on the host computer for a bot whose unit
  cannot, fed by a stream the bot provides; this module cannot tell which.
* ``OverheardSource.take()`` (``presence.overheard_wire``): the last seconds said before the hit.

On a hit the shared code returns a ``SoftWake``: the bot wakes with no chime, no greeting and no head turn, opens the two-way
socket with ``woke: "soft_word"`` and sends the clip as the ``overheard`` message. Home's addressed decision answers, asks (a
``cue`` of ``offer``), notices, or drops. A drop is a ``relax`` cue or no sign of life within ``DROP_AFTER_S``: ``Engagement``
says so and the bot goes back to sleep with no sound.
"""

from __future__ import annotations

import time
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any, Protocol, runtime_checkable

from maipai_bot_host.presence.overheard_wire import OverheardClip, OverheardSource

WOKE = "soft_word"
THRESHOLDS = {"low": 0.8, "medium": 0.65, "high": 0.5}  # robot.wake.soft_word_sensitivity: high wakes on a weaker hit
COOLDOWN_S = 10.0  # after a wake the spotter is ignored this long
DROP_AFTER_S = 6.0  # no reaction from Home in this time is a drop, until Home says how long it can take (duplex_wire floor message)
DROP_AFTER_MAX_S = 30.0
ENGAGED = "engaged"
DROPPED = "dropped"


@dataclass(frozen=True)
class NameHit:
    score: float
    ago_ms: int = 0


@runtime_checkable
class NameSpotter(Protocol):
    """Seam: listens for the robot's name. ``feed`` takes one microphone block, whatever size the bot uses."""

    def feed(self, block: bytes) -> NameHit | None: ...


@dataclass(frozen=True)
class SoftWake:
    score: float
    clip: OverheardClip | None
    woke: str = WOKE


class SoftWord:
    def __init__(
        self,
        spotter: NameSpotter,
        source: OverheardSource | None,
        *,
        enabled: bool = False,
        sensitivity: str = "medium",
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self.spotter = spotter
        self.source = source
        self.enabled = enabled
        self.sensitivity = sensitivity if sensitivity in THRESHOLDS else "medium"
        self.clock = clock
        self.quiet_until = 0.0

    def configure(self, values: Any) -> None:
        """``robot.wake.soft_word`` and ``robot.wake.soft_word_sensitivity`` as Home sets them."""
        if not isinstance(values, dict):
            return
        on, level = values.get("robot.wake.soft_word"), values.get("robot.wake.soft_word_sensitivity")
        if isinstance(on, bool):
            self.enabled = on
        if level in THRESHOLDS:
            self.sensitivity = level

    def on_block(self, block: bytes) -> SoftWake | None:
        """Feed one block while the robot sleeps. A wake comes back only for a strong enough hit, once per cooldown."""
        if not self.enabled:
            return None
        hit = self.spotter.feed(block)
        now = self.clock()
        if hit is None or now < self.quiet_until or hit.score < THRESHOLDS[self.sensitivity]:
            return None
        self.quiet_until = now + COOLDOWN_S
        clip = self.source.take() if self.source is not None else None
        return SoftWake(score=hit.score, clip=clip)


class Engagement:
    """After a soft wake: did Home take it up (answer, ask, notice) or drop it? Feed it every message from Home."""

    def __init__(self, started: float, drop_after_s: float | None = None) -> None:
        self.started = started
        self.state: str | None = None
        # Home's own figure when it sent one (``quiet_wake_wait_s``), never shorter than the default: one definition of the wait.
        self.drop_after_s = DROP_AFTER_S if drop_after_s is None else min(DROP_AFTER_MAX_S, max(DROP_AFTER_S, drop_after_s))

    def heard(self, message: dict[str, Any]) -> str | None:
        if self.state is not None:
            return self.state
        kind = message.get("type")
        if kind == "audio" or (kind == "state" and message.get("value") in ("thinking", "speaking")):
            self.state = ENGAGED
        elif kind == "cue":
            self.state = DROPPED if message.get("cue") == "relax" else ENGAGED
        return self.state

    def verdict(self, now: float) -> str | None:
        """The state so far; silence past the drop time is a drop."""
        if self.state is None and now - self.started > self.drop_after_s:
            self.state = DROPPED
        return self.state
