"""Do the neck motors move? Roll the head and see whether the picture turns.

A motor that reports no fault can still not move. The camera is an independent witness: after a head roll the picture around
its center has turned by about the same angle. The turn is measured by unrolling a ring of each gray frame into angle and
radius and finding the shift that matches best. A blank or unmatched view decides nothing. Numbers are UNMEASURED defaults.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    import numpy as np
    import numpy.typing as npt
else:
    from maipai_bot_host.lazy_numpy import np

ROLL_RAD = 0.25
MIN_SHARE = 0.5  # the picture must turn at least this share of the commanded roll
ANGLE_STEPS = 360
RADII = 32
MIN_TEXTURE = 3.0  # gray levels of standard deviation; a blank wall has less
MIN_MATCH = 0.4


def _ring(frame: npt.NDArray[np.float64]) -> npt.NDArray[np.float64]:
    height, width = frame.shape
    angle = np.linspace(0.0, 2 * math.pi, ANGLE_STEPS, endpoint=False)
    radius = np.linspace(0.2, 0.95, RADII) * (min(height, width) / 2 - 1)
    x = np.rint((width - 1) / 2 + np.outer(radius, np.cos(angle))).astype(int)
    y = np.rint((height - 1) / 2 + np.outer(radius, np.sin(angle))).astype(int)
    ring = frame[y, x]
    return ring - ring.mean(axis=1, keepdims=True)


def image_rotation(before: npt.ArrayLike, after: npt.ArrayLike) -> float | None:
    """How far the second gray frame is turned from the first, in radians, or None when the view cannot say."""
    first, second = np.asarray(before, dtype=np.float64), np.asarray(after, dtype=np.float64)
    if first.std() < MIN_TEXTURE or second.std() < MIN_TEXTURE:
        return None
    a, b = _ring(first), _ring(second)
    scale = float(np.linalg.norm(a) * np.linalg.norm(b))
    if scale <= 0.0:
        return None
    match = np.fft.irfft((np.conj(np.fft.rfft(a)) * np.fft.rfft(b)).sum(axis=0), n=ANGLE_STEPS) / scale
    best = int(np.argmax(match))
    if match[best] < MIN_MATCH:
        return None
    steps = best - ANGLE_STEPS if best > ANGLE_STEPS // 2 else best
    return steps * 2 * math.pi / ANGLE_STEPS


@dataclass(frozen=True)
class SelfTestResult:
    status: str  # ok, fault or unknown
    turned_rad: float | None
    message: str


def camera_self_test(
    roll_to: Callable[[float], None], grab: Callable[[], npt.ArrayLike | None], *, roll_rad: float = ROLL_RAD
) -> SelfTestResult:
    """``roll_to`` moves the head and returns once it has settled; ``grab`` gives one gray frame. The head is put back."""
    before = grab()
    try:
        roll_to(roll_rad)
        after = grab()
    finally:
        roll_to(0.0)
    turned = None if before is None or after is None else image_rotation(before, after)
    if turned is None:
        return SelfTestResult("unknown", None, "The camera view is too plain to check the neck. Point me at a busier view and try again.")
    if abs(turned) < MIN_SHARE * abs(roll_rad):
        return SelfTestResult("fault", turned, "My head did not turn when told to. Turn me off and on again, then run the check again.")
    return SelfTestResult("ok", turned, "My head turns as told.")
