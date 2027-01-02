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


def command(name: str, **extra: Any) -> dict[str, Any]:
    return {"type": "command", "name": name, **extra}
