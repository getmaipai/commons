"""HUM-95: pick what the robot looks at by interest, and look at it the way a person would.

A robot that turns to a bearing with nothing detected there looks like it is
staring at a corner. ``GazeChooser`` only ever targets an object the vision part
actually detected and recently saw, scores it by what it is and how long ago it
was seen, holds it for a human dwell, gets bored, and comes back later. With
nothing worth a look it says ``rest`` (the calm idle pose) or, rarely, ``scan``
(a slow sweep that never holds). It decides only; the body performs the cue.

Reuse: a held look from ``presence/shared_look.py`` arrives through
``note_shared_look``; addressing and sound-direction turns stay with
``presence/interest.py`` and ``expression/idle.py``, which win over this chooser
upstream. Every number is a design default, UNMEASURED until a robot run.
"""

from __future__ import annotations

import random
from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Literal

from maipai_bot_host.presence import interest

Kind = Literal["person", "pet", "moving", "screen", "light", "sound", "item"]
Item = Literal["painting", "family_photo", "other"]
DecisionKind = Literal["look", "rest", "scan", "off"]

SHARED_ID = "shared_look"

# First interest by kind, before recency and boredom.
BASE = {"person": 0.8, "pet": 0.7, "moving": 0.55, "screen": 0.2, "light": 0.3, "sound": 0.35, "item": 0.25}
BASE_PLAYING_SCREEN = 0.5  # plus 0.4 times how interesting the content is
BASE_FAMILY_PHOTO = 0.4
BASE_SHARED = 0.9
MOVING_GAIN = 0.4  # added for a person or pet at full movement
MIN_INTEREST = 0.12  # below this nothing is worth turning for

# A detection older than this no longer counts as an object. Static things were
# detected earlier and remembered, so they last far longer than a moving one.
MAX_AGE_S = {"person": 1.5, "pet": 1.5, "moving": 1.5, "sound": 4.0, "screen": 300.0, "light": 300.0, "item": 300.0}

# Dwell ranges in seconds, drawn once per look.
DWELL_S = {
    "person": (6.0, 20.0),
    "pet": (5.0, 12.0),
    "moving": (2.0, 5.0),
    "screen": (2.0, 4.0),  # a glance; a playing screen is longer, see below
    "light": (1.0, 2.0),
    "sound": (1.5, 3.0),
    "item": (3.0, 5.0),  # painting
}
DWELL_TYPING_S = (8.0, 20.0)
DWELL_FAMILY_PHOTO_S = (6.0, 12.0)
DWELL_PLAYING_BASE_S = 8.0
DWELL_PLAYING_PER_INTEREST_S = 120.0
GLANCE_MAX_S = 5.0  # a look this short returns to the person or pet it left

# After a look ends, that object's interest is knocked down and recovers over this.
RECOVER_S = {"person": 3.0, "pet": 8.0, "moving": 15.0, "screen": 45.0, "light": 90.0, "sound": 30.0, "item": 120.0}
RECOVER_SCREEN_BESIDE_PERSON_S = 12.0  # a typing person and their screen trade looks
# A thing looked at until it bored leaves its direction ignored, so its neighbor is not picked up in its place.
IGNORE_ZONE_RAD = 0.25
IGNORE_ZONE_S = 60.0
BORED_FLOOR = 0.1  # interest multiplier right after leaving

DECAY_FLOOR = 0.6  # a held look's interest fades to this share of itself over its dwell
SWITCH_MARGIN = interest.SWITCH_MARGIN
MIN_LOOK_S = interest.MIN_LOOK_S
RETURN_WINDOW_S = 20.0  # a glance returns to the anchor if it was left this recently

# Slow scan, only when nothing is worth looking at.
SCAN_AFTER_S = 20.0
SCAN_GAP_S = (45.0, 90.0)
SCAN_LENGTH_S = 8.0


@dataclass(frozen=True)
class SceneObject:
    """One thing the vision part detected, with where and when."""

    id: str
    kind: Kind
    bearing_rad: float
    seen_at: float
    moving: float = 0.0
    playing: bool = False
    content_interest: float = 0.0  # 0 to 1: how engaging what is playing is
    item: Item | None = None
    at_screen: bool = False  # a person typing or reading at a screen


@dataclass(frozen=True)
class GazeDecision:
    """What to do with the gaze now. The body performs it and decides nothing."""

    kind: DecisionKind
    target_id: str | None = None
    target_kind: str | None = None
    bearing_rad: float | None = None
    hold_s: float = 0.0  # seconds left in this look
    reason: str = ""


@dataclass
class _Current:
    obj: SceneObject
    started_at: float
    dwell_s: float
    glance: bool


@dataclass
class _Shared:
    bearing_rad: float
    until: float
    lifetime_s: float


@dataclass
class GazeChooser:
    """Choose where to look from detected things; hold, tire, return."""

    rng: random.Random = field(default_factory=random.Random)
    enabled: Callable[[], bool] = lambda: False  # off by default; the setting turns it on

    def __post_init__(self) -> None:
        self._current: _Current | None = None
        self._left: dict[str, tuple[float, float]] = {}  # id -> (left_at, recover_s)
        self._shared: _Shared | None = None
        self._anchor: tuple[str, float] | None = None  # last person or pet looked at, and when it was left
        self._returning = False
        self._rest_since: float | None = None
        self._next_scan: float | None = None
        self._scan_until: float | None = None
        self._person_at_screen = False
        self._ignored: list[tuple[float, float, str]] = []  # (bearing, until, the id that bored)

    def note_shared_look(self, now: float, *, bearing_rad: float, lifetime_s: float) -> None:
        """A look a person held toward something (HUM-82): a short glance candidate."""
        self._shared = _Shared(bearing_rad=bearing_rad, until=now + lifetime_s, lifetime_s=lifetime_s)

    def step(self, now: float, objects, *, busy: bool = False) -> GazeDecision:
        if not self.enabled():
            return GazeDecision("off", reason="setting off")
        if busy:
            self._drop(now)
            return self._rest(now, "busy")
        pool = self._pool(now, objects)
        current = self._keep(now, pool)
        if current is None:
            if self._current is not None and now - self._current.started_at >= self._current.dwell_s:
                self._ignore(now, self._current.obj)
            if self._current is not None:
                self._end(now)
            picked = self._pick(now, pool)
            if picked is None:
                return self._rest(now, "nothing worth a look")
            self._start(now, picked)
        else:
            challenger = self._challenger(now, pool, current)
            if challenger is not None:
                self._end(now)
                self._start(now, challenger)
        cur = self._current
        assert cur is not None
        self._rest_since = None
        self._scan_until = None
        return GazeDecision(
            "look",
            target_id=cur.obj.id,
            target_kind=cur.obj.kind,
            bearing_rad=cur.obj.bearing_rad,
            hold_s=max(0.0, cur.started_at + cur.dwell_s - now),
            reason="interest",
        )

    # -- pool -----------------------------------------------------------
    def _pool(self, now: float, objects) -> dict[str, SceneObject]:
        pool = {}
        self._person_at_screen = False
        for obj in objects:
            if 0.0 <= now - obj.seen_at <= MAX_AGE_S[obj.kind]:
                pool[obj.id] = obj
                if obj.kind == "person" and obj.at_screen:
                    self._person_at_screen = True
        if self._shared is not None:
            if now <= self._shared.until:
                pool[SHARED_ID] = SceneObject(id=SHARED_ID, kind="moving", bearing_rad=self._shared.bearing_rad, seen_at=now)
            else:
                self._shared = None
        return pool

    def _keep(self, now: float, pool: dict[str, SceneObject]) -> SceneObject | None:
        cur = self._current
        if cur is None:
            return None
        fresh = pool.get(cur.obj.id)
        if fresh is None or now - cur.started_at >= cur.dwell_s:
            return None
        cur.obj = fresh  # follow the detection; the bearing is the newest one
        return fresh

    # -- scoring --------------------------------------------------------
    def _value(self, now: float, obj: SceneObject) -> float:
        if obj.id == SHARED_ID:
            base = BASE_SHARED
        elif obj.kind == "screen" and obj.playing:
            base = BASE_PLAYING_SCREEN + 0.4 * min(1.0, max(0.0, obj.content_interest))
        elif obj.kind == "item" and obj.item == "family_photo":
            base = BASE_FAMILY_PHOTO
        else:
            base = BASE[obj.kind]
        if obj.kind in ("person", "pet"):
            base += MOVING_GAIN * min(1.0, max(0.0, obj.moving)) * 0.5
        age = max(0.0, now - obj.seen_at)
        recency = 1.0 - 0.5 * min(1.0, age / MAX_AGE_S[obj.kind])
        left = self._left.get(obj.id)
        bored = 1.0
        if left is not None:
            left_at, recover_s = left
            bored = BORED_FLOOR + (1.0 - BORED_FLOOR) * min(1.0, max(0.0, (now - left_at) / recover_s))
        return base * recency * bored

    def _eligible(self, now: float, pool: dict[str, SceneObject], skip: str | None = None):
        out = []
        for obj in pool.values():
            if obj.id == skip or self._in_ignored_zone(now, obj):
                continue
            value = self._value(now, obj)
            if value >= MIN_INTEREST:
                out.append((obj, value))
        return out

    def _ignore(self, now: float, obj: SceneObject) -> None:
        if obj.kind not in ("person", "pet") and obj.id != SHARED_ID:
            self._ignored.append((obj.bearing_rad, now + IGNORE_ZONE_S, obj.id))

    def _in_ignored_zone(self, now: float, obj: SceneObject) -> bool:
        """People, pets and shared looks are never ignored; the thing that bored keeps its own recovery instead."""
        if obj.kind in ("person", "pet") or obj.id == SHARED_ID:
            return False
        self._ignored = [z for z in self._ignored if z[1] > now]
        return any(obj.id != who and abs(obj.bearing_rad - bearing) <= IGNORE_ZONE_RAD for bearing, _, who in self._ignored)

    def _pick(self, now: float, pool: dict[str, SceneObject]) -> SceneObject | None:
        if self._returning and self._anchor is not None:
            anchor_id, left_at = self._anchor
            self._returning = False
            if anchor_id in pool and now - left_at <= RETURN_WINDOW_S:
                return pool[anchor_id]
        eligible = self._eligible(now, pool)
        if not eligible:
            return None
        return max(eligible, key=lambda pair: pair[1])[0]

    def _challenger(self, now: float, pool: dict[str, SceneObject], current: SceneObject) -> SceneObject | None:
        cur = self._current
        assert cur is not None
        held = now - cur.started_at
        if held < MIN_LOOK_S:
            return None
        mine = self._value(now, current) * max(DECAY_FLOOR, 1.0 - held / (2.0 * cur.dwell_s))
        best = self._eligible(now, pool, skip=current.id)
        if not best:
            return None
        obj, value = max(best, key=lambda pair: pair[1])
        return obj if value > mine + SWITCH_MARGIN else None

    # -- looks ----------------------------------------------------------
    def _start(self, now: float, obj: SceneObject) -> None:
        dwell = self._dwell(obj)
        self._current = _Current(obj=obj, started_at=now, dwell_s=dwell, glance=dwell <= GLANCE_MAX_S)

    def _dwell(self, obj: SceneObject) -> float:
        if obj.id == SHARED_ID and self._shared is not None:
            return max(1.0, self._shared.lifetime_s)
        if obj.kind == "screen" and obj.playing:
            span = DWELL_PLAYING_BASE_S + DWELL_PLAYING_PER_INTEREST_S * min(1.0, max(0.0, obj.content_interest))
            return span * self.rng.uniform(0.8, 1.2)
        if obj.kind == "person" and obj.at_screen:
            return self.rng.uniform(*DWELL_TYPING_S)
        if obj.kind == "item" and obj.item == "family_photo":
            return self.rng.uniform(*DWELL_FAMILY_PHOTO_S)
        return self.rng.uniform(*DWELL_S[obj.kind])

    def _end(self, now: float) -> None:
        cur = self._current
        if cur is None:
            return
        obj = cur.obj
        recover = RECOVER_S[obj.kind]
        if obj.kind == "screen" and not obj.playing:
            recover = RECOVER_SCREEN_BESIDE_PERSON_S if self._person_at_screen else RECOVER_S["screen"]
        self._left[obj.id] = (now, recover)
        if obj.kind in ("person", "pet") and obj.id != SHARED_ID:
            self._anchor = (obj.id, now)
            self._returning = False
        elif cur.glance and self._anchor is not None and now - self._anchor[1] <= RETURN_WINDOW_S:
            self._returning = True
        if obj.id == SHARED_ID:
            self._shared = None
        self._current = None

    def _drop(self, now: float) -> None:
        self._end(now)
        self._returning = False

    # -- rest and scan --------------------------------------------------
    def _rest(self, now: float, reason: str) -> GazeDecision:
        if self._rest_since is None:
            self._rest_since = now
            self._next_scan = now + SCAN_AFTER_S
        if self._scan_until is not None:
            if now < self._scan_until:
                return GazeDecision("scan", reason="slow look around")
            self._scan_until = None
            self._next_scan = now + self.rng.uniform(*SCAN_GAP_S)
        if self._next_scan is not None and now >= self._next_scan and reason != "busy":
            self._scan_until = now + SCAN_LENGTH_S
            return GazeDecision("scan", reason="slow look around")
        return GazeDecision("rest", reason=reason)
