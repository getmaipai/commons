"""Shared move planning (capability move_plan): duration stretch, the speed ceiling and the minimum gap between two sends."""

import pytest

from maipai_bot_host.motion_plan import MoveRefused, MoveSpacing, SpeedCeiling, plan_duration

LIMITS = {"max_deg_per_s": 120.0, "max_accel_deg_s2": 150.0}


def test_a_fast_move_is_stretched_never_refused_and_a_slow_one_is_left_alone():
    assert plan_duration(0.0, 120.0, 0.5, **LIMITS) >= 1.5 * 120.0 / 120.0
    assert plan_duration(0.0, 1.0, 10.0, **LIMITS) == 10.0
    assert plan_duration(5.0, 5.0, 0.3, **LIMITS) == 0.3


def test_the_ceiling_never_lets_a_target_run_faster_than_its_limit():
    t = [0.0]
    ceiling = SpeedCeiling(60.0, clock=lambda: t[0])
    pos = 0.0
    ceiling.step([0.0], [pos])
    for _ in range(50):
        t[0] += 0.05
        sent = ceiling.step([90.0], [pos])[0]
        assert sent - pos <= 60.0 * 0.05 + 1e-9
        pos = sent
    assert pos > 100.0 * 0 and pos <= 90.0 + 1e-9


def test_a_stalled_loop_never_buys_a_big_step_and_another_programs_move_rebases():
    t = [0.0]
    ceiling = SpeedCeiling(60.0, clock=lambda: t[0])
    ceiling.step([0.0], [0.0])
    t[0] += 30.0
    assert ceiling.step([90.0], [0.0])[0] <= 60.0 * 0.1 + 1e-9  # a 30 s pause counts as 0.1 s
    assert ceiling.step([None], [0.0]) == [None]
    t[0] += 0.05
    far = ceiling.step([10.0], [80.0])[0]  # the body is far from the last target: start from where it is
    assert far == pytest.approx(80.0 - 60.0 * 0.05)


def test_two_sends_of_one_kind_need_a_gap():
    t = [0.0]
    spacing = MoveSpacing(10.0, clock=lambda: t[0])
    spacing.check("wake_up")
    spacing.check("enable")
    t[0] = 4.0
    with pytest.raises(MoveRefused, match="wake_up was sent 4 s ago"):
        spacing.check("wake_up")
    t[0] = 11.0
    spacing.check("wake_up")


def test_a_clear_ends_the_window_so_a_wake_after_a_lift_can_enable():
    t = [0.0]
    spacing = MoveSpacing(10.0, clock=lambda: t[0])
    spacing.check("enable")                  # the robot is set down and its motors come on
    t[0] = 3.0
    spacing.clear("enable")                  # it is lifted: the motors go off
    t[0] = 7.0
    spacing.check("enable")                  # a wake 7 s after the first enable must not be refused


def test_two_enables_with_no_off_between_are_still_spaced():
    t = [0.0]
    spacing = MoveSpacing(10.0, clock=lambda: t[0])
    spacing.check("enable")
    t[0] = 7.0
    with pytest.raises(MoveRefused):
        spacing.check("enable")
    spacing.clear("wake_up")                 # clearing another kind changes nothing
    with pytest.raises(MoveRefused):
        spacing.check("enable")
    spacing.clear("never_sent")              # clearing a kind never sent is fine
