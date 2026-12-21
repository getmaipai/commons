"""HUM-97 stage 2 (hub rules I1 and A1): what a body sends while a television or video plays.

A body asks the hub whether to listen (``GET /api/devices/me/media-words``) and, only while it says yes, posts up to four seconds of
speech at a time (``POST`` to the same path). This class holds that state and no I/O. Off by default: the hub's per-robot setting
``robot.follow_reactions`` turns it on. Audio stays in memory only until its clip is handed over; nothing is stored or logged.
"""

from __future__ import annotations

import io
import wave

import numpy as np

CLIP_S = 4.0
#: How often the hub is asked again, and how long its yes is trusted.
ASK_EVERY_S = 10.0
#: A clip quieter than this (int16 RMS) holds no speech worth sending.
QUIET_RMS = 300.0


class MediaWordsSender:
    def __init__(self) -> None:
        self._enabled = False
        self._listen = False
        self._asked_at: float | None = None
        self._parts: list[np.ndarray] = []
        self._held = 0

    def set_enabled(self, enabled: bool) -> None:
        self._enabled = enabled
        if not enabled:
            self._listen = False
            self._asked_at = None
            self._clear()

    def should_ask(self, now: float) -> bool:
        return self._enabled and (self._asked_at is None or now - self._asked_at >= ASK_EVERY_S)

    def asked(self, listen: bool, now: float) -> None:
        self._asked_at = now
        self._listen = self._enabled and listen
        if not self._listen:
            self._clear()

    def answered(self, status: int, now: float) -> None:
        """The hub's answer to a clip. Anything but 200 stops listening until the next ask."""
        if status != 200:
            self.asked(False, now)

    def offer(self, samples: np.ndarray, sample_rate: int, now: float, *, robot_speaking: bool = False) -> bytes | None:
        """Take mono int16 audio; return a WAV clip to post once four seconds of it are held."""
        fresh = self._asked_at is not None and now - self._asked_at <= ASK_EVERY_S
        if not (self._enabled and self._listen and fresh) or robot_speaking or sample_rate <= 0:
            self._clear()
            return None
        part = np.asarray(samples, dtype=np.int16).reshape(-1).copy()
        self._parts.append(part)
        self._held += part.size
        want = int(CLIP_S * sample_rate)
        if self._held < want:
            return None
        clip = np.concatenate(self._parts)[:want]
        self._clear()
        if float(np.sqrt(np.mean(np.square(clip.astype(np.float64))))) < QUIET_RMS:
            return None
        out = io.BytesIO()
        with wave.open(out, "wb") as wav:
            wav.setnchannels(1)
            wav.setsampwidth(2)
            wav.setframerate(sample_rate)
            wav.writeframes(clip.tobytes())
        return out.getvalue()

    def _clear(self) -> None:
        self._parts = []
        self._held = 0
