"""A stored mood that fades: a pleasure, arousal, dominance vector, each in -1..1, halved every ``HALF_LIFE_S``.

The file holds the vector and when it was written; the fade is worked out on every read, so nothing has to run while the bot is off.
"""

from __future__ import annotations

import os
import threading
import time
from collections.abc import Callable

from maipai_bot_host.companion_state import store
from maipai_bot_host.presence.petting import CONTENT, ENOUGH
from maipai_bot_host.speech.pitch import clamp_speed

HALF_LIFE_S = 3 * 3600.0
PET_PLEASURE = 0.2
PET_AROUSAL = -0.05  # petting calms
DARK_EV = 15.4  # camera exposure value from which the room counts as dark (presence/ambient_light.py points)
DARK_AROUSAL = -0.5
TIRED_AROUSAL = -0.4
TIRED_PLEASURE = -0.2
LOUD_AROUSAL = 0.3
SLEEPY_AROUSAL = -0.3
PLEASURE_SPEED = 0.12
AROUSAL_SPEED = 0.08


def _clamp(value: float) -> float:
    return max(-1.0, min(1.0, value))


class MoodState:
    def __init__(self, path: str | os.PathLike[str], *, clock: Callable[[], float] = time.time) -> None:
        self.path = path
        self._clock = clock  # wall clock: the file outlives the process
        self._lock = threading.Lock()

    def read(self) -> tuple[float, float, float]:
        data = store.load(self.path)
        at = store.number(data.get("at"), self._clock())
        fade = 0.5 ** (max(0.0, self._clock() - at) / HALF_LIFE_S)
        return tuple(_clamp(store.number(data.get(key))) * fade for key in ("pleasure", "arousal", "dominance"))

    def nudge(self, pleasure: float = 0.0, arousal: float = 0.0, dominance: float = 0.0) -> tuple[float, float, float]:
        """Add to what is left of the mood and store it."""
        with self._lock:
            now = tuple(_clamp(v + d) for v, d in zip(self.read(), (pleasure, arousal, dominance), strict=True))
            store.save(self.path, {"pleasure": now[0], "arousal": now[1], "dominance": now[2], "at": self._clock()})
        return now

    def surroundings(self, *, room_ev: float | None = None, loud: bool = False, battery_low: bool = False) -> tuple[float, float, float]:
        """Lean the mood toward what the room and the battery say. It moves up to a level and never past it, so the same report
        sent again and again does not pile up. ``room_ev`` is ``ambient_light.exposure_value``; None means not measured."""
        with self._lock:
            pleasure, arousal, dominance = self.read()
            if room_ev is not None and room_ev >= DARK_EV:
                arousal = min(arousal, DARK_AROUSAL)
            if battery_low:
                arousal, pleasure = min(arousal, TIRED_AROUSAL), min(pleasure, TIRED_PLEASURE)
            if loud:  # a noisy room keeps the bot up, dark or not
                arousal = max(arousal, LOUD_AROUSAL)
            store.save(self.path, {"pleasure": pleasure, "arousal": arousal, "dominance": dominance, "at": self._clock()})
        return pleasure, arousal, dominance

    def speech_speed(self, base: float = 1.0) -> float:
        """The speaking speed to hand ``speech.pitch.shape_voice``: the voice's own speed, slower when the mood is low and
        a little faster when it is up."""
        pleasure, arousal, _ = self.read()
        return clamp_speed(base * (1.0 + PLEASURE_SPEED * pleasure + AROUSAL_SPEED * arousal))

    def sleepy(self) -> bool:
        return self.read()[1] <= SLEEPY_AROUSAL

    def petted(self, step: str = CONTENT) -> tuple[float, float, float]:
        """A stroke lifts the mood; it fades like any other mood. ``step`` is the petting ladder's answer: a warning lifts half as
        much, and enough changes nothing (never a penalty)."""
        if step == ENOUGH:
            return self.read()
        share = 1.0 if step == CONTENT else 0.5
        return self.nudge(pleasure=PET_PLEASURE * share, arousal=PET_AROUSAL * share)
