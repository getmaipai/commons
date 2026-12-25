"""Light-adaptive brightness: how bright a bot's lights (eyes, screen) should be for the room, read from its camera sensor.

Shared by every bot with the ``ambient_light`` capability. A dark room makes the camera use a long exposure and a high gain, so
the exposure value (EV) rises; the rule maps EV to a share of full brightness along measured points. The bot implements one seam,
``AmbientSeam.read_exposure()``, returning (exposure, analogue_gain_code) or None when it cannot read.
"""

from __future__ import annotations

import math
from typing import Protocol

# (EV, brightness) points, measured on the Reachy Mini camera 2026-12-09: ceiling light on 14.7, lights off 15.8 (the sensor's limit).
POINTS = ((12.0, 0.87), (14.7, 0.60), (15.4, 0.35), (15.8, 0.15))


class AmbientSeam(Protocol):
    def read_exposure(self) -> tuple[int, int] | None:
        """(exposure, analogue_gain_code) from the camera sensor, or None when it cannot be read."""


def exposure_value(exposure: int, gain_code: int) -> float:
    gain = 1024.0 / max(1, 1024 - gain_code)
    return math.log2(max(1.0, exposure * gain))


def brightness_for(ev: float, points=POINTS) -> float:
    """Brightness 0..1 for this exposure value, straight lines between the points, flat outside them."""
    if ev <= points[0][0]:
        return points[0][1]
    if ev >= points[-1][0]:
        return points[-1][1]
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        if x0 <= ev <= x1:
            return y0 + (y1 - y0) * (ev - x0) / (x1 - x0)
    return points[-1][1]


def room_level(seam: AmbientSeam, points=POINTS) -> tuple[float | None, float | None]:
    """(intensity scale, EV) for the room, the scale being 1.0 in a bright room, or (None, None) when the seam cannot read."""
    try:
        got = seam.read_exposure()
        if got is None:
            return None, None
        ev = exposure_value(int(got[0]), int(got[1]))
    except Exception:
        return None, None
    return brightness_for(ev, points) / points[0][1], round(ev, 1)
