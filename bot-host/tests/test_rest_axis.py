"""P80: a body learns where down is for it, and reads a pick-up against that instead of against level."""

import math

from maipai_bot_host.hal.seam import ImuReading
from maipai_bot_host.presence.motion_state import GRAVITY_M_S2, MotionState, MotionStateMachine
from maipai_bot_host.presence.rest_axis import LIFT_HOLD_S, REST_MEMORY, RestAxis

# A shelf tilted 60 degrees about the body's y axis: gravity lands mostly on x, not on z.
SHELF_TILT_DEG = 60.0
SHELF_ACCEL = (GRAVITY_M_S2 * math.sin(math.radians(SHELF_TILT_DEG)), 0.0, GRAVITY_M_S2 * math.cos(math.radians(SHELF_TILT_DEG)))
LEVEL_ACCEL = (0.0, 0.0, GRAVITY_M_S2)
MOVING_GYRO = (0.6, 0.2, -0.4)
HELD_ACCEL = (2.0, -3.0, 11.0)


def reading(accel=LEVEL_ACCEL, gyro=(0.0, 0.0, 0.0)):
    return ImuReading(accelerometer=accel, gyroscope=gyro, quaternion=(1.0, 0.0, 0.0, 0.0), temperature_c=40.0)


def feed(axis, samples, start, hz=10.0):
    """Feed one reading every 1/hz second. Returns the reports and the time after the last one."""
    reports = [axis.observe(sample, start + i / hz) for i, sample in enumerate(samples)]
    return reports, start + len(samples) / hz


def tilt_of(direction):
    dx, _dy, dz = direction
    return math.degrees(math.atan2(dx, dz))


def test_a_body_sitting_on_a_tilted_shelf_is_not_lifted():
    axis = RestAxis()
    reports, t = feed(axis, [reading(SHELF_ACCEL)] * 30, 0.0)
    last = reports[-1]
    assert last.learned
    assert not last.lifting
    assert last.tilt_from_rest_deg < 1.0
    assert last.deviation_m_s2 < 0.2
    # The rest it learned is the shelf's own tilt, not the world's vertical.
    assert abs(tilt_of(last.rest_direction) - SHELF_TILT_DEG) < 0.5
    assert t > 0.0


def test_a_hand_pick_up_reads_as_lifting_once_the_rest_is_known():
    axis = RestAxis()
    _, t = feed(axis, [reading(SHELF_ACCEL)] * 30, 0.0)
    reports, _ = feed(axis, [reading(HELD_ACCEL, MOVING_GYRO)] * 10, t)
    assert reports[0].lifting is False
    assert any(r.lifting for r in reports[1:])
    assert reports[-1].lifting
    assert reports[-1].deviation_m_s2 > 1.0


def test_nothing_counts_as_lifted_before_the_rest_is_learned():
    axis = RestAxis()
    reports, t = feed(axis, [reading(HELD_ACCEL, MOVING_GYRO)] * 2, 0.0)
    assert all(not r.learned for r in reports)
    assert all(not r.lifting for r in reports)
    # A pause in the hand teaches it the rest; from then on the same hold reads as a lift.
    paused, t = feed(axis, [reading(HELD_ACCEL)] * 6, t)
    assert paused[-1].learned
    reports, _ = feed(axis, [reading(LEVEL_ACCEL, MOVING_GYRO)] * 10, t)
    # The lift only counts once it has held for LIFT_HOLD_S, so the first samples are still quiet.
    assert sum(r.lifting for r in reports) == len(reports) - int(round(LIFT_HOLD_S * 10))
    assert reports[-1].lifting


def test_a_new_spot_is_learnt_after_the_body_is_put_down_somewhere_else():
    axis = RestAxis()
    _, t = feed(axis, [reading(SHELF_ACCEL)] * 30, 0.0)
    carried, t = feed(axis, [reading(HELD_ACCEL, MOVING_GYRO)] * 20, t)
    assert all(r.lifting for r in carried[-3:])
    reports, _ = feed(axis, [reading(LEVEL_ACCEL)] * 90, t)
    assert reports[-1].tilt_from_rest_deg < 5.0
    assert not reports[-1].lifting


def test_a_missing_reading_changes_nothing():
    axis = RestAxis()
    _, t = feed(axis, [reading(SHELF_ACCEL)] * 30, 0.0)
    before = axis.observe(None, t)
    after = axis.observe(reading(SHELF_ACCEL), t)
    assert before.learned == after.learned
    assert before.rest_direction == after.rest_direction
    assert before.tilt_from_rest_deg == after.tilt_from_rest_deg


def test_the_lift_window_matches_the_motion_machine_that_follows_it():
    axis = RestAxis()
    machine = MotionStateMachine()
    _, t = feed(axis, [reading(SHELF_ACCEL)] * 30, 0.0)
    states = []
    reports = []
    for i in range(30):
        now = t + i / 10.0
        reports.append(axis.observe(reading(HELD_ACCEL, MOVING_GYRO), now))
        states.append(machine.update(reading(HELD_ACCEL, MOVING_GYRO), now))
    assert states[0] is MotionState.RESTING
    assert states[-1] is MotionState.CARRIED
    # The learned rest and the fixed threshold agree on when the pick-up started.
    axis_at = next(i for i, r in enumerate(reports) if r.lifting)
    machine_at = next(i for i, s in enumerate(states) if s is not MotionState.RESTING)
    assert abs(axis_at - machine_at) <= 1
    assert REST_MEMORY > 1


def test_a_hand_holding_steady_is_not_learned_as_rest_at_once():
    axis = RestAxis()
    _, t = feed(axis, [reading(SHELF_ACCEL)] * 30, 0.0, hz=20.0)
    held, _ = feed(axis, [reading(LEVEL_ACCEL)] * 40, t, hz=20.0)
    assert held[-1].lifting
