import math

from maipai_bot_host.presence.shared_look_feed import look_sample_and_company
from maipai_bot_host.vision.head_pose import HeadPose
from maipai_bot_host.vision.landmarks import FiveLandmarks


def _face(x=0):
    return FiveLandmarks((100 + x, 50, 80, 100), (120 + x, 75), (160 + x, 75), (140 + x, 100), (125 + x, 120), (155 + x, 120))


def test_builds_radian_sample_and_counts_other_faces_within_twenty_degrees():
    pose = HeadPose(yaw_deg=35, pitch_deg=2, face_px=80, bearing_deg=5)
    sample, others = look_sample_and_company(
        _face(), pose, [_face(80), _face(-80)], lambda face: HeadPose(52, 0, 80, 0) if face.bbox[0] > 100 else HeadPose(70, 0, 80, 30)
    )
    assert sample == (math.radians(35), math.radians(5))
    assert others == 1


def test_missing_pose_has_no_sample():
    assert look_sample_and_company(_face(), None, [], lambda _face: None) == (None, 0)
