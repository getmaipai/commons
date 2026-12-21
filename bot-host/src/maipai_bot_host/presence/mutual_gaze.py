"""HUM-96: notice someone facing the robot, look back, and acknowledge once.

"Facing" is head direction from the HUM-80 ``head_pose`` of the tracked faces,
not eye tracking: a person can face the robot while looking past it. Pure and
clock injected; it decides only, the body renders. A look must be held for a
moment (with hysteresis), earns at most one acknowledgment per episode with a
long cooldown, and is not a stare: the robot glances away and comes back. With
several people facing it, one is picked and kept. Every number is a design
default, UNMEASURED until a robot run.
"""

from __future__ import annotations

import random
from collections.abc import Sequence
from dataclasses import dataclass

# Head pose, degrees. Entering is stricter than staying (hysteresis); pitch is wide
# because the robot usually sits below a person's face.
ENTER_YAW_DEG = 15.0
ENTER_PITCH_DEG = 20.0
STAY_YAW_DEG = 25.0
STAY_PITCH_DEG = 30.0
SUSTAIN_S = 0.7
RELEASE_S = 0.6  # not facing this long ends the episode; shorter is detector flicker
ACK_COOLDOWN_S = 90.0
HOLD_S = (4.0, 8.0)  # look this long, then glance away
AWAY_S = 1.5
SAME_FACE_DISTANCE = 0.35  # frame units, the same face between two reads


@dataclass(frozen=True)
class FacingFace:
    """One tracked face with its head pose. ``x``/``y`` are centered frame coordinates (-1 to 1)."""

    x: float
    y: float
    yaw_deg: float
    pitch_deg: float
    size: float


@dataclass(frozen=True)
class MutualState:
    """``target`` is the person to look at (None: nobody); ``away`` is a brief glance aside."""

    target: FacingFace | None = None
    away: bool = False
    acknowledge: str | None = None  # "nod" or "tilt", once per episode


def _facing(face: FacingFace, yaw: float, pitch: float) -> bool:
    return abs(face.yaw_deg) <= yaw and abs(face.pitch_deg) <= pitch


def _nearest(faces: Sequence[FacingFace], like: FacingFace) -> FacingFace | None:
    near = [f for f in faces if abs(f.x - like.x) <= SAME_FACE_DISTANCE]
    return min(near, key=lambda f: abs(f.x - like.x)) if near else None


class MutualGaze:
    def __init__(self, *, rng: random.Random | None = None, can_tilt: bool = True) -> None:
        self._rng = rng or random.Random()
        self._moves = ("nod", "tilt") if can_tilt else ("nod",)
        self._last_ack = float("-inf")
        self.reset()

    def reset(self) -> None:
        self._face: FacingFace | None = None
        self._since = 0.0
        self._seen = 0.0
        self._engaged = False
        self._phase_until = 0.0
        self._away = False

    def update(self, now: float, faces: Sequence[FacingFace], *, blocked: bool = False) -> MutualState:
        if self._face is not None:
            match = _nearest([f for f in faces if _facing(f, STAY_YAW_DEG, STAY_PITCH_DEG)], self._face)
            if match is not None:
                self._face, self._seen = match, now
            elif now - self._seen > RELEASE_S:
                self.reset()
        if self._face is None:
            fresh = [f for f in faces if _facing(f, ENTER_YAW_DEG, ENTER_PITCH_DEG)]
            if fresh:
                self._face = max(fresh, key=lambda f: f.size)
                self._since = self._seen = now
        if self._face is None or (not self._engaged and now - self._since < SUSTAIN_S):
            return MutualState()
        ack = None
        if not self._engaged:
            self._engaged = True
            self._phase_until = now + self._rng.uniform(*HOLD_S)
            if not blocked and now - self._last_ack >= ACK_COOLDOWN_S:
                ack = self._rng.choice(self._moves)
                self._last_ack = now
        elif now >= self._phase_until:
            self._away = not self._away
            self._phase_until = now + (AWAY_S if self._away else self._rng.uniform(*HOLD_S))
        return MutualState(self._face, self._away, ack)
