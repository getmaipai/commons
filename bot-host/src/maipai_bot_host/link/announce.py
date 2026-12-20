"""Body neutral handler for Home's ``announce`` device command."""

from __future__ import annotations

import re
from collections.abc import Callable, Mapping
from threading import Lock

_CONTROL = re.compile(r"[\x00-\x1f\x7f]")
TEXT_MAX = 200


def clean_text(value: object) -> str:
    if not isinstance(value, str):
        return ""
    folded = " ".join(_CONTROL.sub(" ", value).split())
    if len(folded) <= TEXT_MAX:
        return folded
    cut = folded[:TEXT_MAX]
    return (cut.rsplit(" ", 1)[0] if " " in cut else cut).rstrip()


class AnnounceHandler:
    """Speak accepted command text through the host's playback callback.

    ``state`` returns a snapshot with muted, asleep, held and in_call booleans.
    Urgent announcements bypass asleep, held and call gates, but never mute.
    """

    def __init__(
        self,
        *,
        speak: Callable[[str, bool], object],
        state: Callable[[], Mapping[str, object]],
        ack: Callable[[str, str], object],
    ) -> None:
        self._speak = speak
        self._state = state
        self._ack = ack
        self._seen: set[str] = set()
        self._lock = Lock()

    def __call__(self, payload: dict) -> dict:
        command_id = payload.get("id")
        if not isinstance(command_id, str) or not command_id:
            raise ValueError("announce command requires a nonempty id")
        with self._lock:
            if command_id in self._seen:
                return {"status": "replayed"}
            self._seen.add(command_id)

        def finish(status: str, reason: str | None = None) -> dict:
            self._ack(command_id, status if reason is None else f"refused:{reason}")
            result = {"status": status}
            if reason is not None:
                result["reason"] = reason
            return result

        text = clean_text(payload.get("text"))
        if not text:
            return finish("refused", "empty")
        urgent = payload.get("urgent") is True
        state = self._state()
        if state.get("muted"):
            return finish("refused", "muted")
        if not urgent:
            for key in ("asleep", "held", "in_call"):
                if state.get(key):
                    return finish("refused", key)
        self._speak(text, urgent)
        return finish("delivered")
