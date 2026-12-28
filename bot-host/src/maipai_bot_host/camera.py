"""The bot's declared camera geometry and its shared fallback."""

from __future__ import annotations

import math

DEFAULT_HFOV_DEG = 68.75


def hfov_deg() -> float:
    """Configured bot camera HFOV, or the shared historical default."""
    from maipai_bot_host import identity

    current = identity.current_or_none()
    declared = None if current is None else current.hfov_deg
    return DEFAULT_HFOV_DEG if declared is None else declared


def hfov_rad() -> float:
    """Configured bot camera HFOV in radians."""
    return math.radians(hfov_deg())
