"""When a bot makes a soft sound around a wake, the same on every bot with a speaker.

Listening is silent: the bot shows it with its body and lights. When Home starts thinking in the turn a person's wake opened, the
bot sounds the thinking ping, a soft two-beep ping with a fading echo, and repeats it until Home speaks, listens again or the
session ends. A soft wake (the name heard in a sentence, a held look) gets the same. Home thinks only about words meant for the
bot, so overheard speech that Home drops makes no sound. Nothing sounds without a person's wake, and one wake gets one stretch
of pings. The ping is made here in plain Python, so a bot's small always-on process never loads numpy for it; the bot plays it
under its own volume and sound settings.
"""

from __future__ import annotations

import math
from collections.abc import Callable

THINKING = "thinking"  # the sound id
RATE = 16000
PEAK = 0.08  # very soft: the owner found 0.11 too loud (2027-01-01)
LOOP_S = 2.0  # one ping and its echoes; ``render`` returns this much, and the bot repeats it while ``stop`` has not come
_BEEP_S = 0.11
_ECHO_S, _ECHO_GAIN, _ECHOES = 0.33, 0.45, 5
#: (start seconds, hertz, loudness) of the beeps in one ping.
_NOTES: dict[str, tuple[tuple[float, float, float], ...]] = {THINKING: ((0.0, 659.25, 1.0), (0.16, 880.0, 0.8))}
#: The ``woke`` words (what Home is told woke the bot) that are a person's wake, loud or soft.
PERSON_WAKES = frozenset({"wake_word", "antenna", "soft_word", "stare"})


class TurnTones:
    """``play(sound_id)`` starts a sound on the bot's speaker and ``stop(sound_id)`` ends it.

    Call ``wake`` for every session start and ``state`` with Home's states. A bot that passes ``stop`` repeats the ping from
    ``play`` until ``stop``; a bot that passes none plays it once.
    """

    def __init__(self, play: Callable[[str], None], stop: Callable[[str], None] | None = None) -> None:
        self._play = play
        self._stop = stop
        self._armed = False
        self._sounding = False

    def wake(self, woke: str | None) -> None:
        """A session begins. Anything but a person's wake (a notice, a restart, None) disarms."""
        self._quiet()
        self._armed = woke in PERSON_WAKES

    def state(self, value: str) -> None:
        if value == "thinking" and self._armed:
            self._armed = False
            self._sounding = True
            self._play(THINKING)
        elif value != "thinking":
            self._quiet()

    def end(self) -> None:
        self._armed = False
        self._quiet()

    def _quiet(self) -> None:
        if self._sounding:
            self._sounding = False
            if self._stop is not None:
                self._stop(THINKING)


def render(sound: str, rate: int = RATE) -> list[float]:
    """Mono samples for one loop of a sound. Each beep swells and fades (no click) and leaves fading echoes."""
    out = [0.0] * int(LOOP_S * rate)
    count = int(_BEEP_S * rate)
    for start, hertz, loud in _NOTES[sound]:
        for echo in range(_ECHOES + 1):
            at, gain = int((start + echo * _ECHO_S) * rate), loud * _ECHO_GAIN**echo
            for i in range(min(count, len(out) - at)):
                out[at + i] += gain * math.sin(2 * math.pi * hertz * i / rate) * math.sin(math.pi * i / count) ** 2
    top = max(map(abs, out)) or 1.0
    return [PEAK * sample / top for sample in out]
