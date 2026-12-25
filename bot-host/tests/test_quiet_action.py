"""Shared quiet-sound rule (capability quiet_sound), moved from the Reachy agent's sleep sound with its tests."""

from maipai_bot_host.speech import quiet_action as qa


class Body:
    def __init__(self, fail_volume=False):
        self.calls, self.fail_volume = [], fail_volume

    def set_volume(self, level):
        if self.fail_volume:
            raise OSError("down")
        self.calls.append(("volume", level))

    def action(self):
        self.calls.append(("action",))


def test_half_volume_for_the_action_then_restored():
    body, later = Body(), []
    qa.quiet_during(body.set_volume, 100, 0.5, body.action, schedule=lambda s, fn: later.append((s, fn)))
    assert body.calls == [("volume", 50), ("action",)]
    assert later and later[0][0] == qa.SOUND_S
    later[0][1]()
    assert body.calls[-1] == ("volume", 100)


def test_a_gain_of_one_changes_nothing():
    body = Body()
    qa.quiet_during(
        body.set_volume, 100, 1.0, body.action, schedule=lambda s, fn: (_ for _ in ()).throw(AssertionError("no restore needed"))
    )
    assert body.calls == [("action",)]


def test_the_gain_scales_the_configured_volume_and_never_goes_to_zero():
    body = Body()
    qa.quiet_during(body.set_volume, 80, 0.5, body.action, schedule=lambda s, fn: None)
    assert body.calls[0] == ("volume", 40)
    body2 = Body()
    qa.quiet_during(body2.set_volume, 100, 0.0, body2.action, schedule=lambda s, fn: None)
    assert body2.calls[0] == ("volume", 1)


def test_it_still_runs_the_action_when_the_volume_cannot_be_set():
    body = Body(fail_volume=True)
    qa.quiet_during(body.set_volume, 100, 0.5, body.action, schedule=lambda s, fn: None)
    assert body.calls == [("action",)]


def test_a_bad_setting_falls_back_to_half():
    assert qa.clamp_gain("loud") == 0.5
    assert qa.clamp_gain(3) == 1.0
    assert qa.clamp_gain(-1) == 0.0
