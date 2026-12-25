"""WAKE-FIRST: a bot never speaks asleep. One gate wakes it, confirms it is awake, then speaks."""

from maipai_bot_host.capabilities import KNOWN
from maipai_bot_host.speech import wake_first


class Body:
    def __init__(self, asleep, wakes=True):
        self.asleep, self.wakes, self.log = asleep, wakes, []

    def is_asleep(self):
        return self.asleep

    def wake(self):
        self.log.append("wake")
        if self.wakes:
            self.asleep = False

    def say(self):
        self.log.append("say" + ("-asleep" if self.asleep else ""))
        return True


def run(body, say=None, wait_s=1.0, **kw):
    now = [0.0]

    def sleep(s):
        now[0] += s

    return wake_first.speak(
        say or body.say, asleep=body.is_asleep, wake=body.wake, wait_s=wait_s, sleep=sleep, clock=lambda: now[0], log=lambda *_: None, **kw
    )


def test_the_capability_is_registered():
    assert "wake_first" in KNOWN


def test_a_sleeping_body_wakes_first_then_speaks():
    body = Body(asleep=True)
    assert run(body) == "said" and body.log == ["wake", "say"]


def test_an_awake_body_just_speaks():
    body = Body(asleep=False)
    assert run(body) == "said" and body.log == ["say"]


def test_a_wake_that_fails_never_speaks_and_says_why():
    body = Body(asleep=True, wakes=False)
    assert run(body) == "refused:wake_failed" and body.log == ["wake"]


def test_a_wake_that_raises_is_a_failed_wake():
    body = Body(asleep=True)
    body.wake = lambda: (_ for _ in ()).throw(RuntimeError("daemon down"))
    assert run(body) == "refused:wake_failed" and body.log == []


def test_a_busy_speaker_is_refused_busy():
    assert run(Body(asleep=False), say=lambda: False) == "refused:busy"


def test_a_carried_or_fallen_sleeper_speaks_without_any_wake_motion():
    body = Body(asleep=True)
    assert run(body, tucked=lambda: True) == "said" and body.log == ["say-asleep"]


def test_an_unreadable_carried_state_counts_as_carried():
    body = Body(asleep=True)
    assert run(body, tucked=lambda: 1 / 0) == "said" and "wake" not in body.log
