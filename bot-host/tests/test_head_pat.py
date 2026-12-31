"""A petting trace counts; a moving head does not."""

import math

from maipai_bot_host.hal.seam import HeadPose
from maipai_bot_host.presence.head_pat import LAG_S, HeadPatDetector

DT = 0.02


def _run(trace):
    detector = HeadPatDetector(clock=lambda: 100.0)
    model, out = 0.0, []
    for i, (command, push) in enumerate(trace):
        model += (1 - math.exp(-DT / LAG_S)) * (command - model)
        got = detector.update(HeadPose(pitch=command), HeadPose(pitch=model + push), now_s=100.0 + i * DT)
        if got:
            out.append(got)
    return out


def test_a_petting_trace_fires():
    trace = [(0.0, 0.08 if i > 25 and i % 30 < 15 else 0.0) for i in range(200)]
    assert _run(trace)


def test_a_moving_head_trace_does_not():
    trace = [(0.3 * math.sin(2 * math.pi * 0.5 * i * DT), 0.0) for i in range(300)]
    assert _run(trace) == []


def test_one_bump_is_not_petting():
    assert _run([(0.0, 0.1 if 50 < i < 65 else 0.0) for i in range(200)]) == []
