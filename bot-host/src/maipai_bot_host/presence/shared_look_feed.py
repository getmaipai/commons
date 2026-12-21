"""Pure geometry for turning tracked face landmarks into shared-look samples."""

from __future__ import annotations

import math
from collections.abc import Callable, Sequence

from maipai_bot_host.vision.head_pose import HeadPose
from maipai_bot_host.vision.landmarks import FiveLandmarks


def look_sample_and_company(
    attended: FiveLandmarks | None,
    attended_pose: HeadPose | None,
    other_faces: Sequence[FiveLandmarks],
    solve: Callable[[FiveLandmarks], HeadPose | None],
) -> tuple[tuple[float, float] | None, int]:
    """Return (yaw, bearing) in radians and nearby same-way face count."""
    if attended is None or attended_pose is None:
        return None, 0
    bearing = math.radians(attended_pose.bearing_deg)
    sample = (math.radians(attended_pose.yaw_deg), bearing)
    others = 0
    for face in other_faces:
        pose = solve(face)
        if pose is not None and abs(math.radians(pose.bearing_deg) - bearing) <= math.radians(20.0):
            others += 1
    return sample, others
