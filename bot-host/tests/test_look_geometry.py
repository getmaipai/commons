import math

from maipai_bot_host.presence.look_geometry import distance_from_face_px, shared_look_bearing

D = math.radians


def test_yaw_90_straight_ahead_is_45() -> None:
    assert abs(math.degrees(shared_look_bearing(0.0, 1.5, D(90))) - 45) < 1
    assert abs(math.degrees(shared_look_bearing(0.0, 1.5, D(-90))) + 45) < 1


def test_looking_at_the_robot_is_zero() -> None:
    assert shared_look_bearing(0.0, 1.5, 0.0) == 0.0
    assert shared_look_bearing(D(20), 1.5, 0.0) == 0.0


def test_yaw_45_is_about_67() -> None:
    assert abs(math.degrees(shared_look_bearing(0.0, 1.5, D(45))) - 67.5) < 1


def test_person_off_to_the_side_looking_further_out() -> None:
    assert math.degrees(shared_look_bearing(D(20), 1.5, D(90))) > 45


def test_distance_from_face_width() -> None:
    near = distance_from_face_px(200, 640, D(80))
    far = distance_from_face_px(100, 640, D(80))
    assert abs(far - 2 * near) < 1e-9
    assert 0.2 < near < 1.0
