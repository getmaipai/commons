"""HUM-81: the bearing of what a person looks at, in the robot's frame.

Returns a bearing only. How it is split between head and body, wrapped and
limited stays in ``presence/doa.py`` and ``expression/gaze.py``; no limits are
defined here.

Convention (the one ``doa.py`` documents): radians, 0 straight ahead,
positive to the robot's LEFT. Head yaw uses the same sign: 0 means the person
faces the robot, positive turns their gaze toward the robot's left. Callers
holding a camera-right yaw (HUM-80) negate it first.

The robot is at the origin facing +y, x to the left. The person stands at
``P = d * (sin b, cos b)``. Their look starts pointing at the robot and
rotates by the yaw; the target is assumed as far from them as the robot is.
"""

from __future__ import annotations

import math

from maipai_bot_host.presence.doa import wrap

_DEFAULT_FACE_WIDTH_M = 0.15


def shared_look_bearing(person_bearing_rad: float, person_distance_m: float, person_head_yaw_rad: float) -> float:
    """Bearing of the point the person looks at; 0 when they look at the robot."""
    d = max(float(person_distance_m), 0.0)
    px = d * math.sin(person_bearing_rad)
    py = d * math.cos(person_bearing_rad)
    ux, uy = -math.sin(person_bearing_rad), -math.cos(person_bearing_rad)
    cos_y, sin_y = math.cos(person_head_yaw_rad), math.sin(person_head_yaw_rad)
    dx = ux * cos_y - uy * sin_y
    dy = ux * sin_y + uy * cos_y
    tx, ty = px + d * dx, py + d * dy
    if math.hypot(tx, ty) < 1e-6:
        return 0.0
    return wrap(math.atan2(tx, ty))


def distance_from_face_px(face_px: float, frame_w: int, hfov_rad: float, face_width_m: float = _DEFAULT_FACE_WIDTH_M) -> float:
    """Pinhole distance from the face's width in pixels."""
    focal_px = (frame_w / 2.0) / math.tan(hfov_rad / 2.0)
    return face_width_m * focal_px / max(float(face_px), 1.0)
