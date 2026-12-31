"""Which face in a room belongs to the voice, weighed by how well the two directions agree.

The microphone array says where speech came from; the camera sees every face and where each one sits in the picture.
Each face earns a share of the link from how close its direction sits to the voice bearing, however many faces are in view,
and only agreement repeated across readings keeps the link at all.
A single reading can be noise, so one voice sample alone links nothing; two samples that both point at the same face make the
link. A face too far off to matter never competes. Pure and clock injected: it decides only, the body renders.
"""

from __future__ import annotations

from dataclasses import dataclass

# A face this close to the voice bearing earns the full directional share; farther away the share falls off linearly.
AGREE_DEG = 30.0
# The voice has to repeat itself this often before any link is made.
TWO_READINGS = 2
# Readings older than this no longer count toward the link.
WINDOW_S = 5.0


@dataclass(frozen=True)
class FaceSpot:
    """One face seen now: where it sits in degrees from the body's front, positive to the left."""

    id: str
    bearing_deg: float


@dataclass(frozen=True)
class Tie:
    """The standing between one voice and the faces in view, strongest first."""

    face_id: str | None
    weight: float


def _share(off_deg: float) -> float:
    if off_deg >= AGREE_DEG:
        return 0.0
    return 1.0 - off_deg / AGREE_DEG


class VoiceFaceTie:
    """Weighs faces against a voice by direction agreement, reading by reading."""

    def __init__(self) -> None:
        self._readings: list[tuple[float, float]] = []  # (time, voice bearing in degrees), newest last

    def hear(self, now: float, voice_bearing_deg: float) -> None:
        """One voice sample with a direction."""
        self._readings.append((now, voice_bearing_deg))
        self._readings = [(t, b) for t, b in self._readings if now - t <= WINDOW_S]

    def tie(self, now: float, faces: tuple[FaceSpot, ...] | list[FaceSpot]) -> Tie:
        """The weighted link between the recent voice and the faces now in view."""
        fresh = [(t, b) for t, b in self._readings if now - t <= WINDOW_S]
        self._readings = fresh
        if len(fresh) < TWO_READINGS or not faces:
            return Tie(None, 0.0)
        best: Tie | None = None
        for face in faces:
            shares = [_share(abs(_wrap_deg(face.bearing_deg - voice_deg))) for _, voice_deg in fresh]
            weight = sum(shares) / len(fresh)
            if sum(share > 0.0 for share in shares) >= TWO_READINGS and (best is None or weight > best.weight):
                best = Tie(face.id, weight)
        return best if best is not None else Tie(None, 0.0)


def _wrap_deg(delta: float) -> float:
    return (delta + 180.0) % 360.0 - 180.0
