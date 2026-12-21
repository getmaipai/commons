from maipai_bot_host.link.rung0 import Rung0Cues
from maipai_bot_host.link.state_machine import LinkStateMachine

from .ladder_fakes import FakeClock, FakeSpeaker


def make_cues(*, quiet=False, mode="on", tracking=True, speaker=None):
    clock = FakeClock()
    machine = LinkStateMachine(clock=clock)
    machine.link_lost("offline")
    rendered = []
    cues = Rung0Cues(
        machine=machine,
        clock=clock,
        render=lambda primitive: rendered.append(primitive) or True,
        may_drive=lambda: True,
        speaker=speaker or FakeSpeaker({"greet.hello"}),
        greeting_mode=lambda: mode,
        quiet_hours=lambda: quiet,
    )
    cues._test_tracking = lambda: tracking
    return clock, cues, rendered


def test_greets_face_after_ten_minutes_without_faces_once():
    clock, cues, rendered = make_cues()
    cues.face_seen(False)
    clock.advance(600)
    cues.face_seen(True, tracking_allowed=True)
    cues.tick()
    cues.tick()

    assert rendered.count("attend") == 1
    assert cues._speaker.said == [["greet.hello"]]


def test_greeting_requires_tracking_allowed_and_nonquiet_enabled_mode():
    clock, cues, _ = make_cues(quiet=True)
    cues.face_seen(False)
    clock.advance(600)
    cues.face_seen(True, tracking_allowed=True)
    cues.tick()
    assert cues._speaker.said == []


def test_missing_greeting_clip_is_silent():
    clock, cues, rendered = make_cues(speaker=FakeSpeaker(set()))
    cues.face_seen(False)
    clock.advance(600)
    cues.face_seen(True, tracking_allowed=True)
    cues.tick()
    assert "attend" not in rendered
    assert cues._speaker.said == []
