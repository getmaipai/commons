"""The no-guilt rule on unprompted lines."""

from __future__ import annotations

from tests.test_offer import Rig


def _offer(rig: Rig, line: str) -> None:
    rig.controller.receive({"offer_id": "of_1", "person_id": "usr_adult", "tier": "ask", "non_personal_line": line})


def test_plan_p56_an_offer_line_that_guilts_the_person_is_never_spoken():
    from maipai_bot_host.companion_state.no_guilt import is_guilt
    from maipai_bot_host.reply_variants import POOLS

    rig = Rig()
    _offer(rig, "I missed you, you never talk to me")
    rig.controller.service()
    assert rig.spoken == [] and "offer" in rig.rendered  # the gesture still shows
    kind = Rig()
    _offer(kind, "I have something for you when you are ready.")
    kind.controller.service()
    assert kind.spoken == ["I have something for you when you are ready."]
    for line in ("Don't leave me.", "You forgot about me.", "Why don't you ever play with me?", "I was so lonely without you."):
        assert is_guilt(line), line
    for line in ("Welcome back.", "I missed the last word, say it again?", "You never set a timer."):
        assert not is_guilt(line), line
    assert not [line for pool in POOLS.values() for line in pool if is_guilt(line)]
