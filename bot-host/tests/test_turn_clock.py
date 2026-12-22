"""The turn clock: a thinking motion at fixed times, a quiet end at 25 s, and a record of every wait (2026-12-22)."""

from maipai_bot_host.turn_clock import GIVE_UP_S, TurnClock, Wait


def make(grade="ready"):
    thoughts, gave_up, waits = [], [], []
    clock = TurnClock(thoughts.append, lambda: gave_up.append(1), waits.append, grade=grade)
    return clock, thoughts, gave_up, waits


def test_the_thinking_motion_runs_at_two_and_eight_seconds_and_the_turn_ends_at_twenty_five():
    clock, thoughts, gave_up, waits = make()
    clock.start(100.0)
    clock.tick(101.0)
    assert thoughts == []
    clock.tick(102.0)
    assert thoughts == [1]
    clock.tick(105.0)
    assert thoughts == [1]
    clock.tick(108.0)
    assert thoughts == [1, 2]
    clock.tick(120.0)
    assert gave_up == []
    clock.tick(100.0 + GIVE_UP_S)
    assert gave_up == [1] and thoughts == [1, 2]
    clock.tick(140.0)
    assert gave_up == [1]  # once
    clock.end(141.0)
    assert waits == [Wait(None, 41.0, 2, True, "ready")]


def test_a_busy_or_overloaded_home_starts_the_motion_sooner():
    for grade, first in (("busy", 1.0), ("overloaded", 1.0), ("ready", 2.0)):
        clock, thoughts, _, _ = make(grade)
        clock.start(0.0)
        clock.tick(first - 0.1)
        assert thoughts == []
        clock.tick(first)
        assert thoughts == [1], grade


def test_a_late_check_catches_up_but_never_runs_a_motion_after_the_turn_ended():
    clock, thoughts, gave_up, _ = make()
    clock.start(0.0)
    clock.tick(9.0)  # a loop that slept: both motions are due
    assert thoughts == [1, 2]
    clock.tick(30.0)
    assert thoughts == [1, 2] and gave_up == [1]


def test_sound_ends_the_wait_and_records_how_long_it_took():
    clock, thoughts, gave_up, waits = make()
    clock.start(10.0)
    clock.tick(13.0)
    clock.first_sound(14.5)
    assert not clock.waiting
    assert waits == [Wait(4.5, 4.5, 1, False, "ready")]
    clock.tick(40.0)
    assert gave_up == [] and thoughts == [1]


def test_a_second_start_while_waiting_changes_nothing_and_ending_twice_records_once():
    clock, _, _, waits = make()
    clock.start(0.0)
    clock.start(5.0)
    clock.end(6.0)
    clock.end(7.0)
    assert len(waits) == 1 and waits[0].total_s == 6.0


def test_a_body_or_log_that_fails_never_stops_the_clock():
    def boom(*_):
        raise RuntimeError("no motor")

    clock = TurnClock(boom, lambda: boom(), lambda wait: boom(), clock=lambda: 0.0)
    clock.start(0.0)
    clock.tick(30.0)
    clock.end(31.0)
    assert not clock.waiting


def test_an_unknown_grade_is_ignored():
    clock, _, _, _ = make("busy")
    clock.set_grade("sideways")
    assert clock.grade == "busy"
    clock.set_grade("overloaded")
    assert clock.grade == "overloaded"
