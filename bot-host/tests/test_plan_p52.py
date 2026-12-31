"""Petting leaves a lasting mood effect."""

from __future__ import annotations

from maipai_bot_host.hal.seam import AntennaPositions
from maipai_bot_host.presence.touch import AntennaTouchDetector


class Clock:
    def __init__(self, now: float = 1000.0) -> None:
        self.now = now

    def __call__(self) -> float:
        return self.now


def _push(detector: AntennaTouchDetector, at: float):
    rest, pushed = AntennaPositions(left=0.0, right=0.0), AntennaPositions(left=0.6, right=0.0)
    detector.update(rest, rest, now_s=at)
    events = [detector.update(rest, pushed, now_s=at + 0.3 + i * 0.02) for i in range(3)]
    return events[-1]


def test_plan_p52_petting_leaves_a_lasting_mood_effect(tmp_path):
    from maipai_bot_host.companion_state.mood import HALF_LIFE_S, MoodState

    clock, path = Clock(), tmp_path / "mood.json"
    assert _push(AntennaTouchDetector(), 1.0) is not None
    MoodState(path, clock=clock).petted()
    clock.now += HALF_LIFE_S
    pleasure = MoodState(path, clock=clock).read()[0]
    assert pleasure > 0.05
