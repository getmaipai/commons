"""HUM-72: private, bounded smile detection and one brief return cue."""

from maipai_bot_host.presence.smile_reflex import SmileReflex, SmileSettings


def test_two_smiling_results_trigger_once():
    cues = []
    now = [10.0]
    reflex = SmileReflex(lambda crop: True, lambda: cues.append("smile"), clock=lambda: now[0])
    assert not reflex.observe(object(), enabled=True)
    now[0] += 0.5
    assert reflex.observe(object(), enabled=True)
    assert cues == ["smile"]


def test_one_smiling_result_does_not_trigger():
    cues = []
    now = [10.0]
    seen = iter([True, False])
    reflex = SmileReflex(lambda crop: next(seen), lambda: cues.append("smile"), clock=lambda: now[0])
    assert not reflex.observe(object(), enabled=True)
    now[0] += 0.5
    assert not reflex.observe(object(), enabled=True)
    assert cues == []


def test_held_robot_gives_no_smile():
    cues = []
    reflex = SmileReflex(lambda crop: True, lambda: cues.append("smile"), clock=lambda: 10)
    reflex.observe(object(), enabled=True, held=True)
    reflex.observe(object(), enabled=True, held=True)
    assert cues == []


def test_second_smile_inside_cooldown_gives_none():
    cues = []
    now = [10.0]
    reflex = SmileReflex(lambda crop: True, lambda: cues.append("smile"), clock=lambda: now[0])
    for at in (10.0, 10.5, 20.0, 20.5):
        now[0] = at
        reflex.observe(object(), enabled=True)
    assert cues == ["smile"]


def test_one_setting_at_a_time_is_enough():
    settings = SmileSettings()
    assert settings.apply({"robot.follow_gaze": True}) is None
    assert settings.apply({"robot.perception.attributes": True}) is True  # the camera setting defaults to continual
    assert settings.apply({"robot.vision": "continual"}) is True
    assert settings.apply({"robot.vision": "asked"}) is False
    assert SmileSettings().apply({"robot.vision": "continual"}) is False  # reading faces was never allowed
    assert settings.apply(None) is None
