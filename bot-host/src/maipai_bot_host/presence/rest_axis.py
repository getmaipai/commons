"""P80: where down is for this body right now, and what counts as a pick-up measured from there.

``motion_state`` decides a lift from proper acceleration measured against a fixed 1 g and a
fixed rotation rate, so it knows nothing about how the body happens to be sitting. A body on
a shelf tilted well away from level carries that tilt as its own rest, and every later reading
has to be judged against that rest rather than against the world's vertical.

``RestAxis`` keeps a running average of the accelerometer taken only while the body is
quiet, which is its learned rest direction. Once enough quiet time has gone by the rest is
trusted, and a reading whose vector sits further from that rest than ``LIFT_DEVIATION_M_S2``
for at least ``LIFT_HOLD_S`` reads as a lift. Put the body somewhere new and the rest drifts
toward the new spot over a couple of seconds; put it back on the same shelf and it stays.

No robot SDK, no I/O. Feed it readings with a monotonic time in seconds.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from maipai_bot_host.hal.seam import ImuReading

Vector = tuple[float, float, float]

# UNMEASURED design defaults pending a physical run on the unit.
GRAVITY_M_S2 = 9.81

# Quieter than this on the gyro counts as still, and still readings are the only ones allowed to move the rest.
STILL_GYRO_RAD_S = 0.25

# This much still time before the learned rest is trusted at all.
SETTLE_S = 0.5

# Each still sample moves the rest this fraction of the way toward itself. Smaller means slower to follow a new spot.
REST_MEMORY = 8

# How far the accelerometer may sit from the learned rest before the body counts as being lifted.
LIFT_DEVIATION_M_S2 = 1.2

# ... and for how long.
LIFT_HOLD_S = 0.3

# A reading off the learned rest must stay still this long before it becomes the new rest, so a steady hand is not learned at once.
RELEARN_S = 3.0


@dataclass(frozen=True)
class LiftReport:
    """What the learned rest says about one reading."""

    learned: bool = False
    rest_direction: Vector | None = None
    tilt_from_rest_deg: float = 0.0
    deviation_m_s2: float = 0.0
    lifting: bool = False


def _norm(v: Vector) -> float:
    return math.sqrt(sum(c * c for c in v))


def _angle_deg(a: Vector, b: Vector) -> float:
    na, nb = _norm(a), _norm(b)
    if na <= 0.0 or nb <= 0.0:
        return 0.0
    cosine = sum(x * y for x, y in zip(a, b)) / (na * nb)
    return math.degrees(math.acos(max(-1.0, min(1.0, cosine))))


class RestAxis:
    """Feed it each IMU reading with a monotonic time in seconds."""

    def __init__(self) -> None:
        self._rest: Vector | None = None
        self._still_s = 0.0
        self._settled = False
        self._lift_since: float | None = None
        self._last_time: float | None = None
        self._report = LiftReport()
        self._off_still_s = 0.0

    @property
    def learned(self) -> bool:
        """True once enough still time has gone by for the rest direction to mean something."""
        return self._rest is not None and self._settled

    @property
    def rest_direction(self) -> Vector | None:
        """The learned rest as an accelerometer vector, or None before the first still reading."""
        return self._rest

    def reset(self) -> None:
        """Forget the rest and start again, for example after the body has been carried to another room."""
        self.__init__()

    def observe(self, reading: ImuReading | None, now_s: float) -> LiftReport:
        """One reading in, what the learned rest says about it out. A missing reading changes nothing."""
        if reading is None:
            return self._report
        dt = 0.0 if self._last_time is None else max(0.0, now_s - self._last_time)
        self._last_time = now_s

        accel = tuple(float(c) for c in reading.accelerometer)
        if _norm(reading.gyroscope) <= STILL_GYRO_RAD_S:
            self._still_s += dt
            off = self.learned and _norm(tuple(new - old for new, old in zip(accel, self._rest))) > LIFT_DEVIATION_M_S2
            self._off_still_s = self._off_still_s + dt if off else 0.0
            if not off or self._off_still_s >= RELEARN_S:
                self._rest = accel if self._rest is None else tuple(old + (new - old) / REST_MEMORY for old, new in zip(self._rest, accel))
            self._settled = self._settled or self._still_s >= SETTLE_S
        else:
            self._off_still_s = 0.0

        rest = self._rest
        deviation = 0.0 if rest is None else _norm(tuple(new - old for new, old in zip(accel, rest)))
        tilt = 0.0 if rest is None else _angle_deg(accel, rest)
        lifting = self._lifting(deviation, now_s)
        self._report = LiftReport(self.learned, rest, tilt, deviation, lifting)
        return self._report

    def _lifting(self, deviation: float, now_s: float) -> bool:
        if not self.learned or deviation <= LIFT_DEVIATION_M_S2:
            self._lift_since = None
            return False
        if self._lift_since is None:
            self._lift_since = now_s
        return now_s - self._lift_since >= LIFT_HOLD_S
