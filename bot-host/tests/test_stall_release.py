"""A joint held well off its command goes limp after five seconds and gets its torque back once it follows."""

from __future__ import annotations

import math

from maipai_bot_host.hal.seam import AntennaPositions, HeadPose
from maipai_bot_host.presence.motor_types import Commanded
from maipai_bot_host.presence.stall_release import REARM_S, STALL_GAP_RAD, STALL_S, PresentPose, StallRelease

DEG25 = math.radians(25.0)


class Clock:
    def __init__(self, now: float = 1000.0) -> None:
        self.now = now

    def __call__(self) -> float:
        return self.now


def rig(target_yaw=0.0, present_yaw=None, *, settle_until=-math.inf, names=("stewart_3", "nova_1")):
    """A watchdog over one head axis. Returns (watch, clock, limp calls, hold calls); the pose read stays swappable."""
    clock = Clock()
    limps: list[list[str]] = []
    holds: list[list[str]] = []
    seen = {"yaw": present_yaw if present_yaw is not None else target_yaw}

    def read():
        return PresentPose(pose=HeadPose(yaw=seen["yaw"]))

    watch = StallRelease(
        commanded=lambda: Commanded(pose=HeadPose(yaw=target_yaw), antennas=None, body_yaw=None, settle_until=settle_until),
        present=read,
        limp=limps.append,
        hold=holds.append,
        names=names,
        clock=clock,
    )
    return watch, clock, limps, holds, seen


def test_a_twenty_five_degree_gap_for_five_seconds_limps():
    watch, clock, limps, _, _seen = rig(target_yaw=0.0, present_yaw=DEG25)
    for _ in range(51):  # the gap opens on the first read, so the fifty-first tick is exactly STALL_S old
        clock.now += 0.1
        watch.tick()
    assert limps == [["stewart_3", "nova_1"]]
    assert watch.status()["motors_limp"] is True


def test_a_joint_that_trails_by_less_than_the_gap_never_limps():
    watch, clock, limps, _, _seen = rig(target_yaw=0.0, present_yaw=DEG25 * 0.9)
    for _ in range(100):
        clock.now += 0.1
        watch.tick()
    assert limps == []


def test_the_torque_comes_back_once_the_joint_follows_and_stays_close():
    watch, clock, limps, holds, seen = rig(target_yaw=0.0, present_yaw=DEG25)
    for _ in range(51):
        clock.now += 0.1
        watch.tick()
    assert len(limps) == 1
    # The hand lets go: the pose snaps back to the command.
    seen["yaw"] = 0.0
    for _ in range(int(REARM_S / 0.1) + 1):
        clock.now += 0.1
        watch.tick()
    assert holds == [["stewart_3", "nova_1"]]
    assert watch.status()["motors_limp"] is False
    # Still following: no second limp cycle until a new stall builds up again.
    for _ in range(10):
        clock.now += 0.1
        watch.tick()
    assert len(limps) == 1


def test_a_move_still_running_delays_the_clock_but_not_the_release():
    watch, clock, limps, _, _seen = rig(target_yaw=0.0, present_yaw=DEG25, settle_until=1004.0)
    for _ in range(39):  # four seconds of the goto still running: the stall clock has not started
        clock.now += 0.1
        watch.tick()
    assert limps == []
    for _ in range(51):  # the goto ends; from this first stalled read, five seconds later the torque is off
        clock.now += 0.1
        watch.tick()
    assert len(limps) == 1


def test_being_held_by_a_person_freezes_the_watch():
    watch, clock, limps, _, _seen = rig(target_yaw=0.0, present_yaw=DEG25)
    for _ in range(30):
        clock.now += 0.1
        watch.tick(held=True)
    for _ in range(21):
        clock.now += 0.1
        watch.tick()
    assert limps == []  # the three held seconds counted for nothing


def test_the_gap_reads_the_worst_axis_only_when_both_carry_it():
    from maipai_bot_host.presence.stall_release import gap_rad

    both = Commanded(
        pose=HeadPose(yaw=0.0, pitch=0.0, roll=0.0),
        antennas=AntennaPositions(left=0.0, right=0.0),
        body_yaw=0.0,
        settle_until=-math.inf,
    )
    apart = PresentPose(pose=HeadPose(yaw=math.radians(10)), antennas=AntennaPositions(left=math.radians(30), right=0.0), body_yaw=0.0)
    assert abs(gap_rad(both, apart) - math.radians(30)) < 1e-9
    head_only = Commanded(pose=HeadPose(yaw=0.0), antennas=None, body_yaw=None, settle_until=-math.inf)
    assert gap_rad(head_only, PresentPose(antennas=AntennaPositions(left=1.0, right=0.0))) == 0.0
    assert STALL_GAP_RAD > 0.0 and STALL_S == 5.0


def test_time_spent_held_does_not_count_toward_a_stall_already_begun():
    watch, clock, limps, _, _seen = rig(target_yaw=0.0, present_yaw=DEG25)
    watch.tick()
    clock.now += STALL_S * 2
    watch.tick(held=True)
    watch.tick()
    assert limps == []


def test_reset_puts_the_torque_back():
    watch, clock, _, holds, _seen = rig(target_yaw=0.0, present_yaw=DEG25)
    for _ in range(51):
        clock.now += 0.1
        watch.tick()
    watch.reset()
    assert holds == [["stewart_3", "nova_1"]] and watch.status()["motors_limp"] is False
