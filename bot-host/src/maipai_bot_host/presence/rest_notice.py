"""A resting body notices a person arriving: one small gesture, no wake, no words, no session (capabilities ``camera`` and ``motion``).

The body feeds ``sample(now, present)`` with whether a face is in view (the look-to-wake watch already reads one every fraction of a
second, so this costs no second camera and keeps no picture). ``decide(...)`` answers ``(cue, None)`` once for a person who came
into view after nobody was there for ``absent_s``, else ``(cue, why_held)``. Pure: it touches no robot and keeps no image.

An arrival is spent the first time it is judged, played or held: a person who stays is never noticed late, and a robot that was
asleep or busy when they came in does not nod at them afterward. The reasons in ``QUIET`` are the ordinary no-event answers; a body
logs a line for every other reason.
"""

from __future__ import annotations

from maipai_bot_host.presence import notify_gesture

ABSENT_S = 60.0  # nobody in view this long before a person counts as arriving
CONFIRM_S = 1.5  # a face must stay in view this long (rejects a flicker, a reflection, a passing shape)
NOTICE_GAP_S = 300.0  # at most one notice in this many seconds
MAX_SAMPLE_GAP_S = 10.0  # samples further apart than this are a blind spell: what happened inside it is unknown
GESTURE = {"gesture": "perk"}
QUIET = frozenset({"nobody in view", "confirming", "already there", "already noticed"})


class RestNotice:
    """Tracks presence samples and decides whether to notice an arrival. One per body; time is passed in, so tests need no clock."""

    def __init__(
        self,
        absent_s: float = ABSENT_S,
        confirm_s: float = CONFIRM_S,
        notice_gap_s: float = NOTICE_GAP_S,
        max_sample_gap_s: float = MAX_SAMPLE_GAP_S,
    ) -> None:
        self.absent_s, self.confirm_s = absent_s, confirm_s
        self.notice_gap_s, self.max_sample_gap_s = notice_gap_s, max_sample_gap_s
        self.reset()

    def reset(self) -> None:
        """Forget everything seen: after a pause in watching, whoever is in view now may have been there all along."""
        self.last_sample: float | None = None
        self.absent_since: float | None = None  # start of a continuous spell with nobody in view (None: not known)
        self.present_since: float | None = None  # start of the current spell with a face in view
        self.absent_before: float = 0.0  # how long nobody was in view before this spell
        self.spent = False  # this arrival has been judged
        self.last_notice: float | None = None

    def sample(self, now: float, present: bool) -> None:
        """One reading: is a face in view at ``now`` (seconds, any steady clock)."""
        if self.last_sample is not None and now - self.last_sample > self.max_sample_gap_s:
            # Blind spell. Whoever is in view now may have come at any time in it, so they were already there.
            self.absent_since, self.present_since, self.absent_before, self.spent = None, None, 0.0, True
        self.last_sample = now
        if present:
            if self.present_since is None:
                if self.absent_since is not None:
                    self.absent_before, self.spent = now - self.absent_since, False
                else:
                    self.absent_before, self.spent = 0.0, True  # first thing seen is a face: already there
                self.present_since = now
            return
        if self.present_since is not None:
            if now - self.present_since < self.confirm_s and not self.spent:
                self.present_since = None  # a flicker: the absence went on, it did not restart
                return
            self.present_since, self.spent = None, False
            self.absent_since = now
        elif self.absent_since is None:
            self.absent_since = now

    def decide(
        self,
        now: float,
        *,
        resting: bool,
        asleep: bool = False,
        handled: bool = False,
        faulted: bool = False,
        quiet_hours: bool = False,
        speaking: bool = False,
        waking: bool = False,
        since_last_s: float | None = None,
    ) -> tuple[str | None, str | None]:
        """``("perk", None)`` to notice this arrival now, else ``(cue, why_held)``; see ``QUIET`` for the no-event reasons."""
        cue = notify_gesture.CUES["perk"]
        if self.present_since is None:
            return cue, "nobody in view"
        if self.spent:
            return cue, "already there" if self.absent_before == 0.0 else "already noticed"
        if now - self.present_since < self.confirm_s:
            return cue, "confirming"
        self.spent = True  # judged, whatever the answer
        if self.absent_before < self.absent_s:
            return cue, "already there"
        _, why = notify_gesture.decide_at_rest(
            GESTURE,
            resting=resting,
            asleep=asleep,
            handled=handled,
            faulted=faulted,
            quiet_hours=quiet_hours,
            speaking=speaking,
            waking=waking,
            since_last_s=since_last_s,
        )
        if why is None and self.last_notice is not None and now - self.last_notice < self.notice_gap_s:
            why = "too soon"
        if why is None:
            self.last_notice = now
        return cue, why
