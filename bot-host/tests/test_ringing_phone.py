"""A phone ringing in the room is found by ear from the microphone alone."""

from __future__ import annotations

import numpy as np
import pytest

from maipai_bot_host.speech.ringing_phone import RATE, RingingPhoneDetector

BLOCK = 1280


def _t(seconds):
    return np.arange(int(seconds * RATE)) / RATE


def _pattern(pieces, repeats, tones=(440.0, 480.0), amp=0.2):
    """``pieces`` is (on seconds, off seconds) pairs, played ``repeats`` times."""
    out = []
    for _ in range(repeats):
        for on, off in pieces:
            out.append(amp * sum(np.sin(2 * np.pi * f * _t(on)) for f in tones))
            out.append(np.zeros(int(off * RATE)))
    return (np.concatenate(out) * 32767).astype(np.int16)


def _rings(audio):
    detector = RingingPhoneDetector()
    return sum(detector.accept(audio[i : i + BLOCK]) for i in range(0, len(audio) - BLOCK + 1, BLOCK))


@pytest.mark.parametrize("pieces", [[(2.0, 4.0)], [(0.4, 0.2), (0.4, 2.0)], [(1.0, 3.0)]])
def test_common_ring_patterns_are_found_on_the_third_burst(pieces):
    assert _rings(_pattern(pieces, 2)) == 0
    assert _rings(_pattern(pieces, 3)) == 1


def test_a_ring_over_room_hiss_is_found():
    audio = _pattern([(2.0, 4.0)], 3)
    hiss = (np.random.default_rng(1).standard_normal(audio.size) * 500).astype(np.int16)
    assert _rings(audio + hiss) == 1


def test_beeps_alarms_music_speech_and_uneven_tones_are_not_a_ring():
    assert _rings(_pattern([(0.3, 0.7)], 20, tones=(1000.0,))) == 0  # oven beeps
    assert _rings(_pattern([(0.5, 0.5), (0.5, 0.5), (0.5, 1.5)], 6, tones=(2200.0,))) == 0  # alarm pulses
    assert _rings(_pattern([(20.0, 0.0)], 1)) == 0  # one long tone
    assert _rings(_pattern([(1.5, 2.0), (1.5, 6.0)], 3)) == 0  # no steady beat
    assert _rings(np.concatenate([_pattern([(1.5, 3.0)], 1, tones=(f,)) for f in (400.0, 700.0, 1100.0)])) == 0
    noise = (np.random.default_rng(2).standard_normal(RATE * 20) * 4000).astype(np.int16)
    assert _rings(noise) == 0
    assert _rings(np.zeros(RATE * 20, dtype=np.int16)) == 0
