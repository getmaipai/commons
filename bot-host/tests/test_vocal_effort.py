"""HUM-71: the robot's effort rule gives the Stack's answers, and a whisper lowers the volume."""

from __future__ import annotations

import numpy as np
import pytest

from maipai_bot_host.speech.vocal_effort import EffortVolume, vocal_effort

RATE = 16_000


def _tone(hz: float, amplitude: float) -> np.ndarray:
    return amplitude * np.sin(2 * np.pi * hz * np.arange(RATE) / RATE)


def _noise() -> np.ndarray:
    state, out = 17, []
    for _ in range(RATE):
        state = (state * 48271) % 0x7FFFFFFF
        out.append((state / 0x7FFFFFFF - 0.5) * 0.06)
    return np.array(out, dtype=np.float32)


def test_the_stacks_vectors():
    assert vocal_effort(_tone(200, 0.15), RATE) == "normal"
    assert vocal_effort(_noise(), RATE) == "whisper"
    assert vocal_effort(np.zeros(RATE), RATE) == "unknown"


def test_quiet_voiced_is_soft_bright_high_voice_is_raised_and_a_clip_too_short_is_unknown():
    assert vocal_effort(_tone(200, 0.01), RATE) == "soft"
    assert vocal_effort(_tone(250, 0.2) + _tone(3000, 0.15), RATE) == "raised"
    assert vocal_effort(_tone(200, 0.15)[: RATE // 4], RATE) == "unknown"


def test_a_whisper_lowers_the_volume_until_a_normal_line():
    volume = EffortVolume(0.8)
    assert volume.after_utterance("whisper") == {"type": "effort", "value": "whisper"}
    assert volume.volume == pytest.approx(0.32)
    for effort in ("soft", "unknown"):
        volume.after_utterance(effort)
        assert volume.volume == pytest.approx(0.32)
    volume.after_utterance("normal")
    assert volume.volume == 0.8
