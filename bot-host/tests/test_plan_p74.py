"""A body measures its own servo hiss once, keeps it in a file, and takes it out of what it hears later."""

from __future__ import annotations

import math

import numpy as np

from maipai_bot_host.presence.motor_noise import BLOCK_SAMPLES, MotorNoiseProfiler, load_profile

RATE = 16000


def _hiss(seconds: float, *, amp: float = 0.08) -> np.ndarray:
    rng = np.random.default_rng(7)
    return (amp * rng.standard_normal(int(seconds * RATE))).astype(np.float32)


def _music(seconds: float, *, tone_hz: float = 220.0, amp: float = 0.5) -> np.ndarray:
    t = np.arange(int(seconds * RATE)) / RATE
    period = 60.0 / 120.0
    envelope = np.exp(-np.mod(t, period) * 9.0)
    return (amp * envelope * (np.sin(2 * math.pi * tone_hz * t) + 0.5 * np.sin(4 * math.pi * tone_hz * t))).astype(np.float32)


def _blocks(audio: np.ndarray):
    for start in range(0, len(audio) - BLOCK_SAMPLES + 1, BLOCK_SAMPLES):
        yield audio[start : start + BLOCK_SAMPLES]


def _profile(path, *, motors_driving=True):
    profiler = MotorNoiseProfiler(path)
    profile = None
    for block in _blocks(_hiss(6.0)):
        if profiler.observe(block, motors_driving=motors_driving):
            profile = profiler.finish()
    return profile or profiler.finish()


def test_plan_p74_the_profile_is_made_once_and_survives_a_restart(tmp_path):
    path = tmp_path / "motor-noise.json"
    assert not path.exists()
    profile = _profile(path)
    assert profile is not None and profile.floor_rms > 0.0
    assert path.exists()
    again = load_profile(path)
    assert again is not None
    assert again.floor_rms == profile.floor_rms
    assert again.bands == profile.bands
    # A second run overwrites the same file instead of adding a second one.
    _profile(path)
    assert sorted(p.name for p in tmp_path.iterdir()) == ["motor-noise.json"]


def test_plan_p74_the_stored_hiss_comes_out_of_a_later_block(tmp_path):
    path = tmp_path / "motor-noise.json"
    profile = _profile(path)
    assert profile is not None
    stored = load_profile(path)
    assert stored is not None

    quiet = np.zeros(BLOCK_SAMPLES, dtype=np.float32)
    music_only = _music(0.032)
    mixed = np.clip(music_only + _hiss(0.032), -1.0, 1.0)
    cleaned = stored.subtract(mixed)

    def rms(arr):
        return float(np.sqrt(np.mean(arr * arr)))

    def loud(arr):
        return int(np.argmax(np.abs(np.fft.rfft(arr))))

    assert rms(cleaned) < rms(mixed)
    assert rms(cleaned) <= rms(music_only) * 1.001
    # The subtraction leaves the shape of the music alone: its loudest band stays the loudest.
    assert loud(cleaned) == loud(music_only)
    # An empty block comes back unchanged rather than raising.
    assert stored.subtract(quiet).size == quiet.size


def test_plan_p74_nothing_is_subtracted_before_a_profile_exists(tmp_path):
    path = tmp_path / "motor-noise.json"
    assert load_profile(path) is None
    profiler = MotorNoiseProfiler(path)
    blocks = list(_blocks(_hiss(0.5)))
    assert not any(profiler.observe(block) for block in blocks)  # motors resting teaches nothing
    assert profiler.ready is False
    assert profiler.finish() is None and not path.exists()
    for block in blocks:
        profiler.observe(block, motors_driving=True)
    assert profiler.ready is True
    assert profiler.finish() is not None and path.exists()
    # A broken file reads as no profile at all, so the bot starts fresh.
    path.write_text("broken", encoding="utf-8")
    assert load_profile(path) is None


def test_plan_p74_a_longer_block_loses_the_same_hiss(tmp_path):
    profile = _profile(tmp_path / "motor-noise.json")
    assert profile is not None
    short, long = _hiss(0.032), _hiss(0.256)
    left = [float(np.std(profile.subtract(b)) / np.std(b)) for b in (short, long)]
    assert abs(left[0] - left[1]) < 0.15
