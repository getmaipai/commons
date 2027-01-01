"""Soft tones around a wake (capability-free rule shared by every bot with a speaker)."""

import numpy as np

from maipai_bot_host.speech import chirps, turn_tones


def _tones():
    played: list[str] = []
    return turn_tones.TurnTones(played.append), played


def test_plan_rv3_a_wake_word_turn_and_a_soft_wake_each_get_one_thinking_tone():
    for woke in ("wake_word", "antenna", "soft_word", "stare"):
        tones, played = _tones()
        tones.wake(woke)
        tones.state("listening")
        assert played == []  # still hearing the person
        tones.state("thinking")
        tones.state("speaking")
        tones.state("listening")
        tones.state("thinking")  # a later turn of the same conversation stays quiet
        assert played == [turn_tones.THINKING], woke


def test_plan_rv3_no_tone_before_a_wake_or_for_a_wake_the_robot_started_itself():
    tones, played = _tones()
    tones.state("thinking")
    for woke in (None, "", "announce"):
        tones.wake("wake_word")
        tones.wake(woke)  # what came next was not a person's wake
        tones.state("thinking")
    assert played == []


def test_plan_rv3_a_soft_wake_that_home_drops_makes_no_sound():
    tones, played = _tones()
    tones.wake("soft_word")
    tones.state("listening")  # Home never thinks about words not meant for the robot
    tones.end()
    tones.state("thinking")
    assert played == []


def test_the_thinking_tone_is_short_and_soft():
    wave = turn_tones.render(turn_tones.THINKING)
    assert wave.dtype == np.float32 and 0.0 < np.abs(wave).max() <= chirps.PEAK / 2 + 1e-6
    assert len(wave) <= 0.4 * chirps.RATE and wave[0] == 0.0
