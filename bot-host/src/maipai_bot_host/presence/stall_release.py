"""A joint that stands far behind its command while nothing moves it gets its torque taken off, and gets it back once it follows.

``presence/motor_health.py`` watches the whole body for a servo that never follows and climbs a recovery ladder. This is the
finer, per-joint rule underneath it: a position-only servo makes its torque from the lead alone, so a joint that is held or
pushed away from where it was commanded keeps straining against whatever holds it. Once the gap is past ``STALL_GAP_RAD`` for
``STALL_S`` with no move still running (``settle_until`` has passed), the named motors go limp through ``limp(names)``; when the
present pose comes back inside ``FOLLOW_TOLERANCE_RAD`` the torque returns through ``hold(names)``, and the cycle may run again
after ``REARM_S`` of following. Pure logic: the bus reads, the clock and the two motor calls are injected."""

from __future__ import annotations

import math
import time
from collections.abc import Callable, Iterable
from dataclasses import dataclass
from typing import Any

from maipai_bot_host.hal.seam import AntennaPositions, HeadPose
from maipai_bot_host.presence.motor_types import Commanded

STALL_GAP_RAD = math.radians(25.0)  # this far behind the command counts as stalled, not trailing
STALL_S = 5.0  # ...for this long before the torque comes off
FOLLOW_TOLERANCE_RAD = 0.1  # back inside this gap and the joint counts as following again
REARM_S = 2.0  # this much following before the next stall may take the torque off


@dataclass(frozen=True)
class PresentPose:
    """What the body reports right now: the head pose, the antennas and the body yaw, each optional."""

    pose: HeadPose | None = None
    antennas: AntennaPositions | None = None
    body_yaw: float | None = None


def gap_rad(commanded: Commanded, present: PresentPose) -> float:
    """The largest angular gap between the commanded target and the present pose, on the axes both carry."""
    gaps = [0.0]
    if commanded.pose is not None and present.pose is not None:
        gaps += [
            abs(commanded.pose.yaw - present.pose.yaw),
            abs(commanded.pose.pitch - present.pose.pitch),
            abs(commanded.pose.roll - present.pose.roll),
        ]
    if commanded.antennas is not None and present.antennas is not None:
        gaps += [abs(commanded.antennas.left - present.antennas.left), abs(commanded.antennas.right - present.antennas.right)]
    if commanded.body_yaw is not None and present.body_yaw is not None:
        gaps.append(abs(commanded.body_yaw - present.body_yaw))
    return max(gaps)


class StallRelease:
    """One tick per motion-loop step. ``limp(names)`` takes the torque off those motors; ``hold(names)`` puts it back on."""

    def __init__(
        self,
        *,
        commanded: Callable[[], Commanded | None],
        present: Callable[[], PresentPose | None],
        limp: Callable[[list[str]], Any],
        hold: Callable[[list[str]], Any],
        names: Iterable[str] = (),
        clock: Callable[[], float] = time.monotonic,
        gap_threshold_rad: float = STALL_GAP_RAD,
        stall_s: float = STALL_S,
        follow_tolerance_rad: float = FOLLOW_TOLERANCE_RAD,
        rearm_s: float = REARM_S,
    ) -> None:
        self._commanded, self._present = commanded, present
        self._limp, self._hold = limp, hold
        self.names = list(names)
        self.clock = clock
        self.gap_threshold_rad = float(gap_threshold_rad)
        self.stall_s = float(stall_s)
        self.follow_tolerance_rad = float(follow_tolerance_rad)
        self.rearm_s = float(rearm_s)
        self.limped = False
        self._stall_since: float | None = None
        self._following_since: float | None = None

    def status(self) -> dict[str, Any]:
        return {"motors_limp": bool(self.limped)}

    def reset(self) -> None:
        """Forget the episode, putting the torque back first if it was taken off."""
        if self.limped:
            self._hold(list(self.names))
        self._stall_since = None
        self._following_since = None
        self.limped = False

    def tick(self, *, held: bool = False) -> None:
        """One read in, one decision out. While the body is held by a person nothing here acts: the hand owns the joints."""
        now = self.clock()
        commanded = self._commanded()
        if held or commanded is None or now < commanded.settle_until:
            # Time spent held or moving counts toward neither a stall nor a recovery.
            self._stall_since = self._following_since = None
            return
        present = self._present()
        if present is None:
            return
        gap = gap_rad(commanded, present)
        # At or past the threshold counts as stalled; below it the joint merely trails.
        if gap >= self.gap_threshold_rad:
            self._following_since = None
            if self._stall_since is None:
                self._stall_since = now
            if not self.limped and now - self._stall_since >= self.stall_s:
                self.limped = True
                self._limp(list(self.names))
            return
        if self._stall_since is not None:
            self._stall_since = None
        if not self.limped:
            self._following_since = None
            return
        # Following again: the torque comes back once the joint has held close for a moment. The clock starts on the
        # first read that is actually close, so trailing reads in between do not eat into the re-arm window.
        if gap <= self.follow_tolerance_rad:
            if self._following_since is None:
                self._following_since = now
        else:
            self._following_since = None
        if self._following_since is not None and now - self._following_since > self.rearm_s:
            self.limped = False
            self._following_since = None
            self._hold(list(self.names))
