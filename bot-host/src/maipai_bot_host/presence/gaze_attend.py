"""HUM-95b: the glue that lets ``Attention`` use ``GazeChooser`` (off unless the setting is on).

The chooser needs objects the vision part detected. Faces come for free from the
presence observation; anything else (a pet, a screen, a family photo) is handed in
by the host through ``note_object`` when a look result arrives. Bearings are
world-frame head yaw in radians, the frame ``GazeController`` uses. A body never
decides where to look: it feeds this and performs what ``Attention`` does with it.
"""

from __future__ import annotations

import random
from collections.abc import Callable

from maipai_bot_host.camera import hfov_rad
from maipai_bot_host.presence.gaze_interest import GazeChooser, GazeDecision, SceneObject
from maipai_bot_host.presence.look_feed import LookFeed

MOVING_FULL_RAD_S = 0.5  # a face drifting this fast reads as fully moving
FORGET_STATIC_S = 300.0


class GazeInterest:
    """Scene memory plus the chooser, behind one ``enabled`` setting provider."""

    def __init__(
        self,
        *,
        enabled: Callable[[], bool] | None = None,
        rng: random.Random | None = None,
        hfov_rad: float | None = None,
    ) -> None:
        self._flag = False
        self._enabled = enabled or (lambda: self._flag)
        self._hfov = hfov_rad
        self.chooser = GazeChooser(rng=rng or random.Random(), enabled=self._enabled)
        self._stored: dict[str, SceneObject] = {}
        self._feed = LookFeed(hfov_rad=hfov_rad)
        self._last_person: dict[str, tuple[float, float]] = {}

    @property
    def on(self) -> bool:
        return bool(self._enabled())

    def apply_settings(self, values) -> None:
        """Read ``robot.gaze_interest`` from a settings frame; anything that is not a boolean is ignored."""
        value = values.get("robot.gaze_interest")
        if isinstance(value, bool):
            self._flag = value

    def note_look(self, now: float, *, head_yaw: float, objects, playing: dict[str, float] | None = None) -> None:
        """A Look result (``LookResult.objects``) taken with the head at ``head_yaw``: its detected things become candidates."""
        for obj in self._feed.from_look(now, head_yaw=head_yaw, objects=objects, playing=playing):
            self.note_object(obj)

    def note_sound(self, now: float, *, bearing_rad: float) -> None:
        """A non-speech sound direction: a candidate only when it points at something detected."""
        obj = self._feed.sound(now, bearing_rad=bearing_rad)
        if obj is not None:
            self.note_object(obj)

    def note_object(self, obj: SceneObject) -> None:
        """A detection from the host's vision feed (anything but the faces Attention already sees)."""
        self._stored[obj.id] = obj

    def note_shared_look(self, now: float, *, bearing_rad: float, lifetime_s: float) -> None:
        """A person's held look (HUM-82): a glance, but only at a detected thing near that bearing."""
        snapped = self._feed.shared_bearing(now, bearing_rad)
        if snapped is not None:
            self.chooser.note_shared_look(now, bearing_rad=snapped, lifetime_s=lifetime_s)

    def decide(self, now: float, faces, head_yaw: float, *, busy: bool = False) -> GazeDecision:
        objects = [o for o in self._stored.values() if now - o.seen_at <= FORGET_STATIC_S]
        self._stored = {o.id: o for o in objects}
        seen_now = set()
        for i, (x, _y) in enumerate(faces):
            ident = f"person:{i}"
            bearing = head_yaw - x * (self._hfov if self._hfov is not None else hfov_rad()) / 2.0
            moving = 0.0
            prev = self._last_person.get(ident)
            if prev is not None and now > prev[1]:
                moving = min(1.0, abs(bearing - prev[0]) / (now - prev[1]) / MOVING_FULL_RAD_S)
            self._last_person[ident] = (bearing, now)
            seen_now.add(ident)
            objects.append(SceneObject(id=ident, kind="person", bearing_rad=bearing, seen_at=now, moving=moving))
        for ident in list(self._last_person):
            if ident not in seen_now:
                del self._last_person[ident]
        return self.chooser.step(now, objects, busy=busy)
