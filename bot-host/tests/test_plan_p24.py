"""A reply mood decays step by step."""

from __future__ import annotations

from maipai_bot_host.speech.duplex_wire import mood_cue, parse_mood_cue


class Clock:
    def __init__(self, now: float = 1000.0) -> None:
        self.now = now

    def __call__(self) -> float:
        return self.now


def test_plan_p24_expression_decays_through_a_chain_and_touch_rearms_it():
    from maipai_bot_host.expression.decay import MoodChain

    clock, shown = Clock(), []
    chain = MoodChain(shown.append, clock=clock)
    chain.start(parse_mood_cue(mood_cue("embarrassed")))
    clock.now += 3.0
    chain.touch()
    clock.now += 3.0
    chain.tick()
    assert shown == ["embarrassed"]  # the touch re-armed the step
    for _ in range(3):
        clock.now += 60.0
        chain.tick()
    assert shown == ["embarrassed", "happy", "neutral"]
