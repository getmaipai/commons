"""A spoken question opens the microphone: the one rule, for every bot.

The hub decides that a reply is expected (the line it gave the bot to say ends as a question, or its producer marked it) and
sends ``duplex_wire.reply_window(seconds)`` once the line is on its way. The bot's part is small and the same everywhere:
until the window closes it stays in the conversation, with the microphone open and no wake word needed, and starts nothing
that would end it (sleep, rest, a look-around). ``ReplyWindow`` holds that state. The hub keeps its own echo and addressed
checks on what is heard; this module never decides what is answered.

A line the bot says with no hub session (an announce) is judged with ``expects_reply``: when it asks, the bot opens a
conversation for the window right after the audio ends. A producer whose line cannot be listened to must not ask:
``may_say_unheard`` refuses a question. Capability: ``reply_window``.
"""

from __future__ import annotations

DEFAULT_SECONDS = 15.0
"""The follow-up window is 8 s (speech/follow_up.py); a question gets 7 more, the same sum ``FollowUpPolicy`` uses."""
MAX_SECONDS = 30.0

_CLOSING = "\"'”’)]*_ "


def expects_reply(line: str | None) -> bool:
    """True when the last sentence of ``line`` is a question."""
    if not line:
        return False
    text = line.strip().rstrip(_CLOSING)
    return text.endswith(("?", "？"))


def may_say_unheard(line: str | None) -> bool:
    """A line nobody will listen after may be said only when it asks nothing, anywhere in it."""
    return bool(line and line.strip()) and "?" not in line and "？" not in line


def clamp(seconds: object) -> float | None:
    """The window length a message carries, or None when it is not a usable number."""
    if isinstance(seconds, bool) or not isinstance(seconds, (int, float)) or not seconds > 0:
        return None
    return min(float(seconds), MAX_SECONDS)


class ReplyWindow:
    """Whether the bot is waiting for an answer to a question it said. One per body; the caller supplies the clock."""

    def __init__(self) -> None:
        self._until = 0.0

    def open(self, now: float, seconds: float = DEFAULT_SECONDS) -> float:
        """Open (or lengthen) the window from ``now``. Returns when it closes."""
        self._until = max(self._until, now + min(max(float(seconds), 0.0), MAX_SECONDS))
        return self._until

    def close(self) -> None:
        self._until = 0.0

    def waiting(self, now: float) -> bool:
        return now < self._until

    def remaining(self, now: float) -> float:
        return max(0.0, self._until - now)
