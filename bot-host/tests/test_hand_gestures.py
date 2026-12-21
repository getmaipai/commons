from maipai_bot_host.presence.hand_gestures import Gesture, HandGestureDetector


def _hand(x=0.5):
    points = [(x, 0.5)] * 21
    for tip, pip, dx in ((4, 3, -0.15), (8, 6, -0.08), (12, 10, 0), (16, 14, 0.08), (20, 18, 0.16)):
        points[pip] = (x + dx * 0.5, 0.45)
        points[tip] = (x + dx, 0.3)
    return points


def test_open_palm_requires_stillness_and_emits_once():
    detector = HandGestureDetector(enabled=True)
    assert detector.step(0.0, [_hand()]) == []
    assert detector.step(0.59, [_hand()]) == []
    assert detector.step(0.61, [_hand()]) == [Gesture.OPEN_PALM]
    assert detector.step(0.8, [_hand()]) == []


def test_wave_reverses_hand_direction_three_times():
    detector = HandGestureDetector(enabled=True)
    events = []
    for i, x in enumerate([0.3, 0.5, 0.3, 0.5, 0.3, 0.5]):
        events += detector.step(i * 0.2, [_hand(x)])
    assert events == [Gesture.WAVE]


def test_off_clears_history_and_never_emits():
    detector = HandGestureDetector(enabled=False)
    for i in range(10):
        assert detector.step(i * 0.2, [_hand(0.3 if i % 2 else 0.5)]) == []


def test_a_sliding_hand_is_not_a_held_palm():
    detector = HandGestureDetector(enabled=True)
    events = []
    for i in range(8):
        events += detector.step(i * 0.2, [_hand(0.2 + i * 0.08)])
    assert events == []


def test_a_dropped_frame_does_not_end_the_cooldown():
    detector = HandGestureDetector(enabled=True)
    detector.step(0.0, [_hand()])
    assert detector.step(0.7, [_hand()]) == [Gesture.OPEN_PALM]
    detector.step(0.8, [])
    detector.step(0.9, [_hand()])
    assert detector.step(1.6, [_hand()]) == []
    assert detector.step(4.8, [_hand()]) == [Gesture.OPEN_PALM]
