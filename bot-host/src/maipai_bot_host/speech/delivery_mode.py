# Placement: host (body half of speech delivery; no Home code)
"""Adaptive speech delivery: stream while this computer keeps up, send whole replies while it does not.

A busy computer synthesizes slower than real time, so chunks pushed as they appear reach the robot late and playback underruns. This module watches the
real-time factor (synthesis seconds per audio second) of the last few replies and the load average per core. Past the high marks it says "buffered": the
caller synthesizes the whole reply first and then sends it, with a short silent pre-roll. It says "streaming" again only after several calm replies in a
row, so one slow reply never flips it and one fast reply never flips it back. Off (the default) nothing here is created.
"""

from __future__ import annotations

import logging
import os
import threading
from collections import deque
from collections.abc import Callable
from typing import Any

import numpy as np


class _Keys:
    """The bot's setting-key module, read on first use: its names and its two readers (``speech_adaptive``, ``speech_delivery_settings``)."""

    def __getattr__(self, name: str) -> Any:
        if _keys_source is None:
            raise RuntimeError(
                "No speech setting keys are set. The bot's package must call maipai_bot_host.speech.delivery_mode.configure_keys when it is imported."
            )
        return getattr(_keys_source(), name)


_keys_source: Callable[[], Any] | None = None
keys = _Keys()


def configure_keys(source: Callable[[], Any] | None) -> None:
    """``source()`` returns the bot's setting-key module (a callable so the bot may import it late)."""
    global _keys_source
    _keys_source = source


LOG = logging.getLogger("maipai_bot_host.speech.delivery_mode")
STREAMING = "streaming"
BUFFERED = "buffered"
WINDOW = 5  # replies the real-time factor is averaged over
MIN_AUDIO_S = 0.2  # a reply shorter than this says nothing about speed


def system_load() -> float:
    """Load average (1 minute) per core; 0.0 where the platform cannot say."""
    try:
        return os.getloadavg()[0] / max(1, os.cpu_count() or 1)
    except (OSError, AttributeError):
        return 0.0


class DeliveryMode:
    def __init__(self, values: Callable[[], Any], *, load: Callable[[], float] = system_load) -> None:
        self._values, self._load = values, load
        self._rtfs: deque[float] = deque(maxlen=WINDOW)
        self._mode = STREAMING
        self._calm = 0
        self._lock = threading.Lock()

    def enabled(self) -> bool:
        return keys.speech_adaptive(self._values())

    @property
    def mode(self) -> str:
        return self._mode

    def should_buffer(self) -> bool:
        """Ask before synthesizing a reply: is the computer too busy to stream it? Load alone can flip to buffered (no reply needed first)."""
        with self._lock:
            if self._mode == STREAMING and self._load() >= self._cfg()[keys.SPEECH_LOAD_HIGH_KEY]:
                self._set(BUFFERED, "load average per core is high")
            return self._mode == BUFFERED

    def record(self, synth_s: float, audio_s: float) -> str:
        """Report one finished reply; returns the mode for the next one."""
        with self._lock:
            cfg = self._cfg()
            if audio_s >= MIN_AUDIO_S:
                self._rtfs.append(synth_s / audio_s)
            if not self._rtfs:
                return self._mode
            rtf, load = sum(self._rtfs) / len(self._rtfs), self._load()
            if rtf > cfg[keys.SPEECH_RTF_HIGH_KEY] or load > cfg[keys.SPEECH_LOAD_HIGH_KEY]:
                self._calm = 0
                if self._mode == STREAMING:
                    self._set(BUFFERED, f"real-time factor {rtf:.2f}, load per core {load:.2f}")
            elif rtf < cfg[keys.SPEECH_RTF_LOW_KEY] and load < cfg[keys.SPEECH_LOAD_LOW_KEY]:
                self._calm += 1
                if self._mode == BUFFERED and self._calm >= int(cfg[keys.SPEECH_CALM_COUNT_KEY]):
                    self._set(STREAMING, f"real-time factor {rtf:.2f}, load per core {load:.2f}")
            else:
                self._calm = 0  # in between: hold the mode, restart the calm count
            return self._mode

    def preroll(self, sample_rate: int) -> np.ndarray:
        ms = self._cfg()[keys.SPEECH_PREROLL_MS_KEY]
        return np.zeros(int(sample_rate * ms / 1000), dtype=np.float32)

    def _cfg(self) -> dict[str, float]:
        return keys.speech_delivery_settings(self._values())

    def _set(self, mode: str, why: str) -> None:
        LOG.info("speech delivery now %s (%s)", mode, why)
        self._mode = mode
        self._calm = 0


ACTIVE: DeliveryMode | None = None  # set by the app while robot.speech.adaptive is on; and an off setting costs one dict lookup per reply


def current_mode() -> str | None:
    return ACTIVE.mode if ACTIVE is not None and ACTIVE.enabled() else None
