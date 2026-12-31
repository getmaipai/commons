from types import SimpleNamespace

from maipai_bot_host.presence.body_turns import BodyFeltTurns
from maipai_bot_host.presence.handling_reaction import HandlingReaction


def test_plan_p41_two_shakes_in_a_minute_make_one_model_turn():
    now = [100.0]
    turns: list[str] = []
    reaction = HandlingReaction(
        motors_off=lambda: None,
        motors_on=lambda: None,
        play=lambda line: None,
        choices=lambda pool: [],
        log=lambda text: None,
        clock=lambda: now[0],
        run=lambda fn: fn(),
        felt=BodyFeltTurns(turns.append, clock=lambda: now[0]),
    )
    held = SimpleNamespace(motion="held", posture="upright", motors_on=False, holding=True, fallen=False, ask_for_help=False)
    reaction.apply(held, True)
    reaction.tipped()
    now[0] += 30
    reaction.tipped()
    assert turns == ["The body felt this: picked up."]
    now[0] += 200
    reaction.tipped()
    assert turns[1:] == ["The body felt this: shaken."]
