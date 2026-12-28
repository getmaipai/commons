"""HUM-95d: turn what the Stack's Look already reports into gaze candidates.

``LookResult.objects`` carry a label, a count, a score and (when known) a box. A
host hands them in with the head yaw the picture was taken at; each one with a box
becomes a ``SceneObject`` at a world bearing. An object with no box has no
bearing, so it is dropped: the robot never turns toward a guess. A sound bearing
or a shared look (HUM-82, HUM-85) is accepted only when something detected sits
near it, and then points at that thing, never at the empty direction.

Not reported by the Stack today, so supplied by the caller or left out: whether a
screen is playing and how engaging it is (``playing``), and a "family photo" (a
frame label only says picture or photo frame).
"""

from __future__ import annotations

import math

from maipai_bot_host.camera import DEFAULT_HFOV_DEG, hfov_rad
from maipai_bot_host.presence.gaze_interest import SceneObject

CAMERA_HFOV_RAD = math.radians(DEFAULT_HFOV_DEG)  # legacy default for callers that explicitly request the old constant

PET_LABELS = frozenset({"cat", "dog", "bird", "horse", "sheep", "cow", "bear"})
SCREEN_LABELS = frozenset({"tv", "laptop", "computer monitor", "monitor", "cell phone", "tablet", "computer"})
LIGHT_LABELS = frozenset({"lamp", "light", "chandelier", "candle", "fireplace"})
PAINTING_LABELS = frozenset({"picture frame", "painting", "picture", "poster", "frame", "mirror"})
FAMILY_PHOTO_LABELS = frozenset({"photo frame", "photo", "family photo", "photograph"})
MOVING_LABELS = frozenset({"sports ball", "frisbee", "kite", "teddy bear", "toy", "robot"})

NEAR_RAD = math.radians(20.0)  # a sound or look this close to a detected thing is about that thing
MOVED_RAD = math.radians(8.0)  # a world bearing that shifted this much between looks is movement
MOVED_WITHIN_S = 5.0
FORGET_S = 300.0


class LookFeed:
    """Remember detected things by world bearing and offer them as gaze candidates."""

    def __init__(self, *, hfov_rad: float | None = None) -> None:
        self._hfov = hfov_rad
        self._seen: dict[str, SceneObject] = {}

    def from_look(self, now: float, *, head_yaw: float, objects, playing: dict[str, float] | None = None) -> list[SceneObject]:
        """Candidates for one Look result. ``playing`` maps a label to how engaging what it shows is (0 to 1)."""
        out: list[SceneObject] = []
        for raw in objects:
            label = str(raw.get("label", "")).strip().lower()
            box = raw.get("box")
            kind = self._kind(label)
            if kind is None or not box or len(box) != 4:
                continue
            cx = box[0] + box[2] / 2.0  # the Stack's box is [x, y, width, height], all 0 to 1
            bearing = head_yaw - (cx - 0.5) * (self._hfov if self._hfov is not None else hfov_rad())
            prev = self._seen.get(label)
            moving = 0.0
            if prev is not None and now - prev.seen_at <= MOVED_WITHIN_S and abs(bearing - prev.bearing_rad) >= MOVED_RAD:
                moving = min(1.0, abs(bearing - prev.bearing_rad) / (4.0 * MOVED_RAD))
            interest = (playing or {}).get(label)
            if interest is None and raw.get("playing") is True:
                interest = float(raw.get("engagement", 0.5))  # the Stack's own reading (spec 0.1.577)
            obj = SceneObject(
                id=label,
                kind="moving" if (label in MOVING_LABELS and moving > 0.0) else kind[0],
                bearing_rad=bearing,
                seen_at=now,
                moving=moving,
                playing=interest is not None and kind[0] == "screen" and raw.get("playing") is not False,
                content_interest=float(interest) if interest is not None else 0.0,
                item=kind[1],
            )
            self._seen[label] = obj
            if label in MOVING_LABELS and moving == 0.0:
                continue  # a ball lying still is not worth a look
            out.append(obj)
        self._seen = {k: v for k, v in self._seen.items() if now - v.seen_at <= FORGET_S}
        return out

    def sound(self, now: float, *, bearing_rad: float) -> SceneObject | None:
        """A sound direction, kept only when it points at something detected; it then names that thing."""
        near = self._nearest(now, bearing_rad)
        if near is None:
            return None
        return SceneObject(id="sound", kind="sound", bearing_rad=near.bearing_rad, seen_at=now)

    def shared_bearing(self, now: float, bearing_rad: float) -> float | None:
        """A shared look's bearing, snapped to the detected thing it points at, or None (never an empty direction)."""
        near = self._nearest(now, bearing_rad)
        return None if near is None else near.bearing_rad

    def _nearest(self, now: float, bearing: float) -> SceneObject | None:
        best, best_gap = None, NEAR_RAD
        for obj in self._seen.values():
            gap = abs(obj.bearing_rad - bearing)
            if now - obj.seen_at <= FORGET_S and gap <= best_gap:
                best, best_gap = obj, gap
        return best

    @staticmethod
    def _kind(label: str):
        if label in PET_LABELS:
            return "pet", None
        if label in SCREEN_LABELS:
            return "screen", None
        if label in LIGHT_LABELS:
            return "light", None
        if label in FAMILY_PHOTO_LABELS:
            return "item", "family_photo"
        if label in PAINTING_LABELS:
            return "item", "painting"
        if label in MOVING_LABELS:
            return "moving", None
        return None
