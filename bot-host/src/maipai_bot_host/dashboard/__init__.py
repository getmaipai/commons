"""EXPR-05: a body-agnostic web dashboard, shared by every bot.

Shows a body's live head pose, antennas, body yaw, direction of arrival and presence/arbitration state, and triggers any expression
primitive by name. Everything goes through the HAL seam (``state_feed``, ``read_presence``) and ``ExpressionEngine``; no vendor module is
imported by this package, so the same page serves every body profile. ``telemetry`` is the state pump, ``server`` the HTTP server
(``DashboardServer``), ``hooks`` what a bot registers with ``seams.set_dashboard_hooks``, and ``__main__`` the command line launcher.
"""

from __future__ import annotations

from typing import Any

__all__ = ["DashboardServer"]


def __getattr__(name: str) -> Any:
    """``DashboardServer`` loads on first use, so importing ``dashboard.telemetry`` does not load the HTTP server module."""
    if name == "DashboardServer":
        from .server import DashboardServer

        return DashboardServer
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
