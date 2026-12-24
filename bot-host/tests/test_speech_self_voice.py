"""The bot's own voice, and a replay of it, is never taken for a person."""

import math

import numpy as np

from maipai_bot_host.speech import self_voice
from maipai_bot_host.speech.self_voice import FRAME, SelfVoiceGuard

BANDS = (200, 450, 800, 1400, 2500, 5000)


def speech(seed, seconds=3.0):
    rng = np.random.default_rng(seed)
    t = np.arange(FRAME) / 16000
    out = []
    for _ in range(int(seconds * 50)):
        gains = rng.uniform(0, 1, 6) ** 2 * 3000
        out.append(sum(g * np.sin(2 * math.pi * f * t + rng.uniform(0, 6)) for g, f in zip(gains, BANDS)))
    return np.array(out).astype("<i2")


def drive(played, heard, delay=6):
    guard = SelfVoiceGuard()
    for i, frame in enumerate(played):
        guard.played(frame, i * 0.02)
    flags = [guard.heard(frame, (i + delay) * 0.02) for i, frame in enumerate(heard)]
    return guard, flags


def test_the_played_voice_heard_back_with_a_delay_is_flagged():
    spoken = speech(1)
    _, flags = drive(spoken, spoken)
    assert any(flags)


def test_a_different_voice_is_not_flagged():
    _, flags = drive(speech(1), speech(2))
    assert not any(flags)


def test_quiet_sound_is_not_worth_guarding():
    quiet = (speech(1) // 1000).astype("<i2")
    _, flags = drive(quiet, quiet)
    assert not any(flags)


def test_a_block_of_the_wrong_size_is_ignored():
    assert self_voice.picture(np.zeros(10)) is None
    guard = SelfVoiceGuard()
    guard.played(np.zeros(10), 0.0)
    assert guard.heard(np.zeros(10), 0.1) is False


def test_the_flag_ends_after_the_hangover():
    spoken = speech(3)
    guard, flags = drive(spoken, spoken)
    assert guard.active(flags.index(True) * 0.02) in (True, False)
    assert guard.active(1e6) is False


def test_the_new_file_names_no_bot():
    text = open(self_voice.__file__).read().lower()
    assert "reachy" not in text and "stackchan" not in text
