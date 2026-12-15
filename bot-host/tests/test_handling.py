"""MOVE-HANDLE-01: fallen, upside down, moving fast and carried, and what the motors should do about it."""

import math

import pytest

from maipai_bot_host.hal.seam import ImuReading
from maipai_bot_host.presence.handling import HandlingMonitor, Posture, to_body_frame
from maipai_bot_host.presence.motion_state import MotionState

G = 9.81
UP = (0.0, 0.0, G)


def reading(accel=UP, gyro=(0.0, 0.0, 0.0)):
    return ImuReading(accelerometer=accel, gyroscope=gyro, quaternion=(1.0, 0.0, 0.0, 0.0), temperature_c=40.0)


def run(monitor, seconds, start, sample, rpy=None):
    """Feed 10 readings a second. Returns every report and the time after the last one."""
    reports = [monitor.update(sample, start + i / 10, head_rpy=rpy) for i in range(int(round(seconds * 10)))]
    return reports, start + seconds


def test_resting_upright_keeps_the_motors_on():
    reports, _ = run(HandlingMonitor(), 5, 0.0, reading())
    last = reports[-1]
    assert last.posture is Posture.UPRIGHT
    assert last.motion is MotionState.RESTING
    assert last.motors_on and not last.fallen and not last.moving_fast
    assert not any(r.ask_for_help for r in reports)


@pytest.mark.parametrize(
    "accel, posture",
    [
        ((0.0, 0.0, -G), Posture.UPSIDE_DOWN),
        ((-G, 0.0, 0.0), Posture.FACE_DOWN),
        ((G, 0.0, 0.0), Posture.ON_BACK),
        ((0.0, G, 0.0), Posture.ON_RIGHT_SIDE),
        ((0.0, -G, 0.0), Posture.ON_LEFT_SIDE),
    ],
)
def test_a_fall_turns_the_motors_off_and_asks_for_help_once(accel, posture):
    monitor = HandlingMonitor()
    _, t = run(monitor, 2, 0.0, reading())
    reports, _ = run(monitor, 10, t, reading(accel))
    assert reports[-1].posture is posture
    assert reports[-1].fallen and not reports[-1].motors_on
    assert sum(r.ask_for_help for r in reports) == 1


def test_help_is_asked_again_after_a_minute_on_the_floor():
    reports, _ = run(HandlingMonitor(), 70, 0.0, reading((G, 0.0, 0.0)))
    assert sum(r.ask_for_help for r in reports) == 2


def test_standing_it_up_again_turns_the_motors_back_on():
    monitor = HandlingMonitor()
    _, t = run(monitor, 5, 0.0, reading((G, 0.0, 0.0)))
    reports, _ = run(monitor, 5, t, reading())
    assert reports[-1].posture is Posture.UPRIGHT
    assert reports[-1].motors_on and not reports[-1].fallen


def test_being_picked_up_and_carried_turns_the_motors_off_until_it_is_put_down():
    monitor = HandlingMonitor()
    _, t = run(monitor, 2, 0.0, reading())
    moving, t = run(monitor, 3, t, reading(gyro=(0.0, 0.8, 0.0)))
    assert moving[-1].motion is MotionState.CARRIED
    assert moving[-1].holding and not moving[-1].motors_on and not moving[-1].fallen
    still, _ = run(monitor, 4, t, reading())
    assert still[-1].motors_on and not still[-1].holding


def test_fast_movement_is_reported_and_stops_the_motors():
    monitor = HandlingMonitor()
    _, t = run(monitor, 2, 0.0, reading())
    reports, t = run(monitor, 0.5, t, reading(gyro=(0.0, 0.0, 4.0)))
    assert reports[-1].moving_fast and not reports[-1].motors_on
    calm, _ = run(monitor, 5, t, reading())
    assert not calm[-1].moving_fast


def test_one_sharp_knock_is_not_fast_movement():
    monitor = HandlingMonitor()
    _, t = run(monitor, 2, 0.0, reading())
    report = monitor.update(reading((0.0, 0.0, G + 8.0)), t)
    assert not report.moving_fast and report.motors_on


def test_a_drop_turns_the_motors_off_at_once():
    monitor = HandlingMonitor()
    _, t = run(monitor, 2, 0.0, reading())
    report = monitor.update(reading((0.0, 0.0, 0.3)), t)
    assert report.motion is MotionState.FREEFALL and not report.motors_on


# Read from a real Reachy Mini Wireless asleep on a table on 2026-12-14: the sensor is in the head,
# which is tipped forward, and the robot itself is level.
ASLEEP_ACCEL = (-4.6097, 0.4239, 8.4587)
ASLEEP_RPY = (0.0395, 0.5213, -0.0449)


def test_a_sensor_in_the_head_reads_level_once_the_head_pose_is_taken_out():
    body = to_body_frame(reading(ASLEEP_ACCEL), ASLEEP_RPY)
    x, y, z = body.accelerometer
    assert abs(x) < 1.0 and abs(y) < 1.0 and z > 9.3


def test_the_robots_own_head_move_is_not_a_lift():
    monitor = HandlingMonitor()
    rate = 1.0  # rad/s nod, far above the carry threshold of 0.4
    for i in range(30):
        pitch = rate * i / 10
        if pitch > 0.5:
            pitch = 0.5
        nodding = 0 < i <= 5
        report = monitor.update(
            reading((-G * math.sin(pitch), 0.0, G * math.cos(pitch)), (0.0, rate if nodding else 0.0, 0.0)),
            i / 10,
            head_rpy=(0.0, pitch, 0.0),
        )
        assert report.motion is MotionState.RESTING, i
        assert report.posture is Posture.UPRIGHT and report.motors_on


def test_a_missing_reading_changes_nothing():
    monitor = HandlingMonitor()
    _, t = run(monitor, 3, 0.0, reading((G, 0.0, 0.0)))
    report = monitor.update(None, t)
    assert report.fallen and not report.motors_on and not report.ask_for_help
