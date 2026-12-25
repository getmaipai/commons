"""Shared sleeping-touch rule (capability sleep_touch), moved from the Reachy agent with its tests."""

from maipai_bot_host.presence.sleep_touch import SleepTouch

REST = (-0.17, 0.19)
PUSHED = (0.30, 0.19)


class Clock:
    now = 100.0

    def __call__(self):
        return self.now


def detector():
    clock = Clock()
    return SleepTouch(clock), clock


def test_a_push_on_a_sleeping_body_is_a_touch_once():
    det, _ = detector()
    assert det.update(REST, True) is False
    assert det.update(PUSHED, True) is False
    assert det.update(PUSHED, True) is True
    assert det.update(PUSHED, True) is False
    assert det.update(REST, True) is False
    assert det.update(PUSHED, True) is False
    assert det.update(PUSHED, True) is True


def test_the_bots_own_wake_lift_is_never_a_touch():
    det, clock = detector()
    det.update(REST, True)
    det.quiet()
    for _ in range(10):
        assert det.update(PUSHED, True) is False
    clock.now += 21
    assert det.update(REST, True) is False
    assert det.update(PUSHED, True) is False
    assert det.update(PUSHED, True) is True


def test_an_awake_body_ignores_pushes_and_slow_drift_is_not_a_touch():
    det, _ = detector()
    det.update(REST, False)
    assert det.update(PUSHED, False) is False
    det2, _ = detector()
    det2.update(REST, True)
    for step in range(1, 30):
        assert det2.update((REST[0] + step * 0.01, REST[1]), True) is False
