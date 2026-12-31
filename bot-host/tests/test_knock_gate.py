"""The body's own move is masked, and the two knocks of a pair must come from the same side."""

from maipai_bot_host.hal.seam import ImuReading
from maipai_bot_host.presence.knock import KnockDetector


def _reading(x=0.0, z=9.81):
    return ImuReading(accelerometer=(x, 0.0, z), gyroscope=(0.0, 0.0, 0.0), quaternion=(1.0, 0.0, 0.0, 0.0), temperature_c=25.0)


def _replay(detector, jolts, *, start=10.0):
    hits = 0
    for i in range(200):
        now = start + i * 0.01
        hits += detector.update(_reading(x=jolts.get(i, 0.0)), now)
    return hits


def test_a_double_knock_from_one_side_fires():
    assert _replay(KnockDetector(), {20: 9.0, 60: 9.0}) == 1


def test_knocks_from_opposite_sides_do_not_pair():
    assert _replay(KnockDetector(), {20: 9.0, 60: -9.0}) == 0


def test_the_bodys_own_wake_move_gives_no_knock():
    detector = KnockDetector()
    detector.note_command(10.0, duration_s=1.0)
    assert _replay(detector, {20: 9.0, 60: 9.0}) == 0
    assert _replay(detector, {20: 9.0, 60: 9.0}, start=13.0) == 1
