"""HUM-82: turn one held look into a candidate the robot may glance at.

A person who turns their head toward something and keeps it there for a beat is
usually pointing at that thing without saying a word. ``SharedLook`` watches the
one attended person, waits for a look that is long enough and steady enough, and
then hands back a single ``SharedLookCandidate`` naming the bearing they were
looking at. It only decides; ``presence/interest.py`` scores what comes of it.
"""

from __future__ import annotations

import math
import random
from collections import deque
from dataclasses import dataclass

from maipai_bot_host.presence import interest

# What counts as a look.
YAW_MIN_RAD = math.radians(25.0)  # below this the head is not turned anywhere in particular
YAW_TOLERANCE_RAD = math.radians(10.0)  # how far the look may wander before it starts over
BEARING_TOLERANCE_RAD = math.radians(10.0)  # same, measured against where the look began
HOLD_MIN_S = 0.6  # how long a look must stay put, drawn once per look
HOLD_MAX_S = 1.0
DELAY_MIN_S = 0.3  # the quiet beat between holding still and counting the look
DELAY_MAX_S = 0.6
QUALIFY_SHARE = 0.6  # chance a held look was meant to be shared
QUALIFY_SHARE_COMPANY = 0.9  # ... when someone else is looking the same way
OTHERS_COMPANY = 1  # how many others looking the same way count as company

# What comes out of a qualified look.
LIFETIME_MIN_S = 1.2  # how long the candidate stays worth a glance
LIFETIME_MAX_S = 2.5
EXTRA_AFTER_LIFE_S = 4.0  # a look still held this long after the first glance earns one more
CANDIDATE_ID = "shared_look"

# Per direction: bearings this close are the same direction.
DIRECTION_SPAN_RAD = math.radians(20.0)
DIRECTION_EDGE_RAD = DIRECTION_SPAN_RAD / 2.0  # how far a bearing may sit and still be this direction
REFRACTORY_STEPS_S = (30.0, 120.0, 600.0)  # each candidate in a row pushes the next one further off
REFRACTORY_RESET_S = 30.0 * 60.0  # a half hour with no candidate starts the ladder again

# Rate limits across every direction.
MIN_GAP_S = 8.0
MAX_PER_WINDOW = 6
WINDOW_S = 600.0


@dataclass(frozen=True)
class SharedLookCandidate:
    """One shared look the robot may glance at."""

    bearing_rad: float
    lifetime_s: float

    def to_interest(self) -> interest.Candidate:
        """The same glance as an attention candidate."""
        return interest.Candidate(id=CANDIDATE_ID, kind="shared_look")


@dataclass
class _Direction:
    """What we remember about one slice of the room between looks."""

    bearing_rad: float
    last_at: float | None = None
    stage: int = 0


@dataclass
class _Look:
    """The look currently being held, from the first step it counted."""

    bearing_rad: float
    yaw: float
    started_at: float
    hold_s: float
    delay_s: float
    qualifies: bool
    refractory: bool
    first_at: float | None = None
    first_lifetime_s: float | None = None
    fired_second: bool = False


class SharedLook:
    """Watch one attended person and name the things they keep looking at."""

    def __init__(self, rng: random.Random | None = None) -> None:
        self._rng = rng or random.Random()
        self._look: _Look | None = None
        self._directions: list[_Direction] = []
        self._emitted: deque[float] = deque()
        self._last_emitted: float | None = None

    def step(
        self,
        now: float,
        sample: tuple[float, float] | None,
        busy: bool,
        others_same_way: int = 0,
    ) -> SharedLookCandidate | None:
        """Feed one tick and return the candidate for this look, if it earned one."""
        if busy or sample is None:
            self._look = None
            return None
        yaw, bearing = sample
        if abs(yaw) < YAW_MIN_RAD:
            self._look = None
            return None
        look = self._look
        if look is None or not self._still_held(look, yaw, bearing):
            look = self._start(now, yaw, bearing, others_same_way >= OTHERS_COMPANY)
            self._look = look
        if not look.qualifies:
            return None
        held_for = now - look.started_at
        if look.first_at is None:
            if held_for >= look.hold_s + look.delay_s:
                return self._emit(now, look)
            return None
        if not look.fired_second and look.first_lifetime_s is not None:
            if held_for >= look.hold_s + look.delay_s + look.first_lifetime_s + EXTRA_AFTER_LIFE_S:
                return self._emit(now, look)
        return None

    def _start(self, now: float, yaw: float, bearing: float, company: bool) -> _Look:
        return _Look(
            bearing_rad=bearing,
            yaw=yaw,
            started_at=now,
            hold_s=self._rng.uniform(HOLD_MIN_S, HOLD_MAX_S),
            delay_s=self._rng.uniform(DELAY_MIN_S, DELAY_MAX_S),
            qualifies=self._rng.random() < (QUALIFY_SHARE_COMPANY if company else QUALIFY_SHARE),
            refractory=self._in_refractory(now, bearing),
        )

    @staticmethod
    def _still_held(look: _Look, yaw: float, bearing: float) -> bool:
        return (
            abs(yaw) >= YAW_MIN_RAD
            and abs(yaw - look.yaw) <= YAW_TOLERANCE_RAD
            and abs(bearing - look.bearing_rad) <= BEARING_TOLERANCE_RAD
        )

    def _emit(self, now: float, look: _Look) -> SharedLookCandidate | None:
        if look.refractory or not self._rate_allows(now):
            return None
        direction = self._direction_for(look.bearing_rad)
        if direction.last_at is not None and now - direction.last_at > REFRACTORY_RESET_S:
            direction.stage = 0
        direction.last_at = now
        direction.stage = min(direction.stage + 1, len(REFRACTORY_STEPS_S))
        self._emitted.append(now)
        self._last_emitted = now
        lifetime = self._rng.uniform(LIFETIME_MIN_S, LIFETIME_MAX_S)
        if look.first_at is None:
            look.first_at = now
            look.first_lifetime_s = lifetime
        else:
            look.fired_second = True
        return SharedLookCandidate(bearing_rad=look.bearing_rad, lifetime_s=lifetime)

    def _direction_for(self, bearing: float) -> _Direction:
        found = self._same_direction(bearing)
        if found is None:
            found = _Direction(bearing_rad=bearing)
            self._directions.append(found)
        return found

    def _same_direction(self, bearing: float) -> _Direction | None:
        for direction in self._directions:
            if abs(bearing - direction.bearing_rad) <= DIRECTION_EDGE_RAD:
                return direction
        return None

    def _in_refractory(self, now: float, bearing: float) -> bool:
        direction = self._same_direction(bearing)
        if direction is None or direction.last_at is None:
            return False
        gap = REFRACTORY_STEPS_S[min(direction.stage, len(REFRACTORY_STEPS_S) - 1)]
        return now - direction.last_at < gap

    def _rate_allows(self, now: float) -> bool:
        while self._emitted and now - self._emitted[0] > WINDOW_S:
            self._emitted.popleft()
        if self._last_emitted is not None and now - self._last_emitted < MIN_GAP_S:
            return False
        return len(self._emitted) < MAX_PER_WINDOW
