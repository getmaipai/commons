"""The robot state frame a bot sends Home (``PUT /api/devices/me/state``), in the shape of the shared RobotState record.

Home uses it for the robot's card and to answer "how's your battery?" the same way for every bot. The power and health records
are the shared ones (``power_panel`` and ``health_record``), read from the bot's seams or handed in, so this module only adds what
the body knows: what it is doing, whether it is muted, whether it follows a person, and its care mood. Only measured things are
sent; a part that is not known is left out, never filled in. This is the one definition of the frame.
"""

from __future__ import annotations

from collections.abc import Iterable, Mapping
from typing import Any

from maipai_bot_host import capabilities as capabilities_module
from maipai_bot_host import health_record, power_panel

TURN_ACTIVITIES = ("listening", "thinking", "speaking")
WATCH_LEVELS = ("off", "presence", "identify")


def activity(
    *,
    connected: bool,
    resting: bool,
    in_turn: bool,
    turn_state: str | None,
    reconnecting: bool = False,
    default_turn: str | None = None,
) -> str:
    """One of the shared activity words. A bot not connected yet is still starting; one that lost its hub is reconnecting.

    ``default_turn`` is what an in-turn bot with no known turn word reports (a bot that always knows it passes nothing).
    """
    if not connected:
        return "starting"
    if reconnecting:
        return "reconnecting"
    if in_turn and turn_state in TURN_ACTIVITIES:
        return str(turn_state)
    if in_turn and default_turn is not None:
        return default_turn
    if resting:
        return "sleeping"
    return "idle"


def build_frame(
    *,
    connected: bool,
    resting: bool,
    in_turn: bool,
    turn_state: str | None,
    muted: bool,
    tracking: bool,
    watch_level: str | None = None,
    mood: Mapping[str, Any] | None = None,
    app_version: str | None = None,
    daemon_version: str | None = None,
    now: float | None = None,
    reconnecting: bool = False,
    default_turn: str | None = None,
    power: Mapping[str, Any] | None = None,
    health: Mapping[str, Any] | None = None,
    null_battery: bool = True,
    capabilities: Iterable[str] | None = None,
) -> dict[str, Any]:
    """The frame for one report.

    ``power`` and ``health`` are the shared records: left out, they are read from the bot's seams; a bot with no seams (no identity)
    hands them in (built with ``power_panel.reading_from`` and ``health_record.record_from``). The flat battery fields follow the power
    record; ``app_version`` is the bot program's release and ``daemon_version`` the robot daemon's (the firmware line of the hub's
    status), each sent only when the bot knows it; ``null_battery`` False leaves ``battery_level`` out when there is none
    instead of sending null. ``capabilities`` is the bot's declared capability names (``identity.declared_capabilities()``). Given, the
    frame carries them sorted, so Home can write the body block of the companion prompt from what the bot really has. Left out (the
    default), the frame is byte-for-byte what it was, and Home reads that as unknown, never as none.
    """
    power = power_panel.reading(now=now) if power is None else power
    frame: dict[str, Any] = {
        "activity": activity(
            connected=connected,
            resting=resting,
            in_turn=in_turn,
            turn_state=turn_state,
            reconnecting=reconnecting,
            default_turn=default_turn,
        ),
        "muted": bool(muted),
        "tracking": bool(tracking),
        "power": power,
        "health": health_record.record(now=now) if health is None else health,
        "on_battery": {"plugged": False, "battery": True, "low": True}.get(power.get("state")),
    }
    if null_battery or power.get("battery_level") is not None:
        frame["battery_level"] = power.get("battery_level")
    if watch_level in WATCH_LEVELS:
        frame["watch_level"] = watch_level
    if isinstance(mood, Mapping) and isinstance(mood.get("level"), str):
        frame["mood"] = dict(mood)
    if app_version:
        frame["app_version"] = app_version
    if daemon_version:
        frame["daemon_version"] = daemon_version
    if capabilities is not None:
        frame["capabilities"] = sorted(capabilities_module.validate(capabilities))
    return frame
