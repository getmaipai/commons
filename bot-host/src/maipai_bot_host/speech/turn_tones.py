"""When a bot makes a soft tone around a wake, the same on every bot with a speaker.

A wake word gets a listening tone (the bot's own chime, once it can hear) and a thinking tone when Home starts thinking. A soft
wake (the name heard in a sentence, a held look) gets only the thinking tone. Home thinks only about words meant for the bot, so
overheard speech that Home drops makes no sound. Nothing sounds without a person's wake, and one wake gets one thinking tone.
The tone is made here in plain Python, so a bot's small always-on process never loads numpy for it; the bot plays it under its
own volume and sound settings.
"""

from __future__ import annotations

import math
from collections.abc import Callable

THINKING = "thinking"  # the sound id
RATE = 16000
PEAK = 0.2  # soft: half a chirp, a hint and not an announcement
_FADE_S = 0.01
_NOTES: dict[str, tuple[tuple[float, float], ...]] = {THINKING: ((520.0, 0.08), (660.0, 0.1))}  # (hertz, seconds)
#: The ``woke`` words (what Home is told woke the bot) that are a person's wake, loud or soft.
PERSON_WAKES = frozenset({"wake_word", "antenna", "soft_word", "stare"})


class TurnTones:
    """``play(sound_id)`` is the bot's speaker. Call ``wake`` for every session start, ``state`` with Home's states."""

    def __init__(self, play: Callable[[str], None]) -> None:
        self._play = play
        self._armed = False

    def wake(self, woke: str | None) -> None:
        """A session begins. Anything but a person's wake (a notice, a restart, None) disarms."""
        self._armed = woke in PERSON_WAKES

    def state(self, value: str) -> None:
        if value == "thinking" and self._armed:
            self._armed = False
            self._play(THINKING)

    def end(self) -> None:
        self._armed = False


def render(sound: str, rate: int = RATE) -> list[float]:
    """Mono samples for a tone. Each note fades in and out so the speaker does not click."""
    out: list[float] = []
    for hertz, seconds in _NOTES[sound]:
        count = int(seconds * rate)
        for i in range(count):
            fade = min(1.0, i / rate / _FADE_S, (count - 1 - i) / rate / _FADE_S)
            out.append(PEAK * fade * math.sin(2 * math.pi * hertz * i / rate))
    return out
