from __future__ import annotations

import pytest

from maipai_bot_host.aim import Aim, AimLimits, Pose, geometry_hello, parse_aim, picture_query

LIMITS = AimLimits(-170, 170, -30, 25, 60)


def test_parse_aim_clamps_and_defaults() -> None:
    aim = parse_aim(
        {
            "type": "command",
            "name": "aim",
            "command_id": "aim",
            "aim_id": "find_1",
            "yaw_deg": 190,
            "pitch_deg": -40,
            "max_deg_per_s": 2,
            "hold_s": 2000,
        },
        LIMITS,
    )
    assert aim == Aim("find_1", 170, -30, 5, 1800, True)
    assert parse_aim({"type": "command", "name": "aim", "aim_id": "id"}, LIMITS) == Aim("id", None, None, 60, 30, False)


@pytest.mark.parametrize("aim_id", ["", "a" * 65, "bad id", "å"])
def test_parse_aim_rejects_invalid_id(aim_id: str) -> None:
    assert parse_aim({"type": "command", "name": "aim", "aim_id": aim_id}, LIMITS) is None


@pytest.mark.parametrize("value", [True, float("nan"), float("inf"), "2"])
def test_parse_aim_rejects_invalid_numbers(value: object) -> None:
    assert parse_aim({"type": "command", "name": "aim", "aim_id": "ok", "yaw_deg": value}, LIMITS) is None


def test_pose_query_and_picture_query() -> None:
    pose = Pose(12.34, -4.56, 0, True)
    assert pose.query() == {"yaw": "12.3", "pitch": "-4.6", "body_yaw": "0.0", "settled": "1"}
    assert picture_query("find", pose, "a b", True) == "purpose=find&aim_id=a+b&yaw=12.3&pitch=-4.6&body_yaw=0.0&settled=1&clamped=1"
    assert picture_query("find", blocked="held") == "purpose=find&blocked=held"
    with pytest.raises(ValueError):
        picture_query("find", blocked="busy")


def test_geometry_hello() -> None:
    assert geometry_hello(87.6, 58.0, LIMITS) == {
        "geometry": {"hfov_deg": 87.6, "vfov_deg": 58.0, "yaw_min_deg": -170, "yaw_max_deg": 170, "pitch_min_deg": -30, "pitch_max_deg": 25}
    }
