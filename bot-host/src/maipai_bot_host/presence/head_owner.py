"""The one owner of the head during a conversation: every move the body helper makes is asked here first.

A face in view keeps the head. Only the face lock that follows it, something the person said, a cue from Home, another program
that is already moving it, a voice from where the face is, or a clear speaker well off to one side may move it."""

import sys
import threading
import time

from maipai_bot_host.presence.arbitration import ArbitrationPriority
from maipai_bot_host.presence.face_hold import HOLD_NEAR_DEG
from maipai_bot_host.presence.interest import Candidate, InterestScorer  # the scorer every MaiPai bot shares

# Asked for aloud, following the face, already happening, or Home saying who is being talked to.
ALWAYS = ("spoken", "spoken hold", "face lock", "outside", "cue")
# Not in ALWAYS, so a face in view keeps the head from them: a glance about, a sound, the look-around survey, the reconnect sway.
SWITCH_MIN_DEG = 45.0  # a clear speaker takes the head off a face only from at least this far (unmeasured starting value)
STALE_FACE_S = 3.0  # the same face position for this long is the finder repeating itself, not a person

# Where each source sits in the one priority order (presence/motion_priority). A source not named here is idle motion.
RANKS = {
    "alarm": ArbitrationPriority.INHIBIT_REFLEX,
    **dict.fromkeys(("spoken", "spoken hold", "outside"), ArbitrationPriority.SERVICE),
    **dict.fromkeys(("face lock", "voice", "voice clear", "shared look", "look up"), ArbitrationPriority.TRACKING),
    **dict.fromkeys(("cue", "sound", "voice scan", "wake scan"), ArbitrationPriority.EXPRESSION),
}


_inside = threading.local()


def inside_owner():
    """True while a move is being made on behalf of a HeadController. A test wraps the low-level movers with it: a head move made
    anywhere else did not ask the one owner."""
    return getattr(_inside, "depth", 0) > 0


class _Asking:
    def __enter__(self):
        _inside.depth = getattr(_inside, "depth", 0) + 1

    def __exit__(self, *_exc):
        _inside.depth -= 1


class LiveFace:
    """A face reading, or None when the daemon's finder has been giving the very same answer for STALE_FACE_S."""

    def __init__(self):
        self.value, self.since = None, 0.0

    def reading(self, face, now):
        if face != self.value:
            self.value, self.since = face, now
        return None if face is not None and now - self.since >= STALE_FACE_S else face


class PersonLock:
    """The person who prompted the conversation, kept as the head's target."""

    def __init__(self):
        self.locked = False
        self.lock_yaw = None
        self.firm = False

    def lock(self, yaw_deg):
        """Lock onto a person at yaw_deg, or re-aim an existing lock."""
        self.locked = True
        self.lock_yaw = yaw_deg
        self.firm = False

    def saw_face(self):
        """Mark that a face has been found since this lock began."""
        if self.locked:
            self.firm = True

    def release_lock(self):
        """Release the person lock."""
        self.locked = False
        self.firm = False
        self.lock_yaw = None


class HeadController:
    def __init__(self, hold, mover, aim, arbiter=None):
        self.hold, self.mover = hold, mover
        self.arbiter = arbiter  # a MotionArbiter, or None when the priority order is off
        self.aim = aim  # what was last asked of the head, (yaw, pitch) in degrees
        self.person_lock = PersonLock()

    def lock(self, yaw_deg):
        """Lock onto the person who prompted, at yaw_deg."""
        self.person_lock.lock(yaw_deg)

    def release_lock(self):
        """Release the current person lock."""
        self.person_lock.release_lock()

    @property
    def locked(self):
        return self.person_lock.locked

    @property
    def lock_yaw(self):
        return self.person_lock.lock_yaw

    def saw_face(self):
        """Mark that a face has been found since the person lock began."""
        self.person_lock.saw_face()

    def refusal(self, source, now, change_deg):
        """Why source may not move the head now, or None when it may."""
        if self.arbiter is not None and self.arbiter.blocks(RANKS.get(source, ArbitrationPriority.IDLE), now):
            return "a higher priority move holds the head"
        lock = self.person_lock
        if lock.locked:
            if source in ALWAYS or source in ("sound", "look up"):
                return None
            near = lock.lock_yaw is not None and abs(self.aim[0] + change_deg - lock.lock_yaw) <= HOLD_NEAR_DEG
            if near and source in ("voice", "voice clear"):
                return None
            if source in ("voice scan", "wake scan") and not lock.firm:
                return None
            if source in ("voice", "voice clear", "recenter", "shared look", "idle", "glance", "voice scan", "wake scan"):
                return "locked on a person"
        if source in ALWAYS or not self.hold.holding(now):
            return None
        if source == "voice" and abs(change_deg) <= HOLD_NEAR_DEG:
            return None  # that is the person in view talking
        if source in ("voice", "voice clear"):
            return None if self._pick(now, source == "voice clear" and abs(change_deg) >= SWITCH_MIN_DEG) == "voice" else "holding a face"
        return "holding a face"

    @staticmethod
    def _pick(now, addressing):
        """The shared scorer's choice between the face already being looked at and a voice from somewhere else."""
        scorer, face = InterestScorer("company"), Candidate("face", "person")
        scorer.step(now, [face])
        return scorer.step(now, [face, Candidate("voice", "person", sound=True, addressing_me=addressing)])

    def _claim(self, source, now, duration=0.0):
        if self.arbiter is not None:
            self.arbiter.claim(RANKS.get(source, ArbitrationPriority.IDLE), now, duration or 0.0)

    def move(self, robot, manager, yaw, pitch, duration, now=None, source="unnamed", **kwargs):
        """Move the head if source may; return the aim, which stays as it was when refused."""
        now = time.monotonic() if now is None else now
        reason = self.refusal(source, now, yaw - self.aim[0])
        if reason is not None:
            print(f"move: {source} refused ({reason})", file=sys.stderr, flush=True)
            return self.aim
        self._claim(source, now, duration)
        with _Asking():
            self.aim = self.mover(robot, manager, yaw, pitch, duration, source=source, **kwargs)
        if source == "face lock" and self.person_lock.locked:
            self.person_lock.lock_yaw = self.aim[0]
        return self.aim

    def run(self, source, step, now=None, change_deg=0.0):
        """Run step() (a move of its own, made some other way than move()) if source may; the aim becomes what it returns.

        For the movers that are not a plain yaw and pitch: a planned cue step, a goto from the survey. Refused: the aim stays."""
        now = time.monotonic() if now is None else now
        reason = self.refusal(source, now, change_deg)
        if reason is not None:
            print(f"move: {source} refused ({reason})", file=sys.stderr, flush=True)
            return self.aim
        self._claim(source, now)
        with _Asking():
            self.aim = step()
        if source == "face lock" and self.person_lock.locked:
            self.person_lock.lock_yaw = self.aim[0]
        return self.aim


class NeverHolding:
    """The hold of a program that has no face to keep (the look-around survey, the reconnect sway)."""

    @staticmethod
    def holding(now):
        return False
