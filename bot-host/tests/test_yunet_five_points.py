"""HUM-96: the face detector keeps the two mouth corners, so head_pose can read where a face points."""

import numpy as np

from maipai_bot_host.vision.yunet import YuNetDetector, _scaled


def one_face():
    outputs = {}
    for stride in (8, 16, 32):
        n = (64 // stride) ** 2
        outputs[f"cls_{stride}"] = np.zeros((1, n, 1), np.float32)
        outputs[f"obj_{stride}"] = np.zeros((1, n, 1), np.float32)
        outputs[f"bbox_{stride}"] = np.zeros((1, n, 4), np.float32)
        outputs[f"kps_{stride}"] = np.zeros((1, n, 10), np.float32)
    outputs["cls_8"][0, 0, 0] = outputs["obj_8"][0, 0, 0] = 1.0
    outputs["kps_8"][0, 0] = np.arange(10, dtype=np.float32)
    detector = YuNetDetector.__new__(YuNetDetector)
    detector._score_threshold, detector._nms_threshold = 0.5, 0.3
    (face,) = detector._decode(outputs, 64)
    return face


def test_the_mouth_corners_are_kept_and_scaled():
    face = one_face()
    assert face.right_mouth == (48.0, 56.0) and face.left_mouth == (64.0, 72.0)
    assert _scaled(face, 2).left_mouth == (128.0, 144.0)
