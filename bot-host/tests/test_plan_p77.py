from maipai_bot_host.expression import idle


def test_plan_p77_idle_movements_are_smaller_while_carried():
    def pose(carried):
        layer = idle.IdlePolicy(level_provider=lambda: "lively", now=0.0)
        return layer.update(3.0, person_present=False, user_speaking=False, carried=carried)

    free, held = pose(False), pose(True)
    assert free != held
    assert all(abs(h - f * idle.CARRIED_SCALE) < 1e-12 for f, h in zip(vars(free).values(), vars(held).values(), strict=True))
    assert any(vars(free).values())
