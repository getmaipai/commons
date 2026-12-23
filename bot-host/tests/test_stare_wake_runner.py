from dataclasses import dataclass

from maipai_bot_host.presence.stare_wake_runner import StareSettings, StareWakeRunner, look_of

WIDTH = 480.0


@dataclass
class Face:
    bbox: tuple
    left_eye: tuple
    right_eye: tuple
    nose: tuple


def face(cx=240.0, size=96.0, nose_dx=0.0, nose_dy=None):
    """A face of the given width in the middle of the picture; eyes 0.4 of the width apart."""
    span = size * 0.4
    eye_y = 200.0
    drop = span * 35.0 / 64.0 if nose_dy is None else nose_dy
    return Face((cx - size / 2, 150.0, size, size), (cx - span / 2, eye_y), (cx + span / 2, eye_y), (cx + nose_dx, eye_y + drop))


def run(runner, faces, step=0.2, free=True):
    return [round(i * step, 1) for i, f in enumerate(faces) if runner.step(i * step, [f] if f else [], WIDTH, free=free)]


def test_a_face_turned_to_the_camera_reads_level_and_straight():
    look = look_of(face(), WIDTH)
    assert abs(look.yaw_deg) < 1 and abs(look.pitch_deg) < 1 and look.size == 0.2 and look.eyes_open


def test_a_turned_or_tipped_head_reads_away_and_a_small_face_reads_nothing():
    assert abs(look_of(face(nose_dx=12.0), WIDTH).yaw_deg) > 20
    assert look_of(face(nose_dy=2.0), WIDTH).pitch_deg > 30  # nose nearly on the eye line: the head is tipped up
    assert look_of(face(size=30.0), WIDTH) is None


def test_a_held_look_wakes_once_and_a_turned_head_never_does():
    woke = []
    assert run(StareWakeRunner(lambda: woke.append(1)), [face()] * 20) == [1.0] and woke == [1]
    assert run(StareWakeRunner(lambda: woke.append(1)), [face(nose_dx=12.0)] * 20) == [] and woke == [1]
    assert run(StareWakeRunner(lambda: woke.append(1)), [None] * 20) == []


def test_the_nearest_face_decides():
    runner = StareWakeRunner(lambda: None)
    far_at_me, near_away = face(cx=120.0, size=50.0), face(cx=330.0, size=140.0, nose_dx=20.0)
    assert not any(runner.step(i * 0.2, [far_at_me, near_away], WIDTH) for i in range(20))


def test_a_look_held_while_the_body_is_busy_is_spent_and_a_refusal_is_kept():
    woke = []
    runner = StareWakeRunner(lambda: woke.append(1))
    assert run(runner, [face()] * 10, free=False) == []
    assert [runner.step(2.0 + i * 0.2, [face()], WIDTH) for i in range(10)] == [False] * 10 and not woke
    refusing = StareWakeRunner(lambda: "muted")
    assert run(refusing, [face()] * 10) == [] and refusing.last_refusal == "muted" and refusing.wakes == 0

    def broken():
        raise RuntimeError("no unit")

    assert run(StareWakeRunner(broken), [face()] * 10) == []


def test_sensitivity_sets_the_hold():
    runner = StareWakeRunner(lambda: None, "high")
    assert run(runner, [face()] * 10, step=0.1) == [0.7]
    runner.set_sensitivity("low")
    assert [round(20 + i * 0.1, 1) for i in range(30) if runner.step(20 + i * 0.1, [face()], WIDTH)] == [21.5]


def test_the_setting_is_off_until_home_says_on_and_off_with_the_camera():
    settings = StareSettings()
    assert settings.apply({"robot.idle.level": 2}) is None and settings.apply(None) is None
    assert settings.apply({"robot.wake.stare_sensitivity": "high"}) == {"on": False, "sensitivity": "high"}
    assert settings.apply({"robot.wake.stare": True}) == {"on": True, "sensitivity": "high"}
    assert settings.apply({"robot.vision": "none"}) == {"on": False, "sensitivity": "high"}
    assert settings.apply({"robot.vision": "continual", "robot.wake.stare_sensitivity": "loud"}) == {"on": True, "sensitivity": "medium"}
    assert settings.apply({"robot.wake.stare": "yes"})["on"] is False
