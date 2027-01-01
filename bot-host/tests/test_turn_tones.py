"""Soft tones around a wake (capability-free rule shared by every bot with a speaker)."""

import subprocess
import sys

from maipai_bot_host.speech import turn_tones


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


def test_the_thinking_ping_is_very_soft_mostly_silence_and_loops_cleanly():
    wave = turn_tones.render(turn_tones.THINKING)
    assert len(wave) == int(turn_tones.LOOP_S * turn_tones.RATE)
    assert abs(max(map(abs, wave)) - turn_tones.PEAK) < 1e-9 and turn_tones.PEAK <= 0.08
    assert wave[0] == 0.0 and abs(wave[-1]) < 1e-3  # a repeat makes no click
    sounding = sum(1 for sample in wave if abs(sample) > 0.004) / len(wave)
    assert sounding < 0.25  # one soft ping, then quiet


def test_the_ping_repeats_until_home_stops_thinking_or_the_session_ends():
    for after in ("speaking", "listening", "end", "wake"):
        log: list[str] = []
        tones = turn_tones.TurnTones(lambda sound: log.append(f"play {sound}"), lambda sound: log.append(f"stop {sound}"))
        tones.wake("wake_word")
        tones.state("listening")
        assert log == []  # listening is silent
        tones.state("thinking")
        tones.state("thinking")  # Home repeats its state: the ping is not started twice
        assert log == ["play thinking"]
        if after == "end":
            tones.end()
        elif after == "wake":
            tones.wake("announce")
        else:
            tones.state(after)
        assert log == ["play thinking", "stop thinking"], after
        tones.state("listening")
        tones.end()
        assert log == ["play thinking", "stop thinking"], after  # stopped once


def test_the_module_needs_no_numpy():
    code = "import sys; from maipai_bot_host.speech import turn_tones; turn_tones.render('thinking'); print('numpy' in sys.modules)"
    done = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, timeout=60)
    assert done.returncode == 0 and done.stdout.strip() == "False", done.stderr
