from maipai_bot_host.presence.antenna_signs import REST, SIGNS, AntennaSigns


def test_plan_p81_the_recording_state_sets_a_pose():
    moves: list[tuple[float, float]] = []
    signs = AntennaSigns(lambda left, right: moves.append((left, right)))
    signs.show("recording")
    signs.show("recording")
    signs.show(None)
    assert moves == [SIGNS["recording"], REST]
    assert len(set(SIGNS.values())) == len(SIGNS)
