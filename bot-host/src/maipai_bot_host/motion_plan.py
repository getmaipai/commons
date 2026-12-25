"""Move planning every bot shares (capability ``move_plan``): time a move to the body's limits, and the last word on speed.

``plan_duration`` stretches a move in time, never refuses it for being fast. ``SpeedCeiling`` is the hard ceiling on what a bot
sends: each target is at most ``max_dps`` times the time since the last one away, ramped from the last target it let through and
held within the axis's lead of the measured pose. ``MoveSpacing`` keeps a minimum gap between two sends of one kind (motors on,
wake up) so a bad sensor cannot make the body flap. ``MoveRefused`` is what a bot's gate raises. The limits are the bot's own, passed in.
"""

from __future__ import annotations

import time
from collections.abc import Callable, Sequence


class MoveRefused(Exception):
    pass


def plan_duration(start_deg: float, end_deg: float, duration: float, *, max_deg_per_s: float, max_accel_deg_s2: float) -> float:
    """The shortest time at or above ``duration`` that keeps this move within the speed and acceleration limits.

    The soft start and stop (smoothstep) peaks at 1.5 times the average speed and 6 times distance over time squared."""
    dist = abs(end_deg - start_deg)
    if dist == 0:
        return duration
    return max(duration, 1.5 * dist / max_deg_per_s, (6 * dist / max_accel_deg_s2) ** 0.5)


class SpeedCeiling:
    """Axes are plain degrees, in any fixed order. More than ``rebase_deg`` between the last target and the measured pose means another
    program moved the body, a goto ended or the link came back: then it starts again from the measured pose, so an old target never
    snaps the body back. The lead (a head that rests off its target needs it to arrive at all) is kept, never thrown away."""

    def __init__(
        self,
        max_dps: float,
        clock: Callable[[], float] = time.monotonic,
        leads: Sequence[float] | None = None,
        max_tick_s: float = 0.1,
        lead_deg: float = 10.0,
        rebase_deg: float = 30.0,
    ):
        self.clock, self.max_dps, self.leads = clock, max_dps, leads
        self.max_tick_s, self.lead_deg, self.rebase_deg = max_tick_s, lead_deg, rebase_deg
        self.last: list[float | None] | None = None
        self.at: float | None = None

    def step(self, targets: Sequence[float | None], measured: Sequence[float]) -> list[float | None]:
        """The targets to send now, given what is asked and where the body is. None in targets passes through as None."""
        now = self.clock()
        dt = 0.0 if self.at is None else max(0.0, min(self.max_tick_s, now - self.at))
        self.at = now
        room = self.max_dps * dt
        last = self.last or [None] * len(targets)
        leads = self.leads or [self.lead_deg] * len(targets)
        out: list[float | None] = []
        for target, sent, real, lead in zip(targets, last, measured, leads, strict=False):
            if target is None:
                out.append(None)
                continue
            if sent is None or abs(sent - real) > self.rebase_deg:
                base = real
            else:
                base = max(real - lead, min(real + lead, sent))
            out.append(base + max(-room, min(room, target - base)))
        self.last = [o if o is not None else s for o, s in zip(out, last, strict=False)]
        return out


class MoveSpacing:
    """At least ``gap_s`` between two sends of one kind; the second raises MoveRefused saying how long ago the first was."""

    def __init__(self, gap_s: float, clock: Callable[[], float] = time.monotonic):
        self.gap_s, self.clock = gap_s, clock
        self._last: dict[str, float] = {}

    def check(self, kind: str) -> None:
        now = self.clock()
        prev = self._last.get(kind)
        if prev is not None and now - prev < self.gap_s:
            raise MoveRefused(
                f"{kind} was sent {now - prev:.0f} s ago; the gate lets {self.gap_s:g} s pass between two. "
                "The robot keeps its present state."
            )
        self._last[kind] = now

    def clear(self, kind: str) -> None:
        """Forget the last send of one kind. The opposite call (motors off) ends the window of motors on: a wake right after a lift must
        be able to switch them on again, or the robot sits limp while it talks. Two sends of one kind with no opposite call between
        them are still spaced."""
        self._last.pop(kind, None)
