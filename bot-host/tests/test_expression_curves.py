"""The move curves every bot shares: smooth, rest to rest, bounded speed and acceleration."""

import math

from maipai_bot_host.expression import curves


def test_min_jerk_starts_and_ends_at_rest_and_is_monotonic():
    assert curves.min_jerk(0) == 0 and curves.min_jerk(1) == 1
    assert curves.min_jerk(-1) == 0 and curves.min_jerk(2) == 1
    values = [curves.min_jerk(i / 100) for i in range(101)]
    assert all(b >= a for a, b in zip(values, values[1:]))


def test_glide_goes_from_zero_to_one_and_its_speed_peaks_at_the_cruise():
    assert curves.glide(0) == 0 and abs(curves.glide(1) - 1) < 1e-9
    assert abs(curves.glide(0.5) - 0.5) < 1e-9
    speeds = [curves.glide_speed(i / 200) for i in range(201)]
    assert speeds[0] == 0 and speeds[-1] == 0
    assert abs(max(speeds) - curves.GLIDE_PEAK) < 1e-9
    eps = 1e-6
    for s in (0.1, 0.5, 0.9):
        slope = (curves.glide(s + eps) - curves.glide(s - eps)) / (2 * eps)
        assert abs(slope - curves.glide_speed(s)) < 1e-4


def test_glide_seconds_keeps_peak_and_acceleration_under_the_limits():
    peak, accel = 90.0, 500.0
    for degrees in (2, 10, 40, 120):
        seconds = curves.glide_seconds(degrees, peak, accel)
        assert degrees * curves.GLIDE_PEAK / seconds <= peak + 1e-9
        assert degrees * curves.GLIDE_ACCEL / seconds**2 <= accel + 1e-9
    assert curves.glide_seconds(-40, peak, accel) == curves.glide_seconds(40, peak, accel)


def test_carried_with_no_initial_speed_is_min_jerk_and_carries_a_given_speed_on():
    for s in (0.0, 0.25, 0.5, 1.0):
        assert abs(curves.carried(s) - curves.min_jerk(s)) < 1e-9
    assert curves.carried(1.0, 0.7) == 1.0 or abs(curves.carried(1.0, 0.7) - 1.0) < 1e-9
    assert abs(curves.carried_speed(0.0, 0.7) - 0.7) < 1e-9
    assert abs(curves.carried_speed(1.0, 0.7)) < 1e-9
    eps = 1e-6
    slope = (curves.carried(0.4 + eps, 0.7) - curves.carried(0.4 - eps, 0.7)) / (2 * eps)
    assert abs(slope - curves.carried_speed(0.4, 0.7)) < 1e-4


def test_the_file_names_no_bot():
    text = open(curves.__file__).read().lower()
    assert "reachy" not in text and "stackchan" not in text and "pollen" not in text
    assert math.isfinite(curves.GLIDE_ACCEL)
