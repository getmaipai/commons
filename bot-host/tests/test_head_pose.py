"""HUM-80: head yaw and pitch from five face points, numpy only.

Convention under test (the docstring of head_pose must say the same):
yaw_deg 0 faces the camera; positive yaw turns the person's nose toward the
RIGHT side of the picture. pitch_deg positive tips the nose up. bearing_deg is
where the face box center sits in the camera view, positive to the right of
the picture. yaw_deg is relative to the line from the camera to the face, so a
person at the picture edge looking straight at the camera reads about 0.
"""

from __future__ import annotations

import math

import numpy as np
import pytest

from maipai_bot_host.vision.head_pose import HeadPose, head_pose
from maipai_bot_host.vision.landmarks import FiveLandmarks

W, H, HFOV = 640, 480, 70.0
F = (W / 2.0) / math.tan(math.radians(HFOV) / 2.0)
# right eye, left eye, nose, right mouth corner, left mouth corner (mm; x right in the
# picture when facing the camera, y down, z away from the camera; the nose sticks out toward it)
MODEL = np.array(
    [[-32, 0, 0], [32, 0, 0], [0, 35, -30], [-25, 70, -5], [25, 70, -5]],
    dtype=np.float64,
)


def _rot(yaw_deg: float, pitch_deg: float) -> np.ndarray:
    a, p = math.radians(yaw_deg), math.radians(pitch_deg)
    ry = np.array([[math.cos(a), 0, -math.sin(a)], [0, 1, 0], [math.sin(a), 0, math.cos(a)]])
    rx = np.array([[1, 0, 0], [0, math.cos(p), math.sin(p)], [0, -math.sin(p), math.cos(p)]])
    return rx @ ry


def _face(yaw: float, pitch: float, cx: float = W / 2, cy: float = H / 2, depth_mm: float = 600.0) -> FiveLandmarks:
    x_mm = (cx - W / 2) * depth_mm / F
    y_mm = (cy - H / 2) * depth_mm / F
    pts = MODEL @ _rot(yaw, pitch).T + np.array([x_mm, y_mm, depth_mm])
    px = np.stack([F * pts[:, 0] / pts[:, 2] + W / 2, F * pts[:, 1] / pts[:, 2] + H / 2], axis=1)
    half = 75.0 * F / depth_mm
    box = (cx - half, cy - 1.1 * half, 2 * half, 2.2 * half)
    return FiveLandmarks(
        bbox=box,
        right_eye=tuple(px[0]),
        left_eye=tuple(px[1]),
        nose=tuple(px[2]),
        right_mouth=tuple(px[3]),
        left_mouth=tuple(px[4]),
    )


@pytest.mark.parametrize("yaw", [-60, -30, 0, 30, 60])
@pytest.mark.parametrize("pitch", [-15, 0, 15])
def test_recovers_yaw_and_pitch_within_five_degrees(yaw: int, pitch: int) -> None:
    pose = head_pose(_face(yaw, pitch), W, H, HFOV)
    assert isinstance(pose, HeadPose)
    assert abs(pose.yaw_deg - yaw) < 5.0
    assert abs(pose.pitch_deg - pitch) < 5.0


def test_a_thirty_pixel_face_gives_none() -> None:
    assert head_pose(_face(0, 0, depth_mm=3200.0), W, H, HFOV) is None


def test_face_at_the_edge_looking_at_the_camera_reads_near_zero() -> None:
    cx = W - 90.0
    bearing = math.degrees(math.atan((cx - W / 2) / F))
    # looking at the camera from there means the head is turned toward the picture's left
    pose = head_pose(_face(-bearing, 0.0, cx=cx), W, H, HFOV)
    assert pose is not None
    assert abs(pose.yaw_deg) < 5.0
    assert pose.bearing_deg == pytest.approx(bearing, abs=1.0)


def test_face_px_is_the_box_width_and_yaw_is_clamped() -> None:
    face = _face(0, 0)
    pose = head_pose(face, W, H, HFOV)
    assert pose is not None
    assert pose.face_px == pytest.approx(face.bbox[2])
    assert -90.0 <= pose.yaw_deg <= 90.0


def test_a_degenerate_face_gives_none_not_an_error() -> None:
    p = (320.0, 240.0)
    flat = FiveLandmarks(bbox=(250.0, 170.0, 140.0, 140.0), right_eye=p, left_eye=p, nose=p, right_mouth=p, left_mouth=p)
    assert head_pose(flat, W, H, HFOV) is None
