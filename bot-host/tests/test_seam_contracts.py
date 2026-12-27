"""The shared policies for wake_first, speaker_lease, wake_bearing, humane_motion, idle_gaze and ambient_light, and their contract checks
run against small fake bots (a real bot runs the same checks against its own implementation)."""

import math

import pytest

from maipai_bot_host import capabilities
from maipai_bot_host import seam_contracts as sc
from maipai_bot_host.presence import ambient_light, idle_gaze, wake_bearing
from maipai_bot_host.presence.head_owner import HeadController, LiveFace, NeverHolding
from maipai_bot_host.speech import speaker_lease


def test_the_capabilities_are_registered():
    for name in ("speaker_lease", "wake_bearing", "humane_motion", "idle_gaze", "ambient_light"):
        assert name in capabilities.KNOWN


def test_speaker_lease_contract():
    sc.check_speaker_lease(lambda path: speaker_lease.Speaker(path=path))


class FakeDoa:
    def __init__(self, replies):
        self.replies = list(replies)

    def read_doa(self):
        return self.replies.pop(0) if self.replies else None

    def head_yaw(self):
        return 0.0


def test_wake_bearing_contract_and_retry():
    sc.check_wake_bearing(FakeDoa([{"angle": math.pi / 2, "speech_detected": True}]))
    history = wake_bearing.BearingHistory()
    seam = FakeDoa([None, None, {"angle": math.pi / 2, "speech_detected": True}])
    assert wake_bearing.sample(seam, history, 1.0, tries=3, sleep=lambda s: None) is True
    assert len(history.samples) == 1
    assert wake_bearing.sample(FakeDoa([]), history, 2.0, tries=2, sleep=lambda s: None) is False


class FakeMotors:
    def __init__(self):
        self.poses = []

    def goto(self, head, body, ease):
        assert len(head) == 3 and 0.0 <= ease <= 1.0
        self.poses.append((head, body, ease))


def test_humane_motion_contract_head_leads_body_follows():
    motors = FakeMotors()
    sc.check_humane_motion(motors)
    assert motors.poses[-1][1] == pytest.approx(20.0, abs=0.5)
    mid = motors.poses[len(motors.poses) // 4]
    assert mid[0][0] / 30.0 > mid[1] / 20.0, "the head is further along than the body early in the turn"


class FakeLooker:
    def __init__(self):
        self.looks = []

    def look(self, kind, yaw, hold_s):
        self.looks.append((kind, yaw, hold_s))


def test_idle_gaze_contract_and_policy():
    sc.check_idle_gaze(FakeLooker())
    import random

    gaze = idle_gaze.Gaze(rng=random.Random(1), now=0.0)
    assert gaze.due(1.0, 0.0) is None
    kind, yaw, hold = gaze.due(200.0, 0.0)
    assert kind == "about" and abs(yaw) <= idle_gaze.YAW_LIMIT_DEG and hold > 0


class FakeSensor:
    def __init__(self, got):
        self.got = got

    def read_exposure(self):
        return self.got


def test_ambient_light_contract_and_rule():
    sc.check_ambient_light(FakeSensor((10, 0)))
    bright, _ = ambient_light.room_level(FakeSensor((1, 0)))
    dark, ev = ambient_light.room_level(FakeSensor((60000, 900)))
    assert bright == pytest.approx(1.0) and dark < 0.25 and ev > 15
    assert ambient_light.room_level(FakeSensor(None)) == (None, None)


def test_head_owner_keeps_a_face_and_lets_a_face_lock_move():
    class Hold:
        @staticmethod
        def holding(now):
            return True

    moved = []
    owner = HeadController(Hold, lambda *a, **k: moved.append(k["source"]) or (5.0, 0.0), (0.0, 0.0))
    owner.move(None, None, 5.0, 0.0, 1.0, source="glance")
    assert not moved
    owner.move(None, None, 5.0, 0.0, 1.0, source="face lock")
    assert moved == ["face lock"]
    assert LiveFace().reading(None, 0.0) is None and NeverHolding.holding(0) is False


def test_person_lock_refuses_turns_without_a_current_face_and_keeps_lock_yaw():
    from maipai_bot_host.presence.head_owner import PersonLock

    class Hold:
        @staticmethod
        def holding(now):
            return False

    moved = []
    owner = HeadController(Hold, lambda *a, **k: moved.append((k["source"], a[2])) or (a[2], a[3]), (0.0, 0.0))
    owner.lock(10.0)
    assert owner.locked is True
    owner.lock(15.0)
    assert owner.lock_yaw == 15.0
    assert owner.refusal("voice", 10.0, 50.0) == "locked on a person"
    assert owner.refusal("voice clear", 10.0, 50.0) == "locked on a person"
    assert owner.refusal("recenter", 10.0, 0.0) == "locked on a person"
    for source in ("shared look", "idle", "glance"):
        assert owner.refusal(source, 10.0, 0.0) == "locked on a person"
    owner.move(None, None, 60.0, 0.0, 1.0, now=20.0, source="voice")
    owner.move(None, None, 60.0, 0.0, 1.0, now=20.0, source="voice clear")
    owner.move(None, None, 60.0, 0.0, 1.0, now=20.0, source="sound")
    assert moved == [("sound", 60.0)]
    assert owner.lock_yaw == 15.0
    owner.move(None, None, -30.0, 0.0, 1.0, now=21.0, source="face lock")
    assert owner.lock_yaw == -30.0
    assert owner.refusal("voice scan", 22.0, 90.0) is None
    assert owner.refusal("wake scan", 22.0, 90.0) is None
    owner.saw_face()
    assert owner.refusal("voice scan", 22.0, 90.0) == "locked on a person"
    assert owner.refusal("wake scan", 22.0, 90.0) == "locked on a person"
    assert owner.refusal("voice", 22.0, 15.0) is None
    assert owner.refusal("voice", 22.0, 25.0) == "locked on a person"
    assert owner.refusal("spoken", 22.0, 90.0) is None
    assert owner.refusal("sound", 22.0, 90.0) is None
    assert owner.refusal("look up", 22.0, 90.0) is None
    owner.release_lock()
    assert owner.locked is False
    assert owner.refusal("recenter", 22.0, 0.0) is None
