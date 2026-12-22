"""HUM-84: when the person keeps looking off to one side, glance that way and back. The runner every bot shares.

The decision is ``presence.shared_look.SharedLook`` (a held look, now and then, rarely twice the same way). This module is
the part between a body's face detector and that decision: read the head turn from the two eyes and the nose (plain math on
three points, in memory, no extra model), feed the policy at most four times a second, and ask the body for one glance when
the policy names a look. A body supplies its faces, where its head points and a ``cues.start`` that makes the glance.

Off until Home turns on ``robot.follow_gaze``, off when the camera setting is ``none``, and quiet in quiet hours
(``FollowGazeSettings``). Home also gets one ordinary scene picture tagged with the direction, only while the camera setting
is ``continual``; sending it is the body's part. Nothing is kept or written down here.
"""

from __future__ import annotations

import logging
import math
import threading
import time
from collections.abc import Callable, Mapping, Sequence
from typing import Any, Protocol

from maipai_bot_host.presence import shared_look
from maipai_bot_host.presence.sleep_auto import QuietHours

logger = logging.getLogger("maipai_bot_host.presence.shared_look_runner")

HFOV_DEG = 68.75  # the camera's picture width in degrees, as the shared loop uses
MIN_FACE_PX = 40.0  # in the picture as it is read (READ_WIDTH): smaller is too coarse to read a head turn
EVERY_S = 0.25  # at most four reads a second
GLANCE_DEG = 30.0  # how far the head turns toward what they look at
MAX_YAW_DEG = 60.0
SAME_WAY_DEG = 20.0  # another face this close in direction counts as company
# A face detector reads a picture at the size it is given. Measured on one robot at rest, 2026-12-22: 589 ms for a
# 1280x720 picture, 149 ms for 640x360. A face at arm's length is still 60 to 90 pixels wide at this width.
READ_WIDTH = 480
READ_FRESH_S = 0.5  # a read older than this says nothing about where anyone looks now
WANT_S = 0.5  # the motion loop asked for reads this lately, or the detector rests

KEY_ON = "robot.follow_gaze"
KEY_VISION = "robot.vision"
QUIET_PREFIX = "household.quiet_hours."

# The shared policy's own pacing turns about two seconds after the person does; on a robot the glance should read as a
# quick, natural follow, so the hold and pause are shorter and most holds count.
QUICK_PACING = {
    "HOLD_MIN_S": 0.3,
    "HOLD_MAX_S": 0.5,
    "DELAY_MIN_S": 0.1,
    "DELAY_MAX_S": 0.25,
    "QUALIFY_SHARE": 0.9,
    "QUALIFY_SHARE_COMPANY": 1.0,
}


class Face(Protocol):
    """What the runner reads from a detected face, in picture pixels. ``bbox`` is (x, y, width, height)."""

    bbox: Sequence[float]
    left_eye: Sequence[float]
    right_eye: Sequence[float]
    nose: Sequence[float]


class Cues(Protocol):
    """The body's glance. ``start`` returns None when the glance began, or a reason it did not."""

    def start(self, cue: str, yaw_deg: float, aim: Sequence[float], now: float) -> object: ...


class FollowGazeSettings:
    """What Home said about the shared look. Home sends one changed setting at a time, so what it said is remembered."""

    def __init__(self) -> None:
        self._known: dict[str, Any] = {}
        self._quiet: QuietHours | None = None

    def apply(self, values: Mapping[str, Any] | None) -> dict[str, Any] | None:
        """The state after a settings change, or None when the change is about none of this.

        ``on``: glance at all. ``picture``: also send Home the tagged scene picture. ``quiet``: the quiet hours values
        Home stored, for ``quiet_now``.
        """
        if not isinstance(values, Mapping):
            return None
        mine = {k: v for k, v in values.items() if k in (KEY_ON, KEY_VISION) or k.startswith(QUIET_PREFIX)}
        if not mine:
            return None
        self._known.update(mine)
        vision = self._known.get(KEY_VISION, "continual")
        return {
            "on": self._known.get(KEY_ON) is True and vision != "none",
            "picture": vision == "continual",
            "quiet": {k: v for k, v in self._known.items() if k.startswith(QUIET_PREFIX)},
        }

    def quiet_now(self) -> bool:
        """Whether the household's quiet hours are on now, from the values Home sent."""
        if self._quiet is None:
            self._quiet = QuietHours()
        self._quiet.apply({k: v for k, v in self._known.items() if k.startswith(QUIET_PREFIX)})
        return self._quiet.active()


def head_turn(face: Face, width: float) -> tuple[float, float] | None:
    """(yaw, bearing) in radians, positive toward the right of the picture, or None for a face too small to read.

    yaw is where the head points as the camera sees it, so a face at the edge looking straight at the camera reads about 0.
    The nose sits 30 mm in front of eyes 64 mm apart, so its sideways offset gives the turn.
    """
    if face.bbox[2] < MIN_FACE_PX:
        return None
    ax, ay = face.left_eye[0] - face.right_eye[0], face.left_eye[1] - face.right_eye[1]
    span = math.hypot(ax, ay)
    if span < 1.0:
        return None
    mid_x, mid_y = (face.left_eye[0] + face.right_eye[0]) / 2, (face.left_eye[1] + face.right_eye[1]) / 2
    off = ((face.nose[0] - mid_x) * ax + (face.nose[1] - mid_y) * ay) / (span * span)
    focal = (width / 2.0) / math.tan(math.radians(HFOV_DEG) / 2.0)
    bearing = math.atan((face.bbox[0] + face.bbox[2] / 2.0 - width / 2.0) / focal)
    return math.atan(off * 64.0 / 30.0) + bearing, bearing


def shrink(frame: Any) -> Any:
    """The picture cut down by whole steps to at most READ_WIDTH across: a view, nothing is copied."""
    step = max(1, -(-frame.shape[1] // READ_WIDTH))
    return frame if step == 1 else frame[::step, ::step]


class FaceReads:
    """Read the faces in the camera picture beside the motion loop, which only ever picks up the newest read.

    A read inside the motion loop on the full picture took 0.59 s on one robot, four times a second, so the loop turned
    about once a second: every move waited on it and a glance set off a second after it was decided.
    """

    def __init__(self, grab: Callable[[], Any], detect: Callable[[Any], Any], every_s: float = EVERY_S) -> None:
        self.grab, self.detect, self.every_s = grab, detect, every_s
        self.lock = threading.Lock()
        self.wanted_at = -math.inf
        self.latest: tuple[float, Any, int] | None = None  # (when, faces, width), taken once

    def want(self, now: float) -> None:
        """The motion loop would use a read now. Costs nothing; the reading itself happens in run()."""
        self.wanted_at = now

    def take(self, now: float) -> tuple[Any, int] | None:
        """(faces, width) of the newest read, once, or None when there is none or it is old."""
        with self.lock:
            latest, self.latest = self.latest, None
        if latest is None or now - latest[0] > READ_FRESH_S:
            return None
        return latest[1], latest[2]

    def read_once(self, now: float | None = None) -> bool:
        """One read if the loop asked lately. True when a picture was read."""
        now = time.monotonic() if now is None else now
        if now - self.wanted_at > WANT_S:
            return False
        frame = self.grab()
        if frame is None:
            return False
        small = shrink(frame)
        del frame
        faces = self.detect(small)
        with self.lock:
            self.latest = (now, faces, small.shape[1])
        return True

    def run(self, stopping: threading.Event) -> None:
        """Read until stopping, at most one picture every every_s. A failed read is skipped, never raised."""
        wait, said = self.every_s, set()
        while not stopping.wait(wait):
            began = time.monotonic()
            try:
                self.read_once(began)
            except Exception as exc:
                if type(exc).__name__ not in said:  # said once per kind of failure, not four times a second
                    said.add(type(exc).__name__)
                    logger.warning(
                        "shared look: could not read a picture (%s); it tries again by itself, restart the bot if glances stay away",
                        type(exc).__name__,
                    )
            wait = max(0.02, self.every_s - (time.monotonic() - began))


def quick_policy() -> shared_look.SharedLook:
    """The shared policy with the quick pacing. The pacing is set on the policy module, as the first bot to run this did,
    so every ``SharedLook`` made afterwards in the same process uses it too."""
    for name, value in QUICK_PACING.items():
        setattr(shared_look, name, value)
    return shared_look.SharedLook()


class SharedLookRunner:
    """Feed the shared policy and glance when it says so.

    ``step`` returns the head yaw (degrees, positive left) a glance started to; the body sends the picture once the head
    is there.
    """

    def __init__(self, cues: Cues, policy: Any = None) -> None:
        self.cues = cues
        self.policy = policy if policy is not None else quick_policy()
        self.next_at = -math.inf

    def due(self, now: float) -> bool:
        """Whether it is time to look at the picture again."""
        return now >= self.next_at

    def step(self, now: float, faces: Sequence[Face], width: float, aim: Sequence[float], *, free: bool = True) -> float | None:
        """One read. ``aim`` is where the head points now (yaw first, degrees); ``free`` is False while the body is busy."""
        if not self.due(now):
            return None
        self.next_at = now + EVERY_S
        sample, company = None, 0
        if free and faces:
            attended = max(faces, key=lambda f: f.bbox[2] * f.bbox[3])
            sample = head_turn(attended, width)
            if sample is not None:
                for other in faces:
                    turn = None if other is attended else head_turn(other, width)
                    if turn is not None and abs(turn[1] - sample[1]) <= math.radians(SAME_WAY_DEG):
                        company += 1
        found = self.policy.step(now, sample, not free, company)
        if found is None or sample is None:
            return None
        # Their nose toward the right of the picture is the robot's right, which is negative yaw.
        side = -1.0 if sample[0] > 0 else 1.0
        yaw = max(-MAX_YAW_DEG, min(MAX_YAW_DEG, aim[0] + side * GLANCE_DEG))
        if self.cues.start("notice", yaw, aim, now) is not None:
            return None
        return yaw
