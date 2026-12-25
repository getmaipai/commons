"""RestNotice: a resting body nods once at a person who comes into view after an absence."""

import pytest

from maipai_bot_host.presence.rest_notice import QUIET, RestNotice

REST = {"resting": True}


def feed(n: RestNotice, start: float, stop: float, present: bool, step: float = 1.0) -> float:
    t = start
    while t < stop:
        n.sample(t, present)
        t += step
    return t


def arrive(n: RestNotice, t: float = 0.0, away: float = 70.0, stay: float = 3.0):
    """Nobody for ``away`` s, then a face for ``stay`` s; the decision as of the last sample."""
    t = feed(n, t, t + away, False)
    t = feed(n, t, t + stay, True)
    return t, n.decide(t - 1.0, **REST)


def test_person_arrives_after_absence_is_noticed_once():
    n = RestNotice()
    t, answer = arrive(n)
    assert answer == ("perk", None)
    t = feed(n, t, t + 30, True)
    assert n.decide(t, **REST) == ("perk", "already noticed")


def test_decision_waits_for_the_confirm_window():
    n = RestNotice()
    feed(n, 0, 70, False)
    n.sample(70.0, True)
    assert n.decide(70.0, **REST) == ("perk", "confirming")
    n.sample(71.0, True)
    n.sample(71.6, True)
    assert n.decide(71.6, **REST) == ("perk", None)


def test_person_already_there_at_start_is_not_noticed():
    n = RestNotice()
    t = feed(n, 0, 20, True)
    assert n.decide(t, **REST) == ("perk", "already there")


def test_short_absence_is_not_an_arrival():
    n = RestNotice()
    t = feed(n, 0, 20, True)
    t = feed(n, t, t + 30, False)
    t = feed(n, t, t + 5, True)
    assert n.decide(t, **REST) == ("perk", "already there")


def test_flicker_gives_nothing_and_does_not_reset_the_absence():
    n = RestNotice()
    t = feed(n, 0, 70, False)
    n.sample(t, True)
    n.sample(t + 0.5, False)  # gone before the confirm window
    t = feed(n, t + 1, t + 10, False)
    assert n.decide(t, **REST) == ("perk", "nobody in view")
    t, answer = arrive(n, t, away=0.0)  # a real person right after the flicker still counts: the absence went on
    assert answer == ("perk", None)


def test_flicker_alone_never_notices():
    n = RestNotice()
    t = 0.0
    for _ in range(5):
        t = feed(n, t, t + 70, False)
        n.sample(t, True)
        n.sample(t + 0.4, False)
        t += 0.4
        assert n.decide(t, **REST)[1] in QUIET


def test_a_blind_spell_means_whoever_is_there_was_already_there():
    n = RestNotice()
    t = feed(n, 0, 70, False)
    t = feed(n, t + 60, t + 63, True)  # no samples for 60 s (the watch was stopped), then a face
    assert n.decide(t, **REST) == ("perk", "already there")


def test_one_notice_per_five_minutes():
    n = RestNotice()
    t, answer = arrive(n)
    assert answer == ("perk", None)
    t = feed(n, t, t + 70, False)  # they leave for over a minute and come back inside five minutes
    t = feed(n, t, t + 3, True)
    assert n.decide(t - 1.0, **REST) == ("perk", "too soon")
    t = feed(n, t, t + 70, False)
    t = feed(n, t, t + 300, False)
    t = feed(n, t, t + 3, True)
    assert n.decide(t - 1.0, **REST) == ("perk", None)


@pytest.mark.parametrize(
    "flags,why",
    [
        ({"asleep": True}, "asleep"),
        ({"handled": True}, "being handled"),
        ({"faulted": True}, "stuck or fallen"),
        ({"quiet_hours": True}, "quiet hours"),
        ({"resting": False}, "not resting"),
        ({"speaking": True}, "speaking"),
        ({"waking": True}, "waking"),
        ({"since_last_s": 5.0}, "too soon"),
    ],
)
def test_each_hold_reason_and_the_arrival_is_spent(flags, why):
    n = RestNotice()
    t = feed(n, 0, 70, False)
    t = feed(n, t, t + 3, True)
    answer = n.decide(t - 1.0, **{**REST, **flags})
    assert answer == ("perk", why)
    # Held once, so the person who stays is not nodded at later when the hold lifts.
    assert n.decide(t + 5, **REST) == ("perk", "already noticed")
    assert n.last_notice is None
