"""The first sign of a hand on the body: a few readings in a row that the body's own head move cannot make."""

from types import SimpleNamespace

from maipai_bot_host.presence.first_sign import SIGN_READINGS, FirstSign

G = 9.81


def reading(accel_z=G, gyro=(0.0, 0.0, 0.0)):
    return SimpleNamespace(accelerometer=(0.0, 0.0, accel_z), gyroscope=gyro)


def feed(sign, readings, own=False, loud=False):
    out = False
    for r in readings:
        out = sign.update(r, own, loud)
    return out


def test_a_steady_pull_the_same_way_is_a_sign_after_enough_readings():
    sign = FirstSign()
    assert feed(sign, [reading(G + 3)] * (SIGN_READINGS - 1)) is False
    assert sign.update(reading(G + 3), False) is True


def test_a_shake_that_swings_both_ways_starts_counting_again():
    sign = FirstSign()
    feed(sign, [reading(G + 3), reading(G + 3)])
    assert sign.update(reading(G - 3), False) is False
    assert sign.n == 1


def test_at_rest_there_is_no_sign_and_a_missing_reading_resets():
    sign = FirstSign()
    assert feed(sign, [reading()] * 10) is False
    feed(sign, [reading(G + 3)] * 2)
    assert sign.update(None, False) is False and sign.n == 0


def test_turning_counts_only_when_the_body_is_not_moving_itself_and_no_sound_plays():
    turning = [reading(gyro=(0.0, 0.0, 1.0))] * SIGN_READINGS
    assert feed(FirstSign(), turning, own=False) is True
    assert feed(FirstSign(), turning, own=True) is False
    assert feed(FirstSign(), turning, loud=True) is False


def test_a_playing_sound_needs_a_larger_pull():
    soft = [reading(G + 1.2)] * SIGN_READINGS
    assert feed(FirstSign(), soft) is True
    assert feed(FirstSign(), soft, loud=True) is False


def test_the_file_names_no_bot():
    import maipai_bot_host.presence.first_sign as mod

    text = open(mod.__file__).read().lower()
    assert "reachy" not in text and "stackchan" not in text and "pollen" not in text
