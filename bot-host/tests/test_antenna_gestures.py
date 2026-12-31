"""Pushes are felt while the antennas sway, and told apart."""

import math

from maipai_bot_host.hal.seam import AntennaPositions
from maipai_bot_host.presence.antenna_gestures import AntennaGestures

DT = 0.02


def _run(pushes, *, sway=0.4):
    """``pushes`` maps a side to a list of (start, end) seconds with a hand on it."""
    detector, seen = AntennaGestures(), []
    for i in range(200):
        now = i * DT
        command = sway * math.sin(2 * math.pi * 0.5 * now)
        lagged = sway * math.sin(2 * math.pi * 0.5 * max(0.0, now - 0.1))
        offset = {side: 0.9 if any(a <= now < b for a, b in spans) else 0.0 for side, spans in pushes.items()}
        got = detector.update(
            AntennaPositions(left=command, right=command),
            AntennaPositions(left=lagged + offset.get("left", 0.0), right=lagged + offset.get("right", 0.0)),
            now_s=now,
        )
        if got:
            seen.append((got.kind, got.side))
    return seen


def test_a_push_during_sway_is_detected():
    assert _run({"left": [(1.0, 1.3)]}) == [("push", "left")]


def test_sway_alone_is_not_a_push():
    assert _run({}) == []


def test_double_hold_and_both():
    assert _run({"right": [(1.0, 1.2), (1.4, 1.6)]}) == [("double", "right")]
    assert _run({"left": [(1.0, 2.6)]}) == [("hold", "left")]
    assert _run({"left": [(1.0, 1.4)], "right": [(1.05, 1.4)]}) == [("both", "both")]
