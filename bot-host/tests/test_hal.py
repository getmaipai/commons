import pytest

from maipai_bot_host.hal.envelope import axis_bounds_rad, clamp_angle, clamp_target
from maipai_bot_host.hal.errors import OutOfEnvelope
from maipai_bot_host.hal.seam import AxisLimit, BodyProfile, HeadPose


def _axis(name, low, high, unit="deg"):
    return AxisLimit(name=name, min=low, max=high, unit=unit, source="test", date="2026-12-08")


def _profile(*axes):
    return BodyProfile(
        id="test-body",
        capabilities=[],
        axes=list(axes),
        channels=[],
        sensors=[],
        physical_cuts=[],
        speech_placement="robot",
    )


def test_degree_bounds_convert_to_radians():
    low, high = axis_bounds_rad(_axis("head_yaw", -90, 90))
    assert low == pytest.approx(-1.5708, abs=1e-3)
    assert high == pytest.approx(1.5708, abs=1e-3)


def test_non_angular_axis_is_refused():
    with pytest.raises(OutOfEnvelope):
        axis_bounds_rad(_axis("lift", 0, 0.1, unit="m"))


def test_target_inside_the_limits_passes_and_outside_raises():
    profile = _profile(_axis("head_pitch", -30, 30), _axis("head_roll", -30, 30), _axis("head_yaw", -90, 90))
    clamp_target(profile, HeadPose(pitch=0.1, roll=0.0, yaw=0.5), None, None)
    with pytest.raises(OutOfEnvelope):
        clamp_target(profile, HeadPose(pitch=1.0), None, None)


def test_unknown_axis_is_a_key_error():
    with pytest.raises(KeyError):
        clamp_angle(_profile(), "head_yaw", 0.0)
