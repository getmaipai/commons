"""Aim command parsing and picture context helpers."""

from __future__ import annotations

import math
import re
from dataclasses import dataclass
from urllib.parse import urlencode


@dataclass(frozen=True)
class AimLimits:
    yaw_min_deg: float
    yaw_max_deg: float
    pitch_min_deg: float
    pitch_max_deg: float
    max_deg_per_s: float


@dataclass(frozen=True)
class Aim:
    aim_id: str
    yaw_deg: float | None
    pitch_deg: float | None
    max_deg_per_s: float
    hold_s: float
    clamped: bool


@dataclass(frozen=True)
class Pose:
    yaw_deg: float
    pitch_deg: float
    body_yaw_deg: float
    settled: bool

    def query(self) -> dict[str, str]:
        return {
            "yaw": f"{self.yaw_deg:.1f}",
            "pitch": f"{self.pitch_deg:.1f}",
            "body_yaw": f"{self.body_yaw_deg:.1f}",
            "settled": "1" if self.settled else "0",
        }


def _finite_number(value: object) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def parse_aim(payload: dict, limits: AimLimits) -> Aim | None:
    """Parse and safely clamp a wire aim command; malformed commands return None."""
    if not isinstance(payload, dict) or payload.get("type") != "command" or payload.get("name") != "aim":
        return None
    aim_id = payload.get("aim_id")
    if not isinstance(aim_id, str) or not 1 <= len(aim_id) <= 64 or re.fullmatch(r"[A-Za-z0-9_-]+", aim_id) is None:
        return None
    values: dict[str, float | None] = {}
    for key in ("yaw_deg", "pitch_deg", "max_deg_per_s", "hold_s"):
        if key in payload:
            if not _finite_number(payload[key]):
                return None
            values[key] = float(payload[key])
        else:
            values[key] = None
    clamped = False
    yaw = values["yaw_deg"]
    pitch = values["pitch_deg"]
    speed = values["max_deg_per_s"] if values["max_deg_per_s"] is not None else limits.max_deg_per_s
    hold = values["hold_s"] if values["hold_s"] is not None else 30.0
    if yaw is not None:
        new = min(limits.yaw_max_deg, max(limits.yaw_min_deg, yaw))
        clamped |= new != yaw
        yaw = new
    if pitch is not None:
        new = min(limits.pitch_max_deg, max(limits.pitch_min_deg, pitch))
        clamped |= new != pitch
        pitch = new
    new_speed = min(limits.max_deg_per_s, max(5.0, speed))
    clamped |= new_speed != speed
    new_hold = min(1800.0, max(0.0, hold))
    clamped |= new_hold != hold
    return Aim(aim_id, yaw, pitch, new_speed, new_hold, clamped)


def picture_query(
    purpose: str, pose: Pose | None = None, aim_id: str | None = None, clamped: bool = False, blocked: str | None = None
) -> str:
    """Build an encoded query string for a picture upload."""
    if blocked is not None and blocked not in {"held", "lying"}:
        raise ValueError("blocked must be 'held' or 'lying'")
    parts: list[tuple[str, str]] = [("purpose", purpose)]
    if aim_id is not None:
        parts.append(("aim_id", aim_id))
    if blocked is not None:
        parts.append(("blocked", blocked))
    else:
        if pose is not None:
            parts.extend(pose.query().items())
        if clamped:
            parts.append(("clamped", "1"))
    return urlencode(parts)


def geometry_hello(hfov_deg: float, vfov_deg: float, limits: AimLimits) -> dict[str, dict[str, float]]:
    """Return the declared source geometry fields for a duplex hello frame."""
    return {
        "geometry": {
            "hfov_deg": hfov_deg,
            "vfov_deg": vfov_deg,
            "yaw_min_deg": limits.yaw_min_deg,
            "yaw_max_deg": limits.yaw_max_deg,
            "pitch_min_deg": limits.pitch_min_deg,
            "pitch_max_deg": limits.pitch_max_deg,
        }
    }


def bot_geometry_hello(vfov_deg: float, limits: AimLimits) -> dict[str, dict[str, float]]:
    """Declare the configured bot camera geometry without repeating its HFOV at the call site."""
    from maipai_bot_host.camera import hfov_deg as declared_hfov_deg

    return geometry_hello(declared_hfov_deg(), vfov_deg, limits)


def merge_geometry_hello(hello: dict[str, object], hfov_deg: float, vfov_deg: float, limits: AimLimits) -> dict[str, object]:
    """Return a hello dictionary with declared geometry merged into its extra keys."""
    return {**hello, **geometry_hello(hfov_deg, vfov_deg, limits)}
