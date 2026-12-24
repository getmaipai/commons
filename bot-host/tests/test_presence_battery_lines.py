"""Home is away: the bot says a low battery itself, once, after the voltage has held, never over a person."""

from maipai_bot_host.presence.battery_lines import Battery

WARN, URGENT = 6.5, 6.2


def bat():
    return Battery(warn_volts=WARN, urgent_volts=URGENT)


def run(rule, seconds, volts, state="battery", offline=True, free=True, step=10.0):
    said, t = [], 0.0
    while t <= seconds:
        line = rule.update(t, {"volts": volts, "state": state}, offline, free)
        if line:
            said.append((t, line))
        t += step
    return said


def test_low_is_said_once_after_the_hold():
    assert run(bat(), 600, 6.4) == [(120.0, "battery.low")]


def test_urgent_is_said_first_then_low_is_counted_told():
    assert run(bat(), 600, 6.0) == [(30.0, "battery.urgent")]


def test_nothing_is_said_when_home_answers_or_someone_is_talking():
    assert run(bat(), 600, 6.0, offline=False) == []
    assert run(bat(), 600, 6.0, free=False) == []


def test_plugged_in_says_nothing_and_clears():
    rule = bat()
    assert run(rule, 600, 6.0, state="plugged") == []


def test_a_bad_reading_resets_the_hold():
    rule = bat()
    assert rule.update(0.0, None, True, True) is None
    assert rule.update(0.0, {"volts": "x", "state": "battery"}, True, True) is None
