"""A body hears music over its own servo noise and starts to dance."""

from __future__ import annotations

import math

import numpy as np

from maipai_bot_host.presence.dance_beat import BLOCK_SAMPLES, DANCE_HOLD_S, DanceBeat

RATE = 16000


def _beat_track(seconds: float, *, bpm: float = 120.0, tone_hz: float = 220.0, amp: float = 0.6) -> np.ndarray:
    """A steady pulse train: a plucked tone on every beat, the shape most danceable music has."""
    n = int(seconds * RATE)
    t = np.arange(n) / RATE
    period = 60.0 / bpm
    phase = np.mod(t, period)
    envelope = np.exp(-phase * 9.0)
    return (amp * envelope * (np.sin(2 * math.pi * tone_hz * t) + 0.5 * np.sin(4 * math.pi * tone_hz * t))).astype(np.float32)


def _servo_hiss(seconds: float, *, amp: float = 0.08) -> np.ndarray:
    """Broadband chatter of the kind servos put into a microphone while they hold a pose."""
    rng = np.random.default_rng(11)
    n = int(seconds * RATE)
    return (amp * rng.standard_normal(n)).astype(np.float32)


def _blocks(audio: np.ndarray):
    for start in range(0, len(audio) - BLOCK_SAMPLES + 1, BLOCK_SAMPLES):
        yield audio[start : start + BLOCK_SAMPLES]


def _run(dance: DanceBeat, audio: np.ndarray, now: float, *, motors_driving: bool = False):
    """Feed whole blocks; returns (events with their times, time after the last block)."""
    events = []
    for block in _blocks(audio):
        got = dance.feed(block, now=now, motors_driving=motors_driving)
        if got is not None:
            events.append((got, now))
        now += BLOCK_SAMPLES / RATE
    return events, now


def test_music_heard_over_servo_noise_starts_a_dance():
    hiss = _servo_hiss(12.0)
    track = _beat_track(12.0)
    mixed = np.clip(track + hiss, -1.0, 1.0)
    dance = DanceBeat()
    events, _end = _run(dance, mixed, 100.0, motors_driving=True)
    assert [kind for kind, at in events] == ["start"], events
    assert dance.dancing is True
    assert dance.motor_floor > 0.0
    # The floor is learned from the driven blocks, and it is well under the level of the music.
    assert dance.motor_floor < 0.2


def test_the_dance_starts_only_once_the_music_has_been_held():
    track = _beat_track(6.0)
    dance = DanceBeat()
    events, end = _run(dance, track, 0.0)
    assert [kind for kind, at in events] == ["start"]
    assert events[0][1] >= DANCE_HOLD_S  # nothing before the hold is up
    assert end > DANCE_HOLD_S


def test_quiet_after_the_music_ends_stops_the_dance():
    track = _beat_track(8.0)
    quiet = np.zeros(int(8.0 * RATE), dtype=np.float32)
    dance = DanceBeat()
    events, _end = _run(dance, track, 0.0)
    events += _run(dance, quiet, len(track) / RATE)[0]
    assert [kind for kind, at in events] == ["start", "stop"]
    assert dance.dancing is False


def test_a_room_with_no_music_never_starts_a_dance():
    hiss = _servo_hiss(10.0)
    dance = DanceBeat()
    events, _end = _run(dance, hiss, 0.0, motors_driving=True)
    assert events == [], events
    assert dance.dancing is False


def test_the_servo_floor_does_not_climb_to_the_music_while_dancing():
    dance = DanceBeat()
    mixed = np.clip(_beat_track(20.0) + _servo_hiss(20.0), -1.0, 1.0)
    events, _end = _run(dance, mixed, 0.0, motors_driving=True)
    assert [kind for kind, at in events] == ["start"], events
    assert dance.motor_floor < 0.12
