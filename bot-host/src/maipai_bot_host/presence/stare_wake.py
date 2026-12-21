"""Look to wake: a held look at the bot counts as speaking to it.

Pure and clock injected: it decides only. The body finds the head direction with its own camera and renders the wake.
"Look" is head direction, with eyes shut ruled out, not iris tracking. Every number is a design default, UNMEASURED
until the false wakes of a real room have been counted, so the setting (``robot.wake.stare``) is off by default.
"""

from __future__ import annotations

from dataclasses import dataclass

HOLD_S = {"low": 1.5, "medium": 1.0, "high": 0.7}  # how long a look must be held, by sensitivity
GRACE_S = 0.5  # a blink or a lost frame shorter than this does not end the look
COOLDOWN_S = 10.0
MAX_YAW_DEG = 15.0  # further round than this and the person is facing past the bot
MAX_PITCH_DEG = 20.0  # wider: a bot usually sits below the face
MIN_SIZE = 0.08  # face width as a share of the picture: smaller is across the room or on a screen
EPSILON_S = 1e-6


@dataclass(frozen=True)
class Look:
    """One face in one frame."""

    yaw_deg: float
    pitch_deg: float
    size: float
    eyes_open: bool = True


class StareWake:
    def __init__(self, sensitivity: str = "medium") -> None:
        self.hold_s = HOLD_S.get(sensitivity, HOLD_S["medium"])
        self._since: float | None = None
        self._seen = 0.0
        self._fired_at = float("-inf")
        self._spent = False

    def update(self, now: float, look: Look | None) -> bool:
        """True once, when a look has been held long enough."""
        facing = (
            look is not None
            and look.eyes_open
            and look.size >= MIN_SIZE
            and abs(look.yaw_deg) <= MAX_YAW_DEG
            and abs(look.pitch_deg) <= MAX_PITCH_DEG
        )
        if self._since is not None and now - self._seen > GRACE_S + EPSILON_S:
            self._since, self._spent = None, False
        if not facing:
            return False
        if self._since is None:
            self._since = now
        self._seen = now
        if self._spent or now - self._since + EPSILON_S < self.hold_s or now - self._fired_at < COOLDOWN_S:
            return False
        self._fired_at, self._spent = now, True
        return True
