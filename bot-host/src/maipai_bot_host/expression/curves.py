"""Move curves for a body that turns or tilts: rest to rest, no jump in speed or acceleration anywhere.

Pure arithmetic (degrees in, degrees out), shared by every bot with the ``motion`` capability. ``min_jerk`` is the classic ramp;
``glide`` ramps up for the first ``RAMP`` of the time, cruises, and ramps down (a pure minimum-jerk curve peaks at 1.875 times its
average speed, which made short turns too slow). ``glide_seconds`` times a move so its peak speed and acceleration stay under the
limits the bot passes in, so a planned move never reaches the bot's own motion governor. ``carried`` sets off at a given speed, for
a new target while the body is already moving that way.
"""

from __future__ import annotations

import math

RAMP = 0.3  # a move spends this share of its time speeding up, the same slowing down, and cruises between


def min_jerk(s: float) -> float:
    """Progress 0..1 at fraction s: starts and ends at rest with no jump in acceleration. Peaks at 1.875 times the average speed."""
    s = max(0.0, min(1.0, s))
    return s**3 * (10.0 - 15.0 * s + 6.0 * s * s)


GLIDE_PEAK = 1.0 / (1.0 - RAMP)  # a glide's fastest speed, as a multiple of its average
GLIDE_ACCEL = GLIDE_PEAK * 1.875 / RAMP  # and its hardest acceleration, as a multiple of distance over time squared


def _ramp_area(x: float) -> float:
    """The distance covered along a minimum-jerk speed ramp, up to fraction x of it (0.5 at x = 1)."""
    return x**6 - 3.0 * x**5 + 2.5 * x**4


def glide(s: float) -> float:
    """Progress 0..1 at fraction s of a move from rest to rest: a smooth ramp up, a steady cruise, a smooth ramp down."""
    s = max(0.0, min(1.0, s))
    if s < RAMP:
        return GLIDE_PEAK * RAMP * _ramp_area(s / RAMP)
    if s > 1.0 - RAMP:
        return 1.0 - GLIDE_PEAK * RAMP * _ramp_area((1.0 - s) / RAMP)
    return GLIDE_PEAK * (s - RAMP / 2.0)


def glide_speed(s: float) -> float:
    """The slope of glide: speed as a multiple of the average speed."""
    s = max(0.0, min(1.0, s))
    x = min(1.0, s / RAMP, (1.0 - s) / RAMP)
    return GLIDE_PEAK * min_jerk(x)


def glide_seconds(degrees: float, peak: float, accel: float) -> float:
    """The shortest glide over this many degrees that stays under ``peak`` degrees a second and ``accel`` degrees a second squared."""
    degrees = abs(degrees)
    return max(GLIDE_PEAK * degrees / peak, math.sqrt(GLIDE_ACCEL * degrees / accel))


def carried(s: float, m0: float = 0.0) -> float:
    """Like min_jerk, but setting off at m0 times the average speed (a new target while the body is already moving that way)."""
    s = max(0.0, min(1.0, s))
    return m0 * s + (10.0 - 6.0 * m0) * s**3 + (8.0 * m0 - 15.0) * s**4 + (6.0 - 3.0 * m0) * s**5


def carried_speed(s: float, m0: float = 0.0) -> float:
    """The slope of carried: speed as a multiple of the average speed."""
    s = max(0.0, min(1.0, s))
    return m0 + 3.0 * (10.0 - 6.0 * m0) * s**2 + 4.0 * (8.0 * m0 - 15.0) * s**3 + 5.0 * (6.0 - 3.0 * m0) * s**4
