"""The petting ladder."""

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


def test_plan_p53_repeated_strokes_end_in_enough(tmp_path):
    from maipai_bot_host.companion_state.mood import MoodState
    from maipai_bot_host.presence.petting import COOLDOWN_S, PettingLadder

    clock, detector = Clock(), AntennaTouchDetector()
    ladder, mood = PettingLadder(clock=clock), MoodState(tmp_path / "mood.json", clock=clock)
    said = []
    for i in range(10):
        assert _push(detector, 1.0 + i) is not None
        clock.now += 1.0
        said.append(ladder.stroke())
        mood.petted(said[-1])
    assert said[0] == "content" and "warning" in said and said[-1] == "enough"
    assert said == sorted(said, key=["content", "warning", "enough"].index)
    before = mood.read()[0]
    mood.petted("enough")
    assert mood.read()[0] == before  # no gain past enough, and never a penalty
    clock.now += COOLDOWN_S
    assert ladder.stroke() == "content"
