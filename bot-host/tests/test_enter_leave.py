"""Enter and leave with two distances: hysteresis at the edge does not flap."""

from __future__ import annotations

import math
import random

from maipai_bot_host.presence.enter_leave import FAR_M, NEAR_M, EnterLeave


def test_distance_jitter_at_the_edge_does_not_flap():
    gate = EnterLeave()
    assert gate.present is False

    # A person walks in past NEAR_M: one enter event.
    assert gate.update(0.0, 1.2) == ["enter"]
    assert gate.present is True

    # Jitter around NEAR_M while they stay near: no events at all.
    rng = random.Random(7)
    for i in range(1, 40):
        d = NEAR_M + rng.uniform(-0.3, 0.3)
        assert gate.update(float(i), d) == []
    assert gate.present is True

    # They drift out to FAR_M but never beyond it: still present, no leave.
    for i in range(41, 80):
        d = FAR_M - rng.uniform(0.0, 0.2)
        assert gate.update(float(i), d) == []
    assert gate.present is True

    # One clear step past FAR_M: exactly one leave.
    assert gate.update(80.0, FAR_M + 0.5) == ["leave"]
    assert gate.present is False

    # Back inside NEAR_M: exactly one enter, then quiet again through the jitter.
    assert gate.update(81.0, NEAR_M - 0.2) == ["enter"]
    for i in range(82, 120):
        d = NEAR_M + rng.uniform(-0.3, 0.3)
        assert gate.update(float(i), d) == []
    assert gate.present is True


def test_thresholds_are_ordered_and_readable():
    assert 0.0 < NEAR_M < FAR_M
    gate = EnterLeave(near_m=1.0, far_m=3.0)
    assert gate.update(0.0, float("nan")) == []  # a bad reading changes nothing
    assert gate.update(1.0, 2.0) == []  # between the edges on the first read: nothing yet
    assert gate.update(2.0, 0.9) == ["enter"]
    assert gate.update(3.0, 2.9) == []  # inside the dead band: still held
    assert gate.update(4.0, math.nextafter(3.0, math.inf)) == ["leave"]  # past FAR_M by one float step
    assert gate.update(5.0, 2.9) == []  # back in the band: no second leave


def test_someone_who_drops_out_of_view_leaves_once():
    gate = EnterLeave(lost_s=5.0)
    assert gate.update(0.0, 1.0) == ["enter"]
    assert gate.update(4.0, None) == []
    assert gate.update(5.0, None) == ["leave"]
    assert gate.update(6.0, None) == []
