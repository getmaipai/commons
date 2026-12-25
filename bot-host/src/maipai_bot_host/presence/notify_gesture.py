"""Home's wordless gesture command (``notify_gesture {gesture}``): the names every body shares and the reasons a body holds still.

Home sends ``arrival`` (a face it cannot name, or someone seen a while ago: a nod) and ``perk`` (something worth a glance). A body
maps each to a cue it can play; this module is the map and the hold rule, so every bot answers the same way. A body that does not
declare the ``motion`` capability holds with ``no body``. Pure: it touches no robot.
"""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

CUES: dict[str, str] = {"arrival": "nod", "nod": "nod", "perk": "perk"}  # Home's gesture name -> the cue the body plays


def decide(
    payload: Any,
    *,
    has_body: bool,
    asleep: bool = False,
    handled: bool = False,
    faulted: bool = False,
    quiet_hours: bool = False,
) -> tuple[str | None, str | None]:
    """Return ``(cue, None)`` when the body may play the gesture, else ``(cue_or_name, why_held)``.

    The reasons, first match wins: unknown gesture, no body, asleep, being handled (held or lying down), stuck or fallen, quiet hours.
    """
    name = payload.get("gesture") if isinstance(payload, Mapping) else None
    cue = CUES.get(name) if isinstance(name, str) else None
    shown = cue or (name if isinstance(name, str) else "?")
    if cue is None:
        return shown, "unknown gesture"
    for why, held in (
        ("no body", not has_body),
        ("asleep", asleep),
        ("being handled", handled),
        ("stuck or fallen", faulted),
        ("quiet hours", quiet_hours),
    ):
        if held:
            return cue, why
    return cue, None


REST_GAP_S = 20.0  # a resting body gestures at most once in this many seconds, so a crowd at the door is one nod, not a shiver


def decide_at_rest(
    payload: Any,
    *,
    resting: bool,
    asleep: bool = False,
    handled: bool = False,
    faulted: bool = False,
    quiet_hours: bool = False,
    speaking: bool = False,
    waking: bool = False,
    since_last_s: float | None = None,
    min_gap_s: float = REST_GAP_S,
) -> tuple[str | None, str | None]:
    """The same answer as ``decide`` for a body whose own cue player is not running (before a first wake, or between sessions).

    A resting body (awake, head up, no conversation open) may play the gesture with its own motors. Reasons, first match wins:
    unknown gesture, asleep (a sleeping body never moves), being handled, stuck or fallen, quiet hours, not resting (it is mid-wake,
    mid-turn or otherwise not at rest), speaking, waking, too soon after the last gesture (``since_last_s`` under ``min_gap_s``).
    """
    name = payload.get("gesture") if isinstance(payload, Mapping) else None
    cue = CUES.get(name) if isinstance(name, str) else None
    shown = cue or (name if isinstance(name, str) else "?")
    if cue is None:
        return shown, "unknown gesture"
    for why, held in (
        ("asleep", asleep),
        ("being handled", handled),
        ("stuck or fallen", faulted),
        ("quiet hours", quiet_hours),
        ("not resting", not resting),
        ("speaking", speaking),
        ("waking", waking),
        ("too soon", since_last_s is not None and since_last_s < min_gap_s),
    ):
        if held:
            return cue, why
    return cue, None
