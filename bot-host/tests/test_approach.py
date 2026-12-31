"""Someone walking up, read from how wide their face gets."""

from __future__ import annotations

from maipai_bot_host.presence.approach import APPROACH_GROWTH, APPROACH_WINDOW_S, ApproachDetector


def _walk_up(widths, step_s=0.25, start=100.0):
    """Replay widths through a fresh detector; returns (fired_times, all_results)."""
    d = ApproachDetector()
    fired, results = [], []
    for i, w in enumerate(widths):
        got = d.update(start + i * step_s, w)
        results.append(got)
        if got:
            fired.append(start + i * step_s)
    return fired, results, d


def test_a_face_that_grows_a_third_wider_in_three_seconds_fires_once():
    widths = [40.0, 42.0, 45.0, 48.0, 52.0, 55.0, 58.0]  # +45% across 1.5 s
    fired, results, detector = _walk_up(widths)
    assert detector.approaching is False  # it was true only on the read that fired
    assert len(fired) == 1, results
    assert fired[0] == 100.0 + 5 * 0.25  # the read that first clears the growth
    assert results[5] is True and results[-1] is False  # the next read is already the new normal


def test_the_growth_must_land_inside_the_window():
    slow = [40.0 + i * 1.0 for i in range(25)]  # +60% spread over six seconds
    fired, results, _ = _walk_up(slow, step_s=0.25)
    assert fired == [], results
    fast = [40.0 + i * 2.0 for i in range(9)]  # +40% inside two seconds
    fired, _, _ = _walk_up(fast, step_s=0.25)
    assert len(fired) == 1
    assert APPROACH_WINDOW_S == 3.0 and APPROACH_GROWTH == 0.35


def test_standing_still_and_no_face_say_nothing():
    fired, results, _ = _walk_up([50.0] * 20)
    assert fired == [], results
    mixed = [None, 0.0, 60.0, None, 62.0]
    fired, results, d = _walk_up(mixed)
    assert fired == [] and results == [False, False, False, False, False], results
    d.reset()
    fired, _, _ = _walk_up([40.0, 41.0, 56.0])
    assert len(fired) == 1


def test_two_walk_ups_are_two_events():
    widths = [40.0, 44.0, 56.0, 58.0, 60.0, 82.0, 84.0]
    fired, results, _ = _walk_up(widths, step_s=0.25)
    assert len(fired) == 2, results
    assert fired[0] == 100.0 + 2 * 0.25 and fired[1] == 100.0 + 5 * 0.25
