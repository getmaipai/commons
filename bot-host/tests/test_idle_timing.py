"""Idle blinks and speech-tied glances, on a manual clock.

Drives ``presence/idle_timing.py`` the way the runtime would: tick speech
events and quiet timers and read what is due each tick.
"""

from __future__ import annotations

import random

from maipai_bot_host.presence.idle_timing import (
    GLANCE_BASE_CHANCE,
    GLANCE_RAMP_S,
    GLANCE_TOP_CHANCE,
    IdleTiming,
)


def test_idle_blinks_come_every_1_to_12_seconds():
    t = IdleTiming(rng=random.Random(1), now=0.0)
    blinks = []
    for i in range(1200):
        now = i / 10.0
        t.tick(now)
        due = t.due(now)
        if due and due[0] == "blink":
            blinks.append(now)
    gaps = [b - a for a, b in zip(blinks, blinks[1:])]
    assert gaps and min(gaps) >= 0.9 and max(gaps) <= 12.2


def test_a_blink_lands_at_the_end_of_the_utterance():
    t = IdleTiming(rng=random.Random(2), now=0.0)
    t.note_speech(0.0, speaking=False)
    t.note_speech(1.0, speaking=True)
    # Nothing is due while the person is still talking.
    for now in (1.2, 3.0, 4.8):
        assert t.due(now) is None
    t.note_speech(5.0, speaking=False)
    assert t.due(5.05) == ("blink", 5.05)


def test_glance_chance_rises_with_speech_time():
    quiet = IdleTiming(rng=random.Random(3), now=0.0)
    quiet.note_speech(0.0, speaking=False)
    talking = IdleTiming(rng=random.Random(3), now=0.0)
    talking.note_speech(0.0, speaking=True)
    assert quiet._glance_chance(0.0) == GLANCE_BASE_CHANCE
    assert talking._glance_chance(0.0) == GLANCE_BASE_CHANCE
    mid = talking._glance_chance(GLANCE_RAMP_S / 2.0)
    assert GLANCE_BASE_CHANCE < mid < GLANCE_TOP_CHANCE
    assert talking._glance_chance(GLANCE_RAMP_S * 2.0) == GLANCE_TOP_CHANCE


def test_glance_fires_after_speech_when_chance_is_drawn():
    t = IdleTiming(rng=random.Random(4), now=0.0)
    t.note_speech(0.0, speaking=True)
    # After a long utterance the chance is at its top, so a drawn glance is due.
    t.tick(GLANCE_RAMP_S * 2.0)
    out = t.due(GLANCE_RAMP_S * 2.0 + 0.1)
    assert out is not None
    assert out[0] == "glance"
    hold = out[1]
    assert 1.5 <= hold <= 3.5
