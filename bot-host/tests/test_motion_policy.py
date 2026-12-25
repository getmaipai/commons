"""One motion policy: the order of reasons a bot's head may or may not move, shared by every bot."""

from __future__ import annotations

import itertools

import pytest

from maipai_bot_host.motion_policy import Facts, decide


def test_nothing_set_allows_a_free_move():
    assert decide(Facts(), "idle", now=0.0, recent=[]) == (True, "free to move")


def test_never_move_beats_even_a_return_to_center():
    ok, why = decide(Facts(fallen_reason="fallen"), "settle", essential=True, now=0.0, recent=[])
    assert (ok, why) == (False, "not upright (fallen)")


def test_essential_passes_while_held_but_waits_while_listening():
    assert decide(Facts(held=True), "settle", essential=True, now=0.0, recent=[])[0] is True
    ok, why = decide(Facts(listening=True), "settle", essential=True, now=0.0, recent=[])
    assert ok is False and "waits for the turn" in why


def test_held_then_listening_then_moving_in_that_order():
    assert decide(Facts(held=True, listening=True, moving=True), "x", now=0.0, recent=[])[1] == "movement limited"
    assert decide(Facts(listening=True, moving=True), "x", now=0.0, recent=[])[1] == "not while listening"
    assert decide(Facts(moving=True), "x", now=0.0, recent=[])[1] == "a head move is already running"


def test_a_response_skips_the_moving_check_and_the_ambient_checks():
    facts = Facts(moving=True, must_be_still_reason="charging", busy_reason="speaking", resting=True)
    assert decide(facts, "turn", response=True, check_moving=False, now=0.0, recent=[]) == (True, "answering a person")


def test_ambient_checks_in_order():
    assert (
        decide(Facts(must_be_still_reason="night", busy_reason="speaking", resting=True), "x", now=0.0, recent=[])[1]
        == "must be still (night)"
    )
    assert decide(Facts(busy_reason="speaking", resting=True), "x", now=0.0, recent=[])[1] == "not while speaking"
    assert decide(Facts(resting=True), "x", now=0.0, recent=[])[1] == "resting"


def test_the_per_minute_cap_is_the_bots_own_and_counts_only_allowed_moves():
    recent = [0.0, 1.0]
    ok, why = decide(Facts(), "x", now=30.0, recent=recent, max_moves_per_min=2)
    assert (ok, why) == (False, "more than 2 head moves in a minute")
    assert recent == [0.0, 1.0]
    recent = [0.0, 1.0]
    assert decide(Facts(), "x", now=60.5, recent=recent, max_moves_per_min=2)[0] is True
    assert recent == [1.0, 60.5]
    assert decide(Facts(), "x", now=0.0, recent=[0.0] * 99)[0] is True  # no cap passed: none applies


def test_reachys_mapping_only_held_refuses():
    """Reachy supplies only Facts.held = blocked() (held or feeling); every other fact stays off."""
    for blocked in (False, True):
        ok, _ = decide(Facts(held=blocked), "reachy:goto", response=False, essential=False, now=0.0, recent=[])
        assert ok is (not blocked)


@pytest.mark.parametrize("held,feeling", list(itertools.product((False, True), repeat=2)))
def test_reachys_blocked_is_held_or_feeling(held, feeling):
    blocked = held or feeling
    assert decide(Facts(held=blocked), "reachy:goto", now=0.0, recent=[])[0] is (not (held or feeling))


def test_the_limiters_own_words_ride_along_and_count_as_held():
    assert decide(Facts(held_reason="held or carried"), "x", now=0.0, recent=[]) == (
        False,
        "movement limited (held or carried)",
    )
