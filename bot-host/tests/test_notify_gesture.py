"""Home's notify_gesture: the shared names and the reasons a body holds still."""

from maipai_bot_host.presence import notify_gesture


def test_arrival_is_a_nod_and_perk_is_a_perk():
    assert notify_gesture.decide({"gesture": "arrival"}, has_body=True) == ("nod", None)
    assert notify_gesture.decide({"gesture": "perk"}, has_body=True) == ("perk", None)


def test_each_reason_holds_in_order():
    for reason, flags in (
        ("no body", {"has_body": False, "asleep": True}),
        ("asleep", {"has_body": True, "asleep": True, "handled": True}),
        ("being handled", {"has_body": True, "handled": True, "faulted": True}),
        ("stuck or fallen", {"has_body": True, "faulted": True, "quiet_hours": True}),
        ("quiet hours", {"has_body": True, "quiet_hours": True}),
    ):
        assert notify_gesture.decide({"gesture": "arrival"}, **flags) == ("nod", reason)


def test_unknown_or_malformed_is_held_not_a_crash():
    assert notify_gesture.decide({"gesture": "cartwheel"}, has_body=True) == ("cartwheel", "unknown gesture")
    assert notify_gesture.decide("nonsense", has_body=True) == ("?", "unknown gesture")
    assert notify_gesture.decide({"gesture": 3}, has_body=True) == ("?", "unknown gesture")


def test_a_resting_body_may_gesture_and_the_cue_names_are_shared():
    assert notify_gesture.decide_at_rest({"gesture": "arrival"}, resting=True) == ("nod", None)
    assert notify_gesture.decide_at_rest({"gesture": "perk"}, resting=True, since_last_s=60.0) == ("perk", None)


def test_each_rest_reason_holds_in_order():
    for reason, flags in (
        ("asleep", {"asleep": True, "handled": True, "resting": False}),
        ("being handled", {"handled": True, "faulted": True}),
        ("stuck or fallen", {"faulted": True, "quiet_hours": True}),
        ("quiet hours", {"quiet_hours": True, "resting": False}),
        ("not resting", {"resting": False, "speaking": True}),
        ("speaking", {"speaking": True, "waking": True}),
        ("waking", {"waking": True, "since_last_s": 1.0}),
        ("too soon", {"since_last_s": 5.0}),
    ):
        flags.setdefault("resting", True)
        assert notify_gesture.decide_at_rest({"gesture": "arrival"}, **flags) == ("nod", reason)


def test_the_rate_limit_lets_one_through_per_gap():
    gap = notify_gesture.REST_GAP_S
    assert notify_gesture.decide_at_rest({"gesture": "perk"}, resting=True, since_last_s=gap - 0.1) == ("perk", "too soon")
    assert notify_gesture.decide_at_rest({"gesture": "perk"}, resting=True, since_last_s=gap) == ("perk", None)
    assert notify_gesture.decide_at_rest({"gesture": "perk"}, resting=True, since_last_s=None) == ("perk", None)


def test_rest_unknown_or_malformed_is_held_not_a_crash():
    assert notify_gesture.decide_at_rest({"gesture": "cartwheel"}, resting=True) == ("cartwheel", "unknown gesture")
    assert notify_gesture.decide_at_rest(None, resting=True) == ("?", "unknown gesture")
