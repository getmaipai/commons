"""Head control by rank with expiring claims, and the head owner applying it."""

from maipai_bot_host.presence.arbitration import ArbitrationPriority as Rank
from maipai_bot_host.presence.head_owner import HeadController, NeverHolding
from maipai_bot_host.presence.motion_priority import MotionArbiter


def test_higher_rank_holds_and_then_expires():
    arb = MotionArbiter()
    arb.claim(Rank.TRACKING, 0.0)
    assert arb.blocks(Rank.IDLE, 1.0)
    assert not arb.blocks(Rank.INHIBIT_REFLEX, 1.0)
    assert not arb.blocks(Rank.TRACKING, 1.0)
    assert not arb.blocks(Rank.IDLE, 2.5)
    assert arb.winner(2.5) is None


def test_a_long_move_holds_for_its_whole_length():
    arb = MotionArbiter()
    arb.claim(Rank.SERVICE, 0.0, 5.0)
    assert arb.blocks(Rank.IDLE, 4.0)


def test_head_owner_refuses_a_lower_rank_while_a_higher_one_holds():
    moves = []
    head = HeadController(NeverHolding, lambda r, m, yaw, pitch, d, **kw: moves.append(kw["source"]) or (yaw, pitch), (0.0, 0.0),
                          arbiter=MotionArbiter())
    head.move(None, None, 10, 0, 1.0, now=0.0, source="face lock")
    head.move(None, None, 20, 0, 1.0, now=0.5, source="idle")
    head.run("sway", lambda: moves.append("sway") or (0, 0), now=0.6)
    head.move(None, None, 30, 0, 1.0, now=0.7, source="spoken")
    head.move(None, None, 40, 0, 1.0, now=4.0, source="idle")
    assert moves == ["face lock", "spoken", "idle"]


def test_head_owner_without_an_arbiter_is_unchanged():
    moves = []
    head = HeadController(NeverHolding, lambda r, m, yaw, pitch, d, **kw: moves.append(kw["source"]) or (yaw, pitch), (0.0, 0.0))
    head.move(None, None, 10, 0, 1.0, now=0.0, source="face lock")
    head.move(None, None, 20, 0, 1.0, now=0.1, source="idle")
    assert moves == ["face lock", "idle"]
