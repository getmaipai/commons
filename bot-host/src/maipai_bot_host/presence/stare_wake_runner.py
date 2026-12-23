"""Look to wake for a body whose face detector gives eyes and a nose: the read, the setting and the runner.

The gate (``stare_wake.StareWake``) decides. This module is what every such body would otherwise write again: it turns a
detected face into the gate's ``Look``, remembers what Home said about ``robot.wake.stare``, and calls the body's wake
once when a look was held. The body gives the faces it found and a ``wake`` that opens its microphone; it keeps its own
reasons for staying quiet (a running turn, a muted microphone, night).

Off until Home turns the setting on. A missing or unreadable setting is off: the camera never wakes a robot by default.
The pitch read is geometry from three points, UNMEASURED on a real face, so it only rules out a head clearly tipped away.
"""

from __future__ import annotations

import logging
import math
from collections.abc import Callable, Mapping, Sequence
from typing import Any

from maipai_bot_host.presence import shared_look_runner
from maipai_bot_host.presence.stare_wake import Look, StareWake

logger = logging.getLogger(__name__)

KEY_ON = "robot.wake.stare"
KEY_SENSITIVITY = "robot.wake.stare_sensitivity"
KEY_VISION = "robot.vision"
SENSITIVITIES = ("low", "medium", "high")
# The nose tip sits about 35 mm below the line of the eyes and 30 mm in front of it; the eyes are 64 mm apart.
NOSE_DROP_MM, NOSE_OUT_MM, EYE_SPAN_MM = 35.0, 30.0, 64.0


class StareSettings:
    """What Home said about look to wake. Home sends one changed setting at a time, so what it said is remembered."""

    def __init__(self) -> None:
        self._known: dict[str, Any] = {}

    def apply(self, values: Mapping[str, Any] | None) -> dict[str, Any] | None:
        """The state after a settings change (``on``, ``sensitivity``), or None when the change is about none of this."""
        if not isinstance(values, Mapping):
            return None
        mine = {k: v for k, v in values.items() if k in (KEY_ON, KEY_SENSITIVITY, KEY_VISION)}
        if not mine:
            return None
        self._known.update(mine)
        sensitivity = self._known.get(KEY_SENSITIVITY)
        return {
            "on": self._known.get(KEY_ON) is True and self._known.get(KEY_VISION, "continual") != "none",
            "sensitivity": sensitivity if sensitivity in SENSITIVITIES else "medium",
        }


def look_of(face: shared_look_runner.Face, width: float) -> Look | None:
    """The gate's reading of one detected face, or None for a face too small to read.

    Yaw is where the head points as the camera sees it (0 is at the camera). Pitch is positive for a head tipped up.
    The detector does not say whether the eyes are open, so a face it found counts as eyes open.
    """
    turn = shared_look_runner.head_turn(face, width)
    if turn is None or width <= 0:
        return None
    ax, ay = face.left_eye[0] - face.right_eye[0], face.left_eye[1] - face.right_eye[1]
    span = math.hypot(ax, ay)
    mid_x, mid_y = (face.left_eye[0] + face.right_eye[0]) / 2, (face.left_eye[1] + face.right_eye[1]) / 2
    # How far the nose sits below the eye line, in eye spans; the sign does not depend on which eye is called left.
    drop = abs((face.nose[0] - mid_x) * -ay + (face.nose[1] - mid_y) * ax) / (span * span)
    reach = math.hypot(NOSE_DROP_MM, NOSE_OUT_MM)
    level = math.atan2(NOSE_OUT_MM, NOSE_DROP_MM)
    pitch = math.acos(max(-1.0, min(1.0, drop * EYE_SPAN_MM / reach))) - level
    return Look(yaw_deg=math.degrees(turn[0]), pitch_deg=math.degrees(pitch), size=face.bbox[2] / width)


class StareWakeRunner:
    """Feeds the gate the nearest face and wakes the body once per held look.

    ``wake()`` opens the body's microphone and returns None when it did, or the reason it did not. A look held while the
    body is not free is spent, so the wake does not fire the moment the body is free again.
    """

    def __init__(self, wake: Callable[[], object], sensitivity: str = "medium") -> None:
        self._wake = wake
        self.sensitivity = sensitivity if sensitivity in SENSITIVITIES else "medium"
        self._gate = StareWake(self.sensitivity)
        self.wakes = 0
        self.last_refusal = ""

    def set_sensitivity(self, sensitivity: str) -> None:
        if sensitivity in SENSITIVITIES and sensitivity != self.sensitivity:
            self.sensitivity, self._gate = sensitivity, StareWake(sensitivity)

    def step(self, now: float, faces: Sequence[shared_look_runner.Face], width: float, *, free: bool = True) -> bool:
        """One camera look. True when the body woke."""
        look = None
        for face in sorted(faces, key=lambda f: f.bbox[2], reverse=True)[:1]:
            look = look_of(face, width)
        if not self._gate.update(now, look) or not free:
            return False
        try:
            refused = self._wake()
        except Exception as exc:
            refused = type(exc).__name__
        if refused:
            self.last_refusal = str(refused)
            logger.info("A held look did not wake the robot: %s", refused)
            return False
        self.wakes += 1
        self.last_refusal = ""
        return True
