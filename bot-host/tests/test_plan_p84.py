"""A head that is told to roll but whose picture does not turn is a fault."""

import math

import numpy as np

from maipai_bot_host.presence.camera_self_test import camera_self_test


def _view(roll: float) -> np.ndarray:
    y, x = np.mgrid[-60:60, -80:80].astype(float)
    u, v = x * math.cos(roll) + y * math.sin(roll), -x * math.sin(roll) + y * math.cos(roll)
    return 128 + 50 * np.sin(u / 7.0) + 40 * np.cos(v / 11.0) + 30 * np.sin((u + 2 * v) / 17.0)


def _head(moves: bool):
    state = {"roll": 0.0}

    def roll_to(angle):
        state["roll"] = angle if moves else 0.0

    return roll_to, lambda: _view(state["roll"]), state


def test_plan_p84_no_image_rotation_reports_a_fault():
    roll_to, grab, _ = _head(moves=False)
    assert camera_self_test(roll_to, grab).status == "fault"


def test_plan_p84_a_turning_picture_passes_and_the_head_goes_back():
    roll_to, grab, state = _head(moves=True)
    result = camera_self_test(roll_to, grab)
    assert result.status == "ok" and abs(abs(result.turned_rad) - 0.25) < 0.05
    assert state["roll"] == 0.0


def test_plan_p84_a_blank_view_decides_nothing():
    assert camera_self_test(lambda angle: None, lambda: np.full((120, 160), 90.0)).status == "unknown"
