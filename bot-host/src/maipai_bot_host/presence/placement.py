"""Where a bot stands, as a guess with a confidence: on something low (the floor, a low step), on something raised (a table,
a shelf), or unknown.

A bot has no height sensor. What it has is how far above its camera people's faces appear once it has been set down: from the
floor every face is well above it, from a table a seated face is about level. The body supplies one number per face it sees,
the elevation of that face above the camera's level line in degrees (head pitch plus where the face sits in the picture); this
module turns a handful of them into a ``Placement``. Angles in between say nothing, and then the answer is unknown: a bot
never states what it cannot tell.

The estimate belongs to one placement. ``lifted()`` forgets it, so a bot that is picked up and put somewhere else starts again
from unknown. Pure: no clock of its own, no I/O. Capability: ``placement``.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from statistics import median
from typing import Literal

Surface = Literal["low", "raised", "unknown"]
SURFACES: tuple[str, ...] = ("low", "raised", "unknown")

MIN_SAMPLES = 4
"""Faces must be seen this many times, at least ``SAMPLE_GAP_S`` apart, before anything is said."""
SAMPLE_GAP_S = 2.0
KEEP = 40
"""From the floor a seated face 3 m away is about 18 degrees up and a standing one 1.5 m away about 42; from a table a seated
face is 4 to 8 degrees up and a standing one 12 to 23. Between ``RAISED_BELOW_DEG`` and ``LOW_ABOVE_DEG`` the two overlap."""
LOW_ABOVE_DEG = 28.0
SURE_LOW_DEG = 35.0
RAISED_BELOW_DEG = 10.0
SURE_RAISED_DEG = 2.0
"""The estimate is never certain: it is one camera and a rule of thumb."""
MAX_CONFIDENCE = 0.8


@dataclass(frozen=True)
class Placement:
    """The record a bot gives its hub. ``confidence`` is 0 for unknown, at most ``MAX_CONFIDENCE`` otherwise."""

    surface: Surface = "unknown"
    confidence: float = 0.0
    samples: int = 0

    @property
    def known(self) -> bool:
        return self.surface != "unknown"

    def as_record(self) -> dict[str, object]:
        return {"surface": self.surface, "confidence": round(self.confidence, 2), "samples": self.samples}

    def as_query(self) -> str:
        """The record as query parameters for a call that already goes to the hub ("" when unknown: nothing is claimed)."""
        if not self.known:
            return ""
        return f"placement={self.surface}&placement_confidence={self.confidence:.2f}"


UNKNOWN = Placement()


def parse(surface: object, confidence: object) -> Placement:
    """A record from the wire. Anything malformed is unknown."""
    try:
        value = float(confidence)  # type: ignore[arg-type]
    except (TypeError, ValueError):
        return UNKNOWN
    if surface not in ("low", "raised") or not 0.0 < value <= 1.0:
        return UNKNOWN
    return Placement(surface, min(value, MAX_CONFIDENCE))  # type: ignore[arg-type]


def judge(elevations_deg: list[float]) -> Placement:
    """The placement a list of face elevations supports (degrees above the camera's level line; below is negative)."""
    count = len(elevations_deg)
    if count < MIN_SAMPLES:
        return Placement(samples=count)
    middle = median(elevations_deg)
    if middle >= LOW_ABOVE_DEG:
        agree = sum(1 for value in elevations_deg if value >= LOW_ABOVE_DEG) / count
        base = MAX_CONFIDENCE if middle >= SURE_LOW_DEG else 0.6
        return Placement("low", round(base * agree, 2), count) if agree >= 0.75 else Placement(samples=count)
    if middle <= RAISED_BELOW_DEG:
        agree = sum(1 for value in elevations_deg if value <= RAISED_BELOW_DEG) / count
        base = MAX_CONFIDENCE if middle <= SURE_RAISED_DEG else 0.6
        return Placement("raised", round(base * agree, 2), count) if agree >= 0.75 else Placement(samples=count)
    return Placement(samples=count)


class PlacementEstimator:
    """Collects face elevations for the placement the bot is in now. One instance per body."""

    def __init__(self) -> None:
        self._elevations: list[float] = []
        self._last_at: float | None = None

    def lifted(self) -> None:
        """The bot is in someone's hands: whatever it knew about where it stood is over."""
        self._elevations = []
        self._last_at = None

    def saw_face(self, now: float, elevation_deg: float) -> None:
        """One face, ``elevation_deg`` above the camera's level line. Looks closer together than ``SAMPLE_GAP_S`` count once."""
        if not -90.0 <= elevation_deg <= 90.0:
            return
        if self._last_at is not None and now - self._last_at < SAMPLE_GAP_S:
            return
        self._last_at = now
        self._elevations = [*self._elevations, float(elevation_deg)][-KEEP:]

    def placement(self) -> Placement:
        return judge(self._elevations)


def face_elevation_deg(head_up_deg: float, face_y: float, tan_half_vertical_fov: float) -> float:
    """Elevation of a face above the camera's level line: the head's own upward tilt plus where the face sits in the picture.

    ``face_y`` runs from -1 at the top edge to 1 at the bottom edge, as face trackers report it. ``tan_half_vertical_fov`` is
    the camera's own number (half the picture height over the focal length, both in pixels)."""
    return head_up_deg + math.degrees(math.atan(-face_y * tan_half_vertical_fov))
