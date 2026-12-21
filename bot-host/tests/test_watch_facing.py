"""HUM-96: the face watch reports each tracked face's head direction, from the HUM-80 head pose."""

from types import SimpleNamespace

import numpy as np

from maipai_bot_host.vision.landmarks import FiveLandmarks
from maipai_bot_host.vision.watch import VisionWatch


def frontal(dx=0.0):
    return FiveLandmarks(
        bbox=(120 + dx, 70, 80, 100),
        right_eye=(140 + dx, 100),
        left_eye=(180 + dx, 100),
        nose=(160 + dx, 122),
        right_mouth=(145 + dx, 141),
        left_mouth=(175 + dx, 141),
    )


class Detector:
    def detect(self, frame):
        return [frontal(dx=60.0)]


def test_a_tracked_face_is_reported_with_its_head_direction():
    now = [10.0]
    frame = np.zeros((240, 320, 3), dtype=np.uint8)
    watch = VisionWatch(
        SimpleNamespace(get_frame=lambda: frame), Detector(), object(), object(), device_level="presence", clock=lambda: now[0]
    )
    watch.step()
    (face,) = watch.facing()
    assert face.x > 0.3 and abs(face.yaw_deg) < 25 and face.size > 0
    snapshot = watch.current()
    assert snapshot.attended_landmarks == frontal(dx=60.0)
    now[0] += 5.0
    assert watch.facing() == ()
