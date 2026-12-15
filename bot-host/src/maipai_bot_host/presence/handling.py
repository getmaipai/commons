"""MOVE-HANDLE-01: posture, fast movement, fallen and the motors, read from the IMU.

The sensor may sit in a moving head; ``to_body_frame`` takes the head pose out so the
body reads as level when it is level. ``HandlingMonitor`` then turns each reading into
a ``HandlingReport``: what posture the body is in, whether it fell, whether it is being
moved fast, and whether the motors should be on. No robot SDK, no I/O.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from enum import StrEnum

from maipai_bot_host.hal.seam import ImuReading

from .motion_state import GRAVITY_M_S2, MotionState, MotionStateMachine, is_moving

Vector = tuple[float, ...]
Matrix = tuple[Vector, ...]

# Posture bands and hold time. UNMEASURED design defaults pending a physical run on the unit.
UPRIGHT_TILT_DEG = 45.0
UPSIDE_DOWN_TILT_DEG = 135.0
POSTURE_GRAVITY_MIN_M_S2 = 7.8
POSTURE_GRAVITY_MAX_M_S2 = 11.8
POSTURE_HOLD_S = 0.5

# Fast movement: rotation or acceleration past these counts, on two consecutive readings.
FAST_GYRO_RAD_S = 2.5
FAST_ACCELERATION_DEVIATION_M_S2 = 5.0
FAST_HOLD_S = 1.0

# Not upright and not moving for this long is a fall.
FALLEN_AFTER_S = 2.0

# Ask for help again this often while still fallen.
HELP_REPEAT_S = 60.0


class Posture(StrEnum):
    UPRIGHT = "upright"
    ON_LEFT_SIDE = "on_left_side"
    ON_RIGHT_SIDE = "on_right_side"
    FACE_DOWN = "face_down"
    ON_BACK = "on_back"
    UPSIDE_DOWN = "upside_down"


def _rotation(rpy: Vector) -> Matrix:
    """R = Rz(yaw) Ry(pitch) Rx(roll), as rows."""
    roll, pitch, yaw = rpy
    cr, sr = math.cos(roll), math.sin(roll)
    cp, sp = math.cos(pitch), math.sin(pitch)
    cy, sy = math.cos(yaw), math.sin(yaw)
    return (
        (cy * cp, cy * sp * sr - sy * cr, cy * sp * cr + sy * sr),
        (sy * cp, sy * sp * sr + cy * cr, sy * sp * cr - cy * sr),
        (-sp, cp * sr, cp * cr),
    )


def _apply(m: Matrix, v: Vector) -> Vector:
    return tuple(sum(m[r][i] * v[i] for i in range(3)) for r in range(3))


def _turn_rate(before: Matrix, after: Matrix, dt_s: float) -> Vector:
    """The head's angular velocity in the body frame between two poses."""
    d = tuple(tuple(sum(after[r][i] * before[c][i] for i in range(3)) for c in range(3)) for r in range(3))
    angle = math.acos(max(-1.0, min(1.0, (d[0][0] + d[1][1] + d[2][2] - 1.0) / 2.0)))
    if angle < 1e-9:
        return (0.0, 0.0, 0.0)
    scale = angle / (2.0 * math.sin(angle) * dt_s)
    return ((d[2][1] - d[1][2]) * scale, (d[0][2] - d[2][0]) * scale, (d[1][0] - d[0][1]) * scale)


def to_body_frame(
    reading: ImuReading,
    head_rpy: Vector,
    previous_rpy: Vector | None = None,
    dt_s: float = 0.0,
) -> ImuReading:
    """A head-mounted sensor's reading as the body would read it: the head's pose and its own turning taken out.

    The quaternion only carries the body's tilt, which is all ``safety.is_tipped`` reads.
    """
    now = _rotation(head_rpy)
    accel = _apply(now, reading.accelerometer)
    gyro = _apply(now, reading.gyroscope)
    if previous_rpy is not None and dt_s > 0.0:
        head = _turn_rate(_rotation(previous_rpy), now, dt_s)
        gyro = tuple(g - h for g, h in zip(gyro, head))
    magnitude = _norm(accel)
    tilt = math.acos(max(-1.0, min(1.0, accel[2] / magnitude))) if magnitude > 0.0 else 0.0
    return ImuReading(
        accelerometer=accel,
        gyroscope=gyro,
        quaternion=(math.cos(tilt / 2.0), math.sin(tilt / 2.0), 0.0, 0.0),
        temperature_c=reading.temperature_c,
    )


def _norm(v: Vector) -> float:
    return math.sqrt(sum(c * c for c in v))


def _posture_of(accel: Vector) -> Posture:
    ax, ay, az = accel
    tilt = math.degrees(math.acos(max(-1.0, min(1.0, az / _norm(accel)))))
    if tilt < UPRIGHT_TILT_DEG:
        return Posture.UPRIGHT
    if tilt > UPSIDE_DOWN_TILT_DEG:
        return Posture.UPSIDE_DOWN
    if abs(ax) >= abs(ay):
        return Posture.FACE_DOWN if ax < 0.0 else Posture.ON_BACK
    return Posture.ON_LEFT_SIDE if ay < 0.0 else Posture.ON_RIGHT_SIDE


@dataclass(frozen=True)
class HandlingReport:
    motion: MotionState = MotionState.RESTING
    posture: Posture = Posture.UPRIGHT
    moving_fast: bool = False
    holding: bool = False
    fallen: bool = False
    motors_on: bool = True
    ask_for_help: bool = False


class HandlingMonitor:
    """Feed it each IMU reading with a monotonic time in seconds, and the head pose if the sensor is in the head."""

    def __init__(self) -> None:
        self._machine = MotionStateMachine()
        self._report = HandlingReport()
        self._posture = Posture.UPRIGHT
        self._candidate = Posture.UPRIGHT
        self._candidate_since = 0.0
        self._last_rpy: Vector | None = None
        self._last_time: float | None = None
        self._fast_streak = 0
        self._fast_until = -math.inf
        self._lying_since: float | None = None
        self._fallen = False
        self._next_help_s = 0.0

    def update(self, reading: ImuReading | None, now_s: float, head_rpy: Vector | None = None) -> HandlingReport:
        if reading is None:
            return replace(self._report, ask_for_help=False)
        if head_rpy is not None:
            dt_s = 0.0 if self._last_time is None else now_s - self._last_time
            reading = to_body_frame(reading, head_rpy, self._last_rpy, dt_s)
        self._last_rpy, self._last_time = head_rpy, now_s

        motion = self._machine.update(reading, now_s)
        posture = self._update_posture(reading.accelerometer, now_s)
        moving_fast = self._update_fast(reading, now_s)
        fallen = self._update_fallen(posture, is_moving(reading), now_s)
        ask_for_help = fallen and now_s >= self._next_help_s
        if ask_for_help:
            self._next_help_s = now_s + HELP_REPEAT_S
        holding = self._machine.holding
        motors_on = not (holding or fallen or moving_fast or posture is not Posture.UPRIGHT or motion is MotionState.FREEFALL)
        self._report = HandlingReport(motion, posture, moving_fast, holding, fallen, motors_on, ask_for_help)
        return self._report

    def _update_posture(self, accel: Vector, now_s: float) -> Posture:
        if not POSTURE_GRAVITY_MIN_M_S2 <= _norm(accel) <= POSTURE_GRAVITY_MAX_M_S2:
            self._candidate = self._posture
            return self._posture
        seen = _posture_of(accel)
        if seen is not self._candidate:
            self._candidate, self._candidate_since = seen, now_s
        if now_s - self._candidate_since >= POSTURE_HOLD_S:
            self._posture = self._candidate
        return self._posture

    def _update_fast(self, reading: ImuReading, now_s: float) -> bool:
        fast = (
            _norm(reading.gyroscope) > FAST_GYRO_RAD_S
            or abs(_norm(reading.accelerometer) - GRAVITY_M_S2) > FAST_ACCELERATION_DEVIATION_M_S2
        )
        self._fast_streak = self._fast_streak + 1 if fast else 0
        if self._fast_streak >= 2:
            self._fast_until = now_s + FAST_HOLD_S
        return now_s <= self._fast_until

    def _update_fallen(self, posture: Posture, moving: bool, now_s: float) -> bool:
        if posture is Posture.UPRIGHT:
            self._lying_since, self._fallen, self._next_help_s = None, False, 0.0
        elif not self._fallen:
            if moving:
                self._lying_since = None
            elif self._lying_since is None:
                self._lying_since = now_s
            elif now_s - self._lying_since >= FALLEN_AFTER_S:
                self._fallen = True
        return self._fallen
