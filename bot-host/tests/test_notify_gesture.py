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
