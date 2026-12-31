import math

from maipai_bot_host.expression.humane_move import pose_yaw_pitch


def test_yaw_and_pitch_of_a_head_pose():
    y = math.radians(30)
    pose = [[math.cos(y), -math.sin(y), 0, 0], [math.sin(y), math.cos(y), 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]
    yaw, pitch = pose_yaw_pitch(pose)
    assert round(yaw, 6) == 30 and round(pitch, 6) == 0
