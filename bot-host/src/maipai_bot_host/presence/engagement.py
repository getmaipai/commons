"""How much one person is holding the robot's attention right now, counted from the frames themselves.

Pure and clock injected: it decides only, the body renders. Every tracked face is matched to a person it has seen
before by how close it sits to where that person was, and each match earns a share of the score from two things: how
squarely the head points at the robot, and how large the face is (the stand-in for distance, since no depth is read).
The share is averaged over the last few seconds of frames, so someone who stands facing the robot for three seconds
scores well above someone crossing the room, and a blink or a dropped frame does not wipe the run. Nothing here names
a person: keys are positional. Every number is a design default, UNMEASURED until a robot run.
"""

from __future__ import annotations

from collections import deque
from dataclasses import dataclass

from maipai_bot_host.presence.mutual_gaze import ENTER_PITCH_DEG, ENTER_YAW_DEG, SAME_FACE_DISTANCE, FacingFace
from maipai_bot_host.presence.stare_wake import MIN_SIZE

WINDOW_S = 3.0  # the running score averages this much frame history
GAP_CAP_S = 0.5  # one reading carries this far; a longer gap is a departure, not a slow frame
FORGET_S = 20.0  # a person unseen this long leaves the standings
NEAR_SIZE = 0.3  # face width as a share of the picture reads as arm's length; smaller is farther away


@dataclass(frozen=True)
class Standing:
    """One person's place in the room: ``score`` runs 0 to 1, ``held_s`` is how long they have been in view."""

    key: str
    score: float
    facing: bool
    near: bool
    held_s: float


@dataclass
class _Person:
    key: str
    first_seen: float
    last_seen: float
    x: float
    facing: bool
    near: bool
    samples: deque[tuple[float, float]]  # (time, share earned by that frame), oldest first


def _share(value: float, low: float, high: float) -> float:
    """Where ``value`` sits between ``low`` (nothing earned) and ``high`` (all of it), clipped to 0 to 1."""
    if high <= low:
        return 1.0 if value >= high else 0.0
    return min(1.0, max(0.0, (value - low) / (high - low)))


def _turn_share(angle_deg: float, full_deg: float) -> float:
    """1 while the head is within ``full_deg`` of straight on, fading to nothing at twice that."""
    return _share(-abs(angle_deg), -2.0 * full_deg, -full_deg)


def _frame(face: FacingFace) -> tuple[float, bool, bool]:
    """The share one frame earns, plus whether it counts as facing and as close."""
    facing = abs(face.yaw_deg) <= ENTER_YAW_DEG and abs(face.pitch_deg) <= ENTER_PITCH_DEG
    near = face.size >= NEAR_SIZE
    share = min(_turn_share(face.yaw_deg, ENTER_YAW_DEG), _turn_share(face.pitch_deg, ENTER_PITCH_DEG)) * _share(
        face.size, MIN_SIZE, NEAR_SIZE
    )
    return share, facing, near


class EngagementScores:
    """A running score per person, fed every tick with the faces the tracker has."""

    def __init__(self) -> None:
        self._people: dict[str, _Person] = {}
        self._next = 1

    def reset(self) -> None:
        self._people.clear()
        self._next = 1

    def update(self, now: float, faces) -> tuple[Standing, ...]:
        """Match this tick's faces to people already counted and return the standings, best first."""
        live = {k: p for k, p in self._people.items() if now - p.last_seen <= FORGET_S}
        taken: set[str] = set()
        for face in sorted(faces, key=lambda f: -f.size):
            key = self._match(now, face, live, taken)
            taken.add(key)
            person = live[key]
            if now - person.last_seen > GAP_CAP_S:
                person.first_seen = now  # they went away and came back: this is a new run
            share, facing, near = _frame(face)
            person.samples.append((now, share))
            person.last_seen, person.x, person.facing, person.near = now, face.x, facing, near
        for person in live.values():
            while person.samples and person.samples[0][0] < now - WINDOW_S:
                person.samples.popleft()
        self._people = live
        rows = [self._standing(p, now) for p in live.values()]
        return tuple(sorted(rows, key=lambda row: (-row.score, row.key)))

    def score_of(self, key: str, now: float) -> float:
        """That person's score right now, or 0 when they are not in the standings."""
        person = self._people.get(key)
        return 0.0 if person is None else self._running(person, now)

    def _match(self, now: float, face: FacingFace, live: dict[str, _Person], taken: set[str]) -> str:
        near = [p for k, p in live.items() if k not in taken and abs(p.x - face.x) <= SAME_FACE_DISTANCE]
        if near:
            return min(near, key=lambda p: abs(p.x - face.x)).key
        key = f"p{self._next}"
        self._next += 1
        live[key] = _Person(key=key, first_seen=now, last_seen=now, x=face.x, facing=False, near=False, samples=deque())
        return key

    @staticmethod
    def _running(person: _Person, now: float) -> float:
        """The mean share earned over the window: each reading carries its share until the next one."""
        start = now - WINDOW_S
        area = 0.0
        prev_t = None
        prev_share = None
        for t, share in person.samples:
            if t < start:
                continue
            if prev_t is not None:
                area += prev_share * min(t - prev_t, GAP_CAP_S)
            prev_t, prev_share = t, share
        if prev_t is not None:
            area += prev_share * min(max(0.0, now - prev_t), GAP_CAP_S)
        return min(1.0, max(0.0, area) / WINDOW_S)

    @staticmethod
    def _standing(person: _Person, now: float) -> Standing:
        return Standing(
            key=person.key,
            score=round(EngagementScores._running(person, now), 4),
            facing=person.facing,
            near=person.near,
            held_s=round(max(0.0, now - person.first_seen), 2),
        )
