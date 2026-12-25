"""The first sign of a hand on the body, long before the full lift detector (presence/handling.py) can say held.

``SIGN_READINGS`` readings in a row that the body's own head move cannot make: the acceleration this far from one g, the same way
each time, or (with the head still and no sound playing) the body turning this fast. While the body moves itself only the
acceleration counts, and while a sound plays the acceleration must be ``LOUD_FACTOR`` times larger and the gyroscope is not asked.
Pure arithmetic over readings with ``accelerometer`` and ``gyroscope`` (x, y, z in m/s2 and rad/s): any body's IMU reading fits.
"""

from __future__ import annotations

import math
from typing import Any

SIGN_ACCEL_M_S2 = 1.0  # the first sign of a lift: the acceleration this far from 1 g, the same way each time...
SIGN_GYRO_RAD_S = 0.4  # ...or, with the head still, the body turning this fast...
SIGN_READINGS = 3  # ...on this many readings in a row (0.1 s at 30 a second). One bump or a shaking speaker never makes three one way
LOUD_FACTOR = 1.5  # while a sound plays the acceleration must be this much larger, and the gyroscope is not asked
GRAVITY_M_S2 = 9.81


class FirstSign:
    """Counts readings that look like a hand; ``update`` answers True once there are ``SIGN_READINGS`` in a row."""

    def __init__(self) -> None:
        self.n = 0
        self.side = 0

    def update(self, reading: Any, own: bool, loud: bool = False) -> bool:
        if reading is None:
            self.n, self.side = 0, 0
            return False
        scale = LOUD_FACTOR if loud else 1.0
        off = math.sqrt(sum(a * a for a in reading.accelerometer)) - GRAVITY_M_S2
        side = (off > 0) - (off < 0) if abs(off) > SIGN_ACCEL_M_S2 * scale else 0
        turning = not own and not loud and math.sqrt(sum(g * g for g in reading.gyroscope)) > SIGN_GYRO_RAD_S
        if side and self.side and side != self.side and not turning:
            self.n, self.side = 1, side  # it swung the other way: a shake, start counting again
        elif side or turning:
            self.n, self.side = self.n + 1, side or self.side
        else:
            self.n, self.side = 0, 0
        return self.n >= SIGN_READINGS
