"""What the bot hears about the room and what Home last said about hearing help, held for the shared panel (``room_talk_panel``).

The bot calls ``update`` with ``RoomTalk.block()``; the voice socket calls ``hub_said`` with Home's decision. Memory only: nothing
here is written to disk, a log or a stat, and no history is kept. Busy or quiet is the bot's own plain reading of its numbers; whether
hearing help is on is Home's decision, shown as Home said it. Every sentence the panel shows is written here, once.
"""

from __future__ import annotations

import math
import threading
import time
from collections.abc import Mapping
from typing import Any

STALE_AFTER_S = 120.0  # the window the numbers cover: an older block says nothing about the room now
BUSY_TALK_SHARE = 0.40
SOME_TALK_SHARE = 0.25
LOUD_DBFS = -45.0

NOT_MEASURED = "Not measured on this robot"
NOT_TALKED = "Not known yet: the robot has not talked with Home since it started"

_ALWAYS_OFF = "this robot is not set to listen all the time"
_REASONS: dict[tuple[bool, str], str] = {
    (True, "talk_share"): "steady talking in the room",
    (True, "screen"): "sound from a screen",
    (True, "two_signs"): "several signs of a busy room",
    (False, "quiet"): "the room is quiet",
    (False, "ambient"): _ALWAYS_OFF,
    (False, "not_robot"): _ALWAYS_OFF,
}

_lock = threading.Lock()
_room: tuple[float, dict[str, Any]] | None = None
_home: tuple[bool, str] | None = None


def reset() -> None:
    """Forget both: nothing is known, as when the bot has just started."""
    global _room, _home
    with _lock:
        _room = _home = None


def update(block: Mapping[str, Any]) -> None:
    """Keep the newest ``RoomTalk.block()``."""
    global _room
    with _lock:
        _room = (time.monotonic(), dict(block))


def hub_said(on: bool, reason: str) -> None:
    """Keep what Home last said about hearing help."""
    global _home
    with _lock:
        _home = (bool(on), str(reason))


def _number(value: Any, low: float, high: float) -> float | None:
    if isinstance(value, bool) or not isinstance(value, int | float) or not math.isfinite(value) or not low <= value <= high:
        return None
    return float(value)


def view() -> dict[str, Any]:
    """The panel's words: ``{"room": ..., "signs": [{"label", "value"}], "help": ...}``."""
    with _lock:
        room, home = _room, _home
    block = room[1] if room and time.monotonic() - room[0] <= STALE_AFTER_S else {}
    share = _number(block.get("talk_share"), 0.0, 1.0)
    wake = _number(block.get("talk_through_wake"), 0, 1)
    bearings = block.get("directions_deg")
    directions = len(bearings) if isinstance(bearings, list | tuple) else None
    level = _number(block.get("background_dbfs"), -120.0, 0.0)

    signs = [
        share is not None and share >= SOME_TALK_SHARE,
        wake == 1,
        directions is not None and directions >= 2,
        level is not None and level >= LOUD_DBFS,
    ]
    if (share is not None and share >= BUSY_TALK_SHARE) or sum(signs) >= 2:
        state = "Busy"
    elif share is None and wake is None and directions is None and level is None:
        state = "Not known yet"
    else:
        state = "Quiet"

    heard = NOT_TALKED
    if home is not None:
        on, reason = home
        heard = "On" if on else "Off"
        if (on, reason) in _REASONS:
            heard = f"{heard}: {_REASONS[(on, reason)]}"

    several = None
    if directions is not None:
        several = "No"
        if directions:
            several = f"{'Yes' if directions >= 2 else 'No'}, from {directions} direction{'' if directions == 1 else 's'}"
    rows = (
        ("Steady talking", None if share is None else f"{round(share * 100)}% of the last two minutes"),
        ("Talk running into the wake word", None if wake is None else ("Yes" if wake == 1 else "No")),
        ("Sound from several directions", several),
        ("Background level", None if level is None else f"{'Loud' if level >= LOUD_DBFS else 'Low'} ({round(level)} dBFS)"),
    )
    return {"room": state, "signs": [{"label": label, "value": value or NOT_MEASURED} for label, value in rows], "help": heard}
