"""The shared body cues (capability body_cues), moved from the Reachy agent with their tests: planned steps only, no robot."""

import math

import pytest

from maipai_bot_host.presence import cue_runner
from maipai_bot_host.presence.cue_runner import CueLimits, CueRunner, bearing_yaw_deg

LIMITS = CueLimits(move_settle_s=0.6, turn_min_deg=3.0)
LIMIT = 165.0
AIM = (0.0, -10.0)


# ---------------------------------------------------------------- bearing


def test_a_bearing_from_home_becomes_a_head_yaw_in_degrees():
    assert bearing_yaw_deg(math.pi / 2, LIMIT) == pytest.approx(0.0)
    assert bearing_yaw_deg(math.pi / 4, LIMIT) == pytest.approx(45.0)
    assert bearing_yaw_deg(3 * math.pi / 4, LIMIT) == pytest.approx(-45.0)
    assert bearing_yaw_deg(-math.pi, LIMIT) == pytest.approx(-90.0)  # 270 degrees wraps to -90
    assert bearing_yaw_deg(-math.pi / 2, LIMIT) == pytest.approx(LIMIT)  # 180 is held to the yaw limit


def test_a_missing_or_broken_bearing_is_none():
    for bad in (None, float("nan"), float("inf"), "left", True):
        assert bearing_yaw_deg(bad) is None


# ---------------------------------------------------------------- notice


def test_notice_glances_at_the_speaker_for_a_second_and_goes_back():
    runner = CueRunner(LIMITS)
    assert runner.active() is False
    assert runner.start("notice", 40.0, AIM, 100.0) is None
    assert runner.active() is True
    assert runner.due(100.0) == [("head", 40.0, -10.0, 0.0, 0.8)]
    assert runner.due(101.79) == []  # still holding the glance
    assert runner.due(101.81) == [("turn", 0.0, -10.0, 0.8)]  # back to where it was looking
    assert runner.active() is False
    assert runner.busy_until == pytest.approx(101.8 + 2 * 0.8 + LIMITS.move_settle_s)


def test_a_far_glance_takes_longer_to_get_there():
    runner = CueRunner(LIMITS)
    runner.start("notice", 120.0, AIM, 100.0)
    assert runner.due(100.0) == [("head", 120.0, -10.0, 0.0, 2.0)]  # 120 degrees at 60 degrees a second


def test_notice_needs_somewhere_to_look():
    runner = CueRunner(LIMITS)
    assert runner.start("notice", None, AIM, 100.0) == "no bearing"
    assert runner.start("notice", 5.0, AIM, 100.0) == "already looking"
    assert runner.active() is False


# ---------------------------------------------------------------- offer


def test_offer_turns_tilts_holds_two_seconds_and_relaxes():
    runner = CueRunner(LIMITS)
    assert runner.start("offer", 90.0, AIM, 100.0) is None
    assert runner.due(100.0) == [("turn", 90.0, -10.0, 1.0)]
    assert runner.due(101.09) == []
    assert runner.due(101.11) == [("head", 90.0, -10.0, cue_runner.OFFER_TILT_DEG, 0.4)]
    assert runner.active() is True
    assert runner.due(103.49) == []  # tilt held: 0.4 s to get there, then 2.0 s
    assert runner.due(103.51) == [("turn", 0.0, -10.0, 1.0)]  # nobody took it: level the head and look away
    assert runner.active() is False
    assert runner.busy_until == pytest.approx(103.5 + 2 * 1.0 + LIMITS.move_settle_s)
    assert cue_runner.OFFER_HOLD_S == 2.0
    assert 0 < cue_runner.OFFER_TILT_DEG <= cue_runner.ROLL_LIMIT_DEG


def test_offer_at_someone_already_faced_only_tilts():
    for bearing in (1.0, None):
        runner = CueRunner(LIMITS)
        assert runner.start("offer", bearing, AIM, 100.0) is None
        assert runner.due(100.0) == [("head", 0.0, -10.0, cue_runner.OFFER_TILT_DEG, 0.4)]
        assert runner.due(102.39) == []
        assert runner.due(102.41) == [("turn", 0.0, -10.0, 0.6)]
        assert runner.active() is False


def test_relax_levels_the_head_and_stays_on_the_person():
    runner = CueRunner(LIMITS)
    runner.start("offer", 90.0, AIM, 100.0)
    runner.due(100.0)
    runner.due(101.11)
    assert runner.start("relax", None, (90.0, -10.0), 101.5) is None
    assert runner.due(101.5) == [("turn", 90.0, -10.0, 0.5)]
    assert runner.active() is False
    assert runner.due(110.0) == []  # the look away was dropped


def test_relax_with_no_offer_does_nothing():
    runner = CueRunner(LIMITS)
    assert runner.start("relax", None, AIM, 100.0) == "nothing to relax"
    runner.start("notice", 40.0, AIM, 100.0)
    assert runner.start("relax", None, AIM, 100.2) == "nothing to relax"
    assert runner.due(100.2) == [("head", 40.0, -10.0, 0.0, 0.8)]  # the glance goes on


# ---------------------------------------------------------------- when not to


def test_a_blocked_cue_does_not_start():
    runner = CueRunner(LIMITS)
    for reason in ("speaking", "looking around", "searching"):
        assert runner.start("offer", 90.0, AIM, 100.0, blocked=reason) == reason
        assert runner.start("notice", 40.0, AIM, 100.0, blocked=reason) == reason
    assert runner.active() is False
    assert runner.due(200.0) == []


def test_one_cue_at_a_time_and_a_gap_between_them():
    runner = CueRunner(LIMITS)
    runner.start("notice", 40.0, AIM, 100.0)
    assert runner.start("offer", 90.0, AIM, 100.2) == "busy"
    runner.due(101.81)
    assert runner.active() is False
    assert runner.start("notice", 40.0, AIM, 100.0 + cue_runner.CUE_GAP_S - 0.1) == "too soon"
    assert runner.start("notice", 40.0, AIM, 100.0 + cue_runner.CUE_GAP_S) is None


def test_an_unknown_cue_is_refused():
    assert cue_runner.CUES == ("notice", "offer", "relax")
    assert CueRunner(LIMITS).start("wave", 40.0, AIM, 100.0) == "unknown cue"


def test_cancel_drops_everything_left():
    runner = CueRunner(LIMITS)
    runner.start("offer", 90.0, AIM, 100.0)
    runner.due(100.0)
    runner.cancel()
    assert runner.active() is False
    assert runner.due(200.0) == []


# ---------------------------------------------------------------- moving the robot
