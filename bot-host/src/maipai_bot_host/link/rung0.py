"""LINK-STATE-01 rung 0: body-only cues, no speech, no new axis.

Everything here is an existing RM-02 primitive rendered through the
expression engine: ``settle`` and ``breathe`` when the link drops, the
``muted`` primitive's pose as the antenna away pose after a while (and at
once when sleeping), and ``perk`` then ``settle`` as the stir on reconnect.
Tracking is switched off after a configured time (and while sleeping) by
the run loop asking :meth:`Rung0Cues.tracking_allowed`.

``breathe`` is rendered once per outage: the continuous idle loop is
EXPR-04, which is not built. Nothing renders while a turn owns the head
(``may_drive``); the cue waits and renders on the next tick.
"""

from __future__ import annotations

import logging
import threading
from collections.abc import Callable
from dataclasses import dataclass

from maipai_bot_host import reply_variants
from maipai_bot_host.link.state_machine import LinkPhase, LinkStateMachine

logger = logging.getLogger("maipai_bot_host.link.rung0")

RECONNECT_CLIP = "line.reconnect"
GREETING_CLIP = "greet.hello"
GREETING_AFTER_S = 600.0  # a face counts as new after this long with none
# The `muted` primitive's pose is antennas folded away with the head level.
# Used here as the "away" pose; the mute state itself is untouched (the
# engine's `set_muted` edge is not involved).
AWAY_PRIMITIVE = "muted"


@dataclass(frozen=True)
class Rung0Settings:
    # UNMEASURED defaults: owner's call once an outage has been watched on the unit.
    away_after_s: float = 120.0
    tracking_off_after_s: float = 300.0


class Rung0Cues:
    def __init__(
        self,
        *,
        machine: LinkStateMachine,
        clock: Callable[[], float],
        render: Callable[[str], bool] | None = None,
        settings: Rung0Settings = Rung0Settings(),
        may_drive: Callable[[], bool] = lambda: True,
        speaker=None,
        on_reconnect_spoken: Callable[[], None] | None = None,
        muted: bool = False,
        greeting_mode: Callable[[], str] = lambda: "off",
        quiet_hours: Callable[[], bool] = lambda: False,
    ) -> None:
        # `render`, `may_drive` and `on_reconnect_spoken` may be handed over
        # later by the funnel (`attach`), which owns the engine and the head.
        self._render = render or (lambda primitive: False)
        # The supervisor can start before the funnel exists (boot with the
        # hub away); until a body is attached nothing renders and no stage
        # advances, so the cues are rendered once the funnel arrives.
        self._has_render = render is not None
        self._machine = machine
        self._clock = clock
        self._settings = settings
        self._may_drive = may_drive
        self._speaker = speaker
        self._on_reconnect_spoken = on_reconnect_spoken
        self._muted = muted
        self._greeting_mode = greeting_mode
        self._quiet_hours = quiet_hours
        self._lock = threading.Lock()
        self._stage = "none"  # none, settled, away
        self._stir_pending = False
        self._face_present = False
        self._no_face_since: float | None = None
        self._greeting_pending = False
        machine.subscribe(self._on_edge)

    def attach(
        self,
        *,
        render: Callable[[str], bool] | None = None,
        may_drive: Callable[[], bool] | None = None,
        on_reconnect_spoken: Callable[[], None] | None = None,
        speaker=None,
        greeting_mode: Callable[[], str] | None = None,
        quiet_hours: Callable[[], bool] | None = None,
    ) -> None:
        if greeting_mode is not None:
            self._greeting_mode = greeting_mode
        if quiet_hours is not None:
            self._quiet_hours = quiet_hours
        if speaker is not None:
            self._speaker = speaker
        if render is not None:
            self._render = render
            self._has_render = True
        if may_drive is not None:
            self._may_drive = may_drive
        if on_reconnect_spoken is not None:
            self._on_reconnect_spoken = on_reconnect_spoken

    def _on_edge(self, old: LinkPhase, new: LinkPhase) -> None:
        with self._lock:
            if new is LinkPhase.RECONNECTING:
                self._stage = "none"
                self._stir_pending = False
            elif new is LinkPhase.CONNECTED:
                self._stir_pending = True

    def tracking_allowed(self) -> bool:
        snap = self._machine.snapshot()
        if snap.phase is LinkPhase.CONNECTED:
            return True
        if snap.phase is LinkPhase.SLEEPING:
            return False
        return self._clock() - snap.since < self._settings.tracking_off_after_s

    def tick(self) -> None:
        """Render whatever the current phase owes the body, if it is free."""
        if not self._has_render:
            return
        snap = self._machine.snapshot()
        with self._lock:
            stage, stir = self._stage, self._stir_pending
        if snap.phase is LinkPhase.CONNECTED:
            if stir and self._may_drive():
                with self._lock:
                    self._stir_pending = False
                self._stir()
            return
        if not self._may_drive():
            return
        if self._try_greet(snap):
            return
        if snap.phase is LinkPhase.RECONNECTING:
            if stage == "none":
                # A muted state cannot animate; settle is already the
                # neutral pose, so preserve the no-write suppression path.
                if bool(getattr(self, "_muted", False)):
                    self._set_stage("settled")
                    return
                self._render("settle")
                self._render("breathe")
                self._set_stage("settled")
            elif stage == "settled":
                if self._clock() - snap.since >= self._settings.away_after_s:
                    self._render(AWAY_PRIMITIVE)
                    self._set_stage("away")
        elif stage != "away":
            self._render(AWAY_PRIMITIVE)
            self._set_stage("away")

    def face_seen(self, present: bool, *, tracking_allowed: bool = True) -> None:
        """Feed face presence from the local vision watch (HUM-73). Where the robot may not look, nothing is counted."""
        now = self._clock()
        with self._lock:
            if not tracking_allowed:
                self._face_present = False
                self._no_face_since = None
                self._greeting_pending = False
                return
            if not present:
                if self._face_present or self._no_face_since is None:
                    self._no_face_since = now
                self._face_present = False
                return
            if not self._face_present and self._no_face_since is not None and now - self._no_face_since >= GREETING_AFTER_S:
                self._greeting_pending = True
            self._face_present = True

    def _try_greet(self, snap) -> bool:
        with self._lock:
            if not self._greeting_pending:
                return False
            if snap.phase is LinkPhase.CONNECTED:
                self._greeting_pending = False
                return False
            if self._greeting_mode() == "off" or self._quiet_hours():
                self._greeting_pending = False
                return False
            self._greeting_pending = False
        speaker = self._speaker
        if speaker is None or not speaker.can_say([GREETING_CLIP]):
            return False
        self._render("attend")
        try:
            speaker.say([GREETING_CLIP])
        except Exception:
            logger.warning("the greeting clip could not be spoken", exc_info=True)
        return True

    def _set_stage(self, stage: str) -> None:
        with self._lock:
            self._stage = stage

    def stir_body(self) -> None:
        """The stir itself, without speech (also what a fired timer does)."""
        self._render("perk")
        self._render("settle")

    def _stir(self) -> None:
        self.stir_body()
        speaker = self._speaker
        if speaker is None:
            return
        try:
            if hasattr(speaker, "say_phrase"):
                spoke = speaker.say_phrase(RECONNECT_CLIP, fallback_text=reply_variants.pick("back_online"))
            elif speaker.can_say([RECONNECT_CLIP]):
                spoke = speaker.say([RECONNECT_CLIP])
            else:
                return
        except Exception:
            logger.warning("the reconnect clip could not be spoken", exc_info=True)
            return
        if spoke and self._on_reconnect_spoken is not None:
            self._on_reconnect_spoken()
