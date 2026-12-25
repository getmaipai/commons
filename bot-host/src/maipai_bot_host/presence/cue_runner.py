"""Two silent body cues and two glances, planned as timed steps (capability body_cues): notice is a quick glance at the speaker and back,
offer turns, tilts the head and holds, relax levels the head, a sound glance and a look about the room are slow turns that return.

Pure: it touches no body and holds no clock; the caller passes now and runs the due steps. A step is ("turn", yaw, pitch, seconds)
(head and body) or ("head", yaw, pitch, roll, seconds) (the head alone). The body supplies its own limits in CueLimits and runs
the steps (home_gestures.perform on Reachy), every move asked of its one head owner.
"""

from __future__ import annotations

import math
from dataclasses import dataclass


@dataclass(frozen=True)
class CueLimits:
    move_settle_s: float = 0.6  # a move is settled this long after it ends
    turn_min_deg: float = 3.0  # a turn smaller than this is ignored


CUES = ("notice", "offer", "relax")
GLANCES = ("sound", "about")  # not Home's cue words: a sound that is not speech, and the robot's own look about the room
NOTICE_HOLD_S = 1.0  # how long the glance stays on the speaker; starting value, unmeasured
OFFER_HOLD_S = 2.0  # how long the offered head tilt is held; starting value, unmeasured
OFFER_TILT_DEG = 12.0  # size of the offered tilt; starting value, unmeasured
ROLL_LIMIT_DEG = 15.0  # most roll allowed in a cue; starting value, unmeasured
PITCH_MIN_DEG, PITCH_MAX_DEG = -30.0, 25.0  # the same limits move_head in home_body uses
CUE_GAP_S = 3.0  # at least this long between the starts of two cues, whatever the hub asks
GLANCE_MIN_DEG = 8.0  # a glance smaller than this cannot be seen
GLANCE_DEG_PER_S = 60.0  # speed of a glance turn; slowed from 120 after the owner saw it snap (2026-12-22)
GLANCE_MIN_S = 0.8  # never snap faster than this even for a small glance (0.4 looked like a snap)
TILT_S = 0.4  # time to get into the offered tilt; starting value, unmeasured
TILT_AFTER_TURN_S = 0.1  # pause after the turn before the tilt; starting value, unmeasured
SOUND_HOLD_S = 2.0  # how long the head stays toward a sound that is not speech (a bark, a door, a crash); unmeasured
SOUND_GAP_S = 1.5  # at least this long between two sound glances
ABOUT_DEG_PER_S = 18.0  # a slow, unhurried look about the room, unlike a glance at a sound; unmeasured
ABOUT_MIN_S = 1.2  # never quicker than this, however small the look
ABOUT_HOLD_S = 2.0  # default time spent looking at what it turned to; the caller varies it
RELAX_S = 0.5  # time to level the head again; starting value, unmeasured


def bearing_yaw_deg(bearing_rad, yaw_limit_deg=170.0):
    """Bearing in radians from the robot becomes a head yaw in degrees, or None if the bearing is missing."""
    if isinstance(bearing_rad, bool) or not isinstance(bearing_rad, (int, float)):
        return None
    if not math.isfinite(bearing_rad):
        return None
    deg = math.degrees(math.pi / 2 - bearing_rad)
    while deg > 180.0:
        deg -= 360.0
    while deg <= -180.0:
        deg += 360.0
    return max(-yaw_limit_deg, min(yaw_limit_deg, deg))


class CueRunner:
    """Plans the steps of a cue as (time, step) pairs. It touches no robot; the caller passes now."""

    def __init__(self, limits=None):
        self.limits = limits or CueLimits()
        self.steps = []  # (at_time, step), earliest first
        self.kind = None  # the cue running, or None when nothing is planned
        self.target = 0.0  # the yaw an offer faces
        self.last_start = None  # when the last cue started, None before the first one
        self.busy_until = 0.0  # when the robot should be settled again
        self.rest = (0.0, 0.0)  # where a look about started from, which it returns to

    def active(self):
        """True while steps are still waiting."""
        return len(self.steps) > 0

    def cancel(self):
        """Drop every step left."""
        self.steps = []
        self.kind = None

    def due(self, now):
        """The steps that are due now, in order. Once they are all handed out there is no cue left."""
        ready = [step for at_time, step in self.steps if at_time <= now]
        self.steps = [(at_time, step) for at_time, step in self.steps if at_time > now]
        if not self.steps:
            self.kind = None
        return ready

    def greet(self, aim, now, blocked=None):
        """A small head tilt and back, the robot's own answer to a wave (HUM-95). Not one of Home's cue words."""
        if blocked is not None:
            return blocked
        if self.active():
            return "busy"
        self.kind = "greet"
        self.steps = [(now, ("head", aim[0], aim[1], 12.0, 0.35)), (now + 0.6, ("head", aim[0], aim[1], 0.0, 0.35))]
        self.busy_until = now + 1.1
        return None

    def start(self, cue, yaw, aim, now, blocked=None, hold=None):
        """Plan a cue. Returns None when it started, else a short reason why not."""
        if cue not in CUES and cue not in GLANCES:
            return "unknown cue"
        if cue == "sound" and self.kind == "about":  # a sound outranks a look about; the head comes back to where it rested
            aim = self.rest
            self.cancel()
        if cue in ("sound", "about"):
            return self._glance(cue, yaw, aim, now, blocked, hold)
        if cue == "relax":
            if self.kind != "offer":
                return "nothing to relax"
            self.steps = [(now, ("turn", self.target, aim[1], RELAX_S))]
            self.busy_until = now + 2 * RELAX_S + self.limits.move_settle_s
            return None
        if blocked is not None:
            return blocked
        if self.active():
            return "busy"
        if self.last_start is not None and now - self.last_start < CUE_GAP_S:
            return "too soon"
        if cue == "notice":
            if yaw is None:
                return "no bearing"
            if abs(yaw - aim[0]) < GLANCE_MIN_DEG:
                return "already looking"
            d = max(GLANCE_MIN_S, abs(yaw - aim[0]) / GLANCE_DEG_PER_S)
            self.steps = [(now, ("head", yaw, aim[1], 0.0, d)), (now + d + NOTICE_HOLD_S, ("turn", aim[0], aim[1], d))]
            self.busy_until = (now + d + NOTICE_HOLD_S) + 2 * d + self.limits.move_settle_s
            self.kind = cue
            self.target = yaw
            self.last_start = now
            return None
        # offer
        target = aim[0] if yaw is None or abs(yaw - aim[0]) < self.limits.turn_min_deg else yaw
        if target != aim[0]:
            d = max(0.6, abs(target - aim[0]) / 90.0)
            tilt_at = now + d + TILT_AFTER_TURN_S
            self.steps = [
                (now, ("turn", target, aim[1], d)),
                (tilt_at, ("head", target, aim[1], OFFER_TILT_DEG, TILT_S)),
                (tilt_at + TILT_S + OFFER_HOLD_S, ("turn", aim[0], aim[1], d)),
            ]
        else:
            d = 0.6
            self.steps = [
                (now, ("head", target, aim[1], OFFER_TILT_DEG, TILT_S)),
                (now + TILT_S + OFFER_HOLD_S, ("turn", aim[0], aim[1], d)),
            ]
        self.busy_until = self.steps[-1][0] + 2 * d + self.limits.move_settle_s
        self.kind = cue
        self.target = target
        self.last_start = now
        return None


def _glance(self, cue, yaw, aim, now, blocked, hold):
    """A turn of the head to yaw and, after a hold, back to aim: quick for a sound, slow for a look about the room."""
    if blocked is not None:
        return blocked
    if yaw is None:
        return "no bearing"
    if self.active():
        return "busy"
    gap = SOUND_GAP_S if cue == "sound" else CUE_GAP_S
    if self.last_start is not None and now - self.last_start < gap:
        return "too soon"
    if abs(yaw - aim[0]) < GLANCE_MIN_DEG:
        return "already looking"
    if cue == "sound":
        d, hold = max(GLANCE_MIN_S, abs(yaw - aim[0]) / GLANCE_DEG_PER_S), SOUND_HOLD_S if hold is None else hold
    else:
        d, hold = max(ABOUT_MIN_S, abs(yaw - aim[0]) / ABOUT_DEG_PER_S), ABOUT_HOLD_S if hold is None else hold
    self.steps = [(now, ("head", yaw, aim[1], 0.0, d)), (now + d + hold, ("turn", aim[0], aim[1], d))]
    self.busy_until = now + d + hold + 2 * d + self.limits.move_settle_s
    self.kind, self.target, self.last_start, self.rest = cue, yaw, now, (aim[0], aim[1])
    return None


CueRunner._glance = _glance
