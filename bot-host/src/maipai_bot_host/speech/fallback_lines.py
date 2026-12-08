# Placement: host (speech path; no Home code)
"""Pre-rendered lines the robot says when its own speech engines are down.

The speech-to-text and text-to-speech engines are one local program. When it is down the
robot cannot synthesize anything, so these few WAV files are rendered while it is up
(``scripts/render-fallback-lines.sh``), kept in the host data folder and loaded at host
start. A missing or unreadable file is skipped; with none left, the caller keeps its old behavior.
"""

from __future__ import annotations

import io
import logging
import os
import random
import wave
from collections.abc import Callable
from pathlib import Path

import numpy as np

from maipai_bot_host.speech.tts_playback import _resample

LOG = logging.getLogger("maipai_bot_host.speech.fallback_lines")

FALLBACK_DIR_ENV = "MAIPAI_FALLBACK_LINES_DIR"
# file stem -> the words the file says (the renderer and the caption both read this table)
LINES: dict[str, str] = {
    "stt-down-1": "I cannot hear you properly right now. Please try again in a minute.",
    "stt-down-2": "My ears are not working right now. Please try again in a minute.",
    "stt-down-3": "Sorry, I cannot understand you at the moment. Please try again soon.",
}


def fallback_dir(data_dir: Path | str | None = None) -> Path:
    """Where the WAV files live: ``MAIPAI_FALLBACK_LINES_DIR``, else ``<host data folder>/fallback-lines``."""
    env = os.environ.get(FALLBACK_DIR_ENV)
    if env:
        return Path(env)
    base = data_dir or os.environ.get("MAIPAI_BOT_DATA_DIR") or Path.home() / ".cache" / "maipai-body"
    return Path(base) / "fallback-lines"


def _read_wav(path: Path) -> tuple[np.ndarray, int]:
    with wave.open(io.BytesIO(path.read_bytes())) as w:
        if w.getsampwidth() != 2:
            raise ValueError("not 16-bit audio")
        rate, channels = w.getframerate(), w.getnchannels()
        pcm = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2")
    if channels > 1:
        pcm = pcm.reshape(-1, channels)[:, 0]
    if not len(pcm):
        raise ValueError("empty audio")
    return (pcm / 32768.0).astype(np.float32), rate


class FallbackLines:
    """The loaded lines: ``say`` pushes one random line through the playback path."""

    def __init__(self, clips: dict[str, tuple[np.ndarray, int]], *, pick: Callable[[list[str]], str] = random.choice):
        self._clips = clips
        self._pick = pick

    @classmethod
    def load(cls, folder: Path) -> FallbackLines:
        clips: dict[str, tuple[np.ndarray, int]] = {}
        for stem in LINES:
            path = folder / f"{stem}.wav"
            if not path.is_file():
                continue
            try:
                clips[stem] = _read_wav(path)
            except (OSError, ValueError, wave.Error, EOFError) as exc:
                LOG.warning("fallback line %s is unreadable (%s); run scripts/render-fallback-lines.sh to render it again", path, exc)
        if not clips:
            LOG.warning(
                "no fallback lines in %s; if the speech server goes down the robot will stay silent. "
                "Run scripts/render-fallback-lines.sh while the speech server is up.",
                folder,
            )
        return cls(clips)

    def __bool__(self) -> bool:
        return bool(self._clips)

    def choose(self) -> str | None:
        return self._pick(sorted(self._clips)) if self._clips else None

    def say(self, playback, stem: str | None = None) -> str | None:
        """Push one line; returns its text, or None when no line is loaded."""
        stem = stem or self.choose()
        if stem is None or stem not in self._clips:
            return None
        samples, rate = self._clips[stem]
        playback.push(_resample(samples, rate, playback.output_samplerate()))
        return LINES[stem]
