"""The stored mood fades by half-life and survives a restart."""

from __future__ import annotations

import pytest


class Clock:
    def __init__(self, now: float = 1000.0) -> None:
        self.now = now

    def __call__(self) -> float:
        return self.now


def test_plan_p20_mood_survives_restart_and_fades_by_half_life(tmp_path):
    from maipai_bot_host.companion_state.mood import HALF_LIFE_S, MoodState

    clock, path = Clock(), tmp_path / "mood.json"
    MoodState(path, clock=clock).nudge(pleasure=-0.8, arousal=0.4)
    again = MoodState(path, clock=clock)
    assert again.read() == pytest.approx((-0.8, 0.4, 0.0))
    clock.now += HALF_LIFE_S
    assert MoodState(path, clock=clock).read() == pytest.approx((-0.4, 0.2, 0.0))
    clock.now -= 10 * HALF_LIFE_S  # a clock that jumped back never amplifies
    assert MoodState(path, clock=clock).read() == pytest.approx((-0.8, 0.4, 0.0))
    path.write_text("broken", encoding="utf-8")
    assert MoodState(path, clock=clock).read() == (0.0, 0.0, 0.0)
