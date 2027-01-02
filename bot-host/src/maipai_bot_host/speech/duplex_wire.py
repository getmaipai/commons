"""The two-way voice wire, defined once: every message type and field the bot client and a voice server (Home's, or the
local one in ``duplex_server``) agree on.

Home's own copy of the same table is ``docs/design/duplex-wire-messages.md``. Binary frames both ways are PCM s16le, 16 kHz,
mono. Every message is additive: a receiver ignores a type it does not know. ``WIRE_VERSION`` rises only when an existing
field changes meaning; adding a type or an optional field does not raise it.
"""

from __future__ import annotations

import json
import math
from typing import Any

WIRE_VERSION = 1
DUPLEX_PATH = "/api/voice/duplex"
RATE = 16000
BLOCK_MS = 20
BYTES_PER_MS = RATE * 2 // 1000
HANDLED_LINE_MAX = 300  # the longest line a server says for a bot that handled a line itself
SAID_LINE_MAX = 400  # the longest line a bot reports having said by itself (the announce limit)
TEXT_FRAME_MAX = 4096  # a longer JSON frame from the bot is noise, not one message

STATES = ("listening", "thinking", "speaking")

# Bot to server: type -> {field: python type} for the required fields. Optional fields are not listed.
ROBOT_TO_HOME: dict[str, dict[str, type | tuple[type, ...]]] = {
    "hello": {},
    "woke": {},
    "said": {"text": str},
    "overheard": {"started_ms_ago": (int, float), "ended_ms_ago": (int, float)},
    "trace": {"id": str, "stage": str},
    "played": {"generation": (int, float), "ms": (int, float)},
    "direction": {"rad": (int, float)},
    "evidence": {"source": dict},
    "handled": {},
}

# Server to bot: type -> required fields.
HOME_TO_ROBOT: dict[str, dict[str, type | tuple[type, ...]]] = {
    "audio": {"generation": int},
    "flush": {"generation": int, "fade_ms": (int, float)},
    "state": {"value": str},
    "transcript": {"role": str, "text": str, "final": bool},
    "command": {"name": str},
    "cue": {},
    "look": {},
    "trace": {"on": bool},
    "listen": {"reason": str, "seconds": (int, float)},
    "hearing_help": {"on": bool, "reason": str},
    "floor": {"open": bool},
}


def _number(value: Any) -> bool:
    return not isinstance(value, bool) and isinstance(value, (int, float)) and math.isfinite(value)


def parse_robot_message(text: str) -> dict[str, Any] | None:
    """One JSON frame from the bot as a dict, or None when it is oversize, unreadable, of an unknown type, or missing a field."""
    if len(text) > TEXT_FRAME_MAX:
        return None
    try:
        data = json.loads(text)
    except ValueError:
        return None
    if not isinstance(data, dict):
        return None
    spec = ROBOT_TO_HOME.get(data.get("type"))  # type: ignore[arg-type]
    if spec is None:
        return None
    for name, kind in spec.items():
        value = data.get(name)
        if kind == (int, float):
            if not _number(value):
                return None
        elif isinstance(value, bool) or not isinstance(value, kind):
            return None
    if data["type"] == "direction" and not 0 <= data["rad"] <= 2 * math.pi:
        return None
    if data["type"] == "overheard" and not (0 <= data["ended_ms_ago"] < data["started_ms_ago"]):
        return None
    if data["type"] == "handled":
        say = data.get("say")
        data["say"] = say.strip()[:HANDLED_LINE_MAX] if isinstance(say, str) else ""
    return data


def audio(generation: int) -> dict[str, Any]:
    """A reply generation starts; binary audio frames follow."""
    return {"type": "audio", "generation": generation}


def flush(generation: int, fade_ms: int) -> dict[str, Any]:
    """Cut the reply, fading over ``fade_ms``."""
    return {"type": "flush", "generation": generation, "fade_ms": fade_ms}


def state(value: str) -> dict[str, Any]:
    return {"type": "state", "value": value}


def transcript(role: str, text: str) -> dict[str, Any]:
    return {"type": "transcript", "role": role, "text": text, "final": True}


def mood_cue(mood: str) -> dict[str, Any]:
    """The mood of the sentence that follows (one of ``reply_tags.MOODS``; ``spec/vocab/reply-moods.json``). Optional: a bot that
    does not know it ignores it."""
    return {"type": "cue", "cue": "mood", "mood": mood}


def parse_mood_cue(payload: dict[str, Any]) -> str | None:
    """The mood name in a ``cue`` message, or None when it is not a mood cue or names a mood this host does not know."""
    from maipai_bot_host.reply_tags import MOODS

    mood = payload.get("mood") if payload.get("cue") == "mood" else None
    return mood if isinstance(mood, str) and mood in MOODS else None


def parse_hearing_help(payload: dict[str, Any]) -> tuple[bool, str] | None:
    """``(on, reason)`` from Home's ``hearing_help`` message, or None when a field is missing or of the wrong kind."""
    on, reason = payload.get("on"), payload.get("reason")
    return (on, reason) if isinstance(on, bool) and isinstance(reason, str) else None


def said(text: str) -> dict[str, Any]:
    """Bot to server: the bot just said this line by itself (an announce), outside any reply the server sent. The server then
    knows what the person may be answering; when the line asks a question it sends ``reply_window`` back. Also valid as the
    ``said`` field of the hello, for a line said just before the session opened."""
    return {"type": "said", "text": text.strip()[:SAID_LINE_MAX]}


def reply_window(seconds: float) -> dict[str, Any]:
    """The line being said expects an answer: keep listening this long after it, with no wake word (speech/reply_window.py).
    Optional: a bot that does not know it ignores it."""
    return {"type": "listen", "reason": "reply_expected", "seconds": seconds}


def parse_reply_window(kind: str, payload: dict[str, Any]) -> float | None:
    """The seconds a ``listen`` message asks for, or None when it is not one or carries no usable length."""
    from maipai_bot_host.speech.reply_window import clamp

    if kind != "listen" or payload.get("reason") != "reply_expected":
        return None
    return clamp(payload.get("seconds"))


# The floor: while it is open the server answers every line the bot sends, with no name and whoever seems to be speaking. A bot shows
# its listening signs for exactly this state. The server opens it on a wake (the wake phrase or the name in the words, or the bot's
# ``woke`` message, also in the middle of a session), renews it after each answer, and closes it for one of these reasons.
FLOOR_CLOSED = ("quiet", "cap", "dismissed", "sleep", "closed")  # "closed": the state at session start when no floor is open
WAKE_KINDS = ("wake_word", "antenna", "stare", "soft_word")
FLOOR_SECONDS_MAX = 120.0
QUIET_WAKE_WAIT_MAX_S = 30.0


def woke(kind: str, wake_rad: float | None = None) -> dict[str, Any]:
    """Bot to server, at any time in a session: a person just woke the bot (``kind`` is one of ``WAKE_KINDS``), from ``wake_rad`` when
    the bot knows the direction. The server opens the floor; the session is not restarted."""
    message: dict[str, Any] = {"type": "woke", "woke": kind}
    if wake_rad is not None and _number(wake_rad) and 0 <= wake_rad <= 2 * math.pi:
        message["wake_rad"] = wake_rad
    return message


def floor_open(seconds: float, quiet_wake_wait_s: float | None = None) -> dict[str, Any]:
    """Server to bot: the floor is open for ``seconds`` more (sent on open and on every renewal)."""
    message: dict[str, Any] = {"type": "floor", "open": True, "seconds": seconds}
    if quiet_wake_wait_s is not None:
        message["quiet_wake_wait_s"] = quiet_wake_wait_s
    return message


def floor_closed(reason: str, quiet_wake_wait_s: float | None = None) -> dict[str, Any]:
    """Server to bot: the floor is closed (``reason`` is one of ``FLOOR_CLOSED``). Sent once at session start too, with the state then.
    ``quiet_wake_wait_s`` is the longest the server takes to answer a quiet wake: the bot drops a quiet wake only after it, so the
    wait has one definition (presence/soft_word.py)."""
    message: dict[str, Any] = {"type": "floor", "open": False, "reason": reason}
    if quiet_wake_wait_s is not None:
        message["quiet_wake_wait_s"] = quiet_wake_wait_s
    return message


def parse_floor(payload: dict[str, Any]) -> tuple[bool, float | None, str | None] | None:
    """``(open, seconds, reason)`` from a ``floor`` message, or None when it is malformed. An open floor always has usable seconds
    (0 to ``FLOOR_SECONDS_MAX``); a closed one has a reason from ``FLOOR_CLOSED`` (an unknown reason reads as "closed")."""
    is_open = payload.get("open")
    if payload.get("type") != "floor" or not isinstance(is_open, bool):
        return None
    if is_open:
        seconds = payload.get("seconds")
        if not _number(seconds) or not 0 < seconds <= FLOOR_SECONDS_MAX:
            return None
        return True, float(seconds), None
    reason = payload.get("reason")
    return False, None, reason if isinstance(reason, str) and reason in FLOOR_CLOSED else "closed"


def parse_quiet_wake_wait(payload: dict[str, Any]) -> float | None:
    """The quiet wake wait a ``floor`` message carries, in seconds, or None when it carries none or an unusable one."""
    wait = payload.get("quiet_wake_wait_s")
    return float(wait) if _number(wait) and 0 < wait <= QUIET_WAKE_WAIT_MAX_S else None


def command(name: str, **extra: Any) -> dict[str, Any]:
    return {"type": "command", "name": name, **extra}
