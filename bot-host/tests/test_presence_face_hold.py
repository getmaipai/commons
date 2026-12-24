"""A face the bot has found keeps the head: a voice from elsewhere does not pull it away."""

from maipai_bot_host.presence.face_hold import HOLD_LOST_S, HOLD_NEAR_DEG, FaceHold


def test_a_real_face_holds_and_an_empty_look_does_not():
    h = FaceHold()
    h.see(None, 1.0)
    assert h.holding(1.0) is False
    h.see((0, 0), 100.0)
    assert h.holding(100.0 + HOLD_LOST_S - 0.1) is True
    assert h.holding(100.0 + HOLD_LOST_S + 0.1) is False


def test_far_turns_are_refused_while_held_near_ones_pass():
    h = FaceHold()
    h.see((0, 0), 100.0)
    assert h.refuses(60.0, 100.5) is True
    assert h.refuses(HOLD_NEAR_DEG - 1.0, 100.5) is False
    assert h.refuses(-(HOLD_NEAR_DEG - 1.0), 100.5) is False


def test_clear_agreement_and_clear_allow_the_switch():
    h = FaceHold()
    h.see((0, 0), 100.0)
    assert h.refuses(60.0, 100.5, clear=True) is False
    h.clear()
    assert h.holding(100.5) is False
