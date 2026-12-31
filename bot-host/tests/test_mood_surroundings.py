"""The room around the bot shapes its stored mood."""

from maipai_bot_host.companion_state.mood import MoodState
from maipai_bot_host.presence.ambient_light import exposure_value


def test_a_dark_report_makes_the_mood_sleepy(tmp_path):
    mood = MoodState(tmp_path / "mood.json", clock=lambda: 1000.0)
    mood.surroundings(room_ev=14.7)
    assert not mood.sleepy()
    dark = exposure_value(65000, 960)
    mood.surroundings(room_ev=dark)
    first = mood.read()
    assert mood.sleepy()
    mood.surroundings(room_ev=dark)
    assert mood.read() == first  # reports repeat; the effect must not pile up


def test_noise_wakes_and_a_low_battery_tires(tmp_path):
    mood = MoodState(tmp_path / "mood.json", clock=lambda: 1000.0)
    assert mood.surroundings(room_ev=16.0, loud=True)[1] > 0
    assert mood.surroundings(battery_low=True)[1] < 0
