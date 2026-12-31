"""Wordless chirps and purrs, made from tones at run time."""

import numpy as np

from maipai_bot_host.speech import chirps


def test_each_event_maps_to_a_sound_that_renders():
    assert chirps.sound_for("petted") == "purr"
    assert chirps.sound_for("nothing_like_this") is None
    for event, sound in chirps.EVENTS.items():
        wave = chirps.render(sound)
        assert chirps.sound_for(event) == sound
        assert wave.dtype == np.float32 and 0.0 < np.abs(wave).max() <= chirps.PEAK
        assert len(wave) <= chirps.RATE and wave[0] == 0.0
