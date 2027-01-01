"""Wordless chirps and purrs (capability ``chirps``): which event sounds like what, and the sound itself.

Every sound is computed from tones here, so there are no audio files to ship or license. The bot plays the samples on its own
speaker and applies its own volume and quiet-hours rules (speech/earcon_rules.py).
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import numpy.typing as npt

RATE = 16000
PEAK = 0.4
_FADE_S = 0.01


@dataclass(frozen=True)
class Tone:
    start_hz: float
    end_hz: float
    seconds: float
    flutter_hz: float = 0.0  # how fast the loudness pulses; 0 is steady


SOUNDS: dict[str, tuple[Tone, ...]] = {
    "hello": (Tone(600, 900, 0.12), Tone(900, 1300, 0.14)),
    "yes": (Tone(800, 1200, 0.1), Tone(1200, 1250, 0.08)),
    "no": (Tone(700, 450, 0.16), Tone(450, 350, 0.14)),
    "curious": (Tone(500, 1100, 0.3),),
    "purr": (Tone(140, 120, 0.9, flutter_hz=25),),
    "thinking": (Tone(520, 520, 0.08), Tone(660, 660, 0.1)),  # speech/turn_tones.py: Home is working on the answer
}

EVENTS: dict[str, str] = {
    "woke": "hello",
    "done": "yes",
    "refused": "no",
    "face_found": "curious",
    "petted": "purr",
}


def sound_for(event: str) -> str | None:
    return EVENTS.get(event)


def render(sound: str, rate: int = RATE) -> npt.NDArray[np.float32]:
    """Mono samples for a sound id. Each tone fades in and out so the speaker does not click."""
    pieces = []
    for tone in SOUNDS[sound]:
        count = int(tone.seconds * rate)
        t = np.arange(count) / rate
        wave = np.sin(2 * np.pi * np.cumsum(np.linspace(tone.start_hz, tone.end_hz, count)) / rate)
        if tone.flutter_hz:
            wave *= 0.5 - 0.5 * np.cos(2 * np.pi * tone.flutter_hz * t)
        fade = np.minimum(1.0, np.minimum(t, t[::-1]) / _FADE_S)
        pieces.append(wave * fade * PEAK)
    return np.concatenate(pieces).astype(np.float32)
