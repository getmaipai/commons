"""A body dances to music playing nearby, with its own servo noise taken out of the way first.

``speech/music.MusicDetector`` scores a rolling window of audio; this adds the two things a moving body needs around that
score. While the motors drive, the servos put a steady hiss into the microphone, so the quietest recent level seen during
motion is tracked as the body's own noise floor and removed from each block in energy before the block reaches the detector.
Music that survives that subtraction has to hold for ``DANCE_HOLD_S`` before a dance starts, and a stretch without music of
``STOP_AFTER_S`` ends it, so one loud bar does not make the body sway forever.

Pure and clock free: the caller passes monotonic seconds with each block. Every number here is an UNMEASURED design default
until a robot run counts false starts against real rooms.
"""

from __future__ import annotations

import math
from collections import deque
from collections.abc import Iterable

import numpy as np
import numpy.typing as npt

from maipai_bot_host.speech.music import MusicDetector

SAMPLE_RATE = 16000
BLOCK_SAMPLES = 512  # 32 ms at 16 kHz, the cadence speech/capture.py hands out
FLOOR_MEMORY_BLOCKS = 96  # the servo floor is the quietest of this many driven blocks, about three seconds
MOTOR_MARGIN = 1.4  # a block this much above the servo floor counts as sound worth scoring
DANCE_HOLD_S = 1.5  # music this steadily held before a dance starts
STOP_AFTER_S = 4.0  # this long without music ends the dance
MIN_BLOCK_RMS = 0.004  # quieter than this is silence, whatever the floor says
GATE_MEMORY_BLOCKS = 48  # blocks the loudness gate remembers: a second and a half at the capture cadence
MUSIC_BLOCKS = 8  # this many blocks of music inside that memory count as music being held


def _rms(block: npt.NDArray[np.float64]) -> float:
    return float(math.sqrt(float(np.mean(block * block))))


class DanceBeat:
    """Feed it 32 ms mono blocks with a monotonic time; it answers what the dance did this tick."""

    def __init__(self, *, sample_rate: int = SAMPLE_RATE, threshold: float = 0.55) -> None:
        self._detector = MusicDetector(sample_rate=sample_rate)
        self._threshold = float(threshold)
        self._motor_level = 0.0
        self._driven: deque[float] = deque(maxlen=FLOOR_MEMORY_BLOCKS)
        self._music_since: float | None = None
        self._quiet_since: float | None = None
        self.dancing = False
        self._gate: deque[bool] = deque(maxlen=GATE_MEMORY_BLOCKS)

    @property
    def motor_floor(self) -> float:
        """The RMS level learned while the motors were driving; 0.0 before the first driven block."""
        return self._motor_level

    def reset(self) -> None:
        """Forget the dance and the learned floor, for example after the body was carried elsewhere."""
        self.__init__(sample_rate=self._detector._sample_rate, threshold=self._threshold)

    def feed(self, block: npt.NDArray[np.float32] | Iterable[float], *, now: float, motors_driving: bool = False) -> str | None:
        """One block in; ``"start"``, ``"stop"`` or None out."""
        samples = block if isinstance(block, np.ndarray) else list(block)
        arr = np.asarray(samples, dtype=np.float64).ravel()
        if arr.size == 0:
            return None
        rms = _rms(arr)
        # Not learned while dancing: by then the driven blocks hold the music itself.
        if motors_driving and not self.dancing:
            self._driven.append(rms)
            self._motor_level = min(self._driven)
        scored, loud = self._clean(arr, rms, self._motor_level if motors_driving else 0.0)
        self._detector.accept(scored.astype(np.float32))
        self._gate.append(loud and self._detector.is_music(self._threshold))
        if sum(self._gate) >= MUSIC_BLOCKS:
            return self._hearing(now)
        return self._not_hearing(now)

    def status(self) -> dict[str, object]:
        return {"dancing": self.dancing, "motor_floor": self._motor_level}

    def _clean(self, arr: npt.NDArray[np.float64], rms: float, floor: float) -> tuple[npt.NDArray[np.float64], bool]:
        """Drop the servo floor from the block's energy. Returns the block to score and whether it counts as sound."""
        if floor <= 0.0:
            return arr, rms >= MIN_BLOCK_RMS
        gain = math.sqrt(max(0.0, rms * rms - floor * floor)) / rms if rms > 0.0 else 0.0
        return arr * gain, rms >= floor * MOTOR_MARGIN and rms >= MIN_BLOCK_RMS

    def _hearing(self, now: float) -> str | None:
        self._quiet_since = None
        if self._music_since is None:
            self._music_since = now
        if not self.dancing and now - self._music_since >= DANCE_HOLD_S:
            self.dancing = True
            return "start"
        return None

    def _not_hearing(self, now: float) -> str | None:
        self._music_since = None
        if not self.dancing:
            self._quiet_since = None
            return None
        if self._quiet_since is None:
            self._quiet_since = now
        if now - self._quiet_since >= STOP_AFTER_S:
            self.dancing = False
            self._quiet_since = None
            return "stop"
        return None
