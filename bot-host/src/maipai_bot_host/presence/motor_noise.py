"""What this body's own servos sound like in its own microphone, measured once and taken out again.

While the motors drive they leave a steady hiss on the microphone, and every later listener (the music detector, the speech
gate) has to judge audio against that hiss instead of against silence. ``MotorNoiseProfiler`` watches the blocks that arrive
while the motors are driving, keeps the quietest of them as the body's own floor and the average of their spectra as its shape,
and writes both to one small JSON file. ``load_profile`` reads that file back and ``MotorNoise.subtract`` takes the hiss out of
a block: each frequency band loses what the profile says it carries, and the block never comes back louder than it went in.

The measurement happens once per body, after a restart or a move to another surface would make it stale. Pure arithmetic and one
file: no robot library, no thread, no clock of its own.
"""

from __future__ import annotations

import json
import logging
import math
import os
import tempfile
from collections import deque
from pathlib import Path
from typing import Any

import numpy as np
import numpy.typing as npt

logger = logging.getLogger("maipai_bot_host.presence.motor_noise")

SAMPLE_RATE = 16000
BLOCK_SAMPLES = 512  # 32 ms at 16 kHz, the cadence speech/capture.py hands out
MIN_BLOCKS = 8  # fewer driven blocks than this and the profile is not written
MEMORY_BLOCKS = 96  # only the most recent driven blocks are kept, about three seconds
# Band edges in Hz. Each band keeps one level, so a whine at one pitch does not drag the rest of the spectrum down.
BAND_EDGES_HZ = (200.0, 500.0, 1000.0, 2000.0, 4000.0, 8000.0)


def _band_spans(size: int, sample_rate: float) -> list[slice]:
    """For each band, the slice of the rfft bins it owns (empty when a short block has none)."""
    freqs = np.fft.rfftfreq(size, 1.0 / sample_rate)
    edges = (0.0, *BAND_EDGES_HZ, float("inf"))
    spans: list[slice] = []
    for low, high in zip(edges, edges[1:]):
        where = np.flatnonzero((freqs >= low) & (freqs < high))
        spans.append(slice(int(where[0]), int(where[-1]) + 1) if where.size else slice(0, 0))
    return spans


def _rms(block: npt.NDArray[np.float64]) -> float:
    return float(math.sqrt(float(np.mean(block * block)))) if block.size else 0.0


def _band_levels(block: npt.NDArray[np.float64], sample_rate: float) -> list[float]:
    # Divided by sqrt(size), so a level learned from one block length fits a block of any other length.
    magnitude = np.abs(np.fft.rfft(block)) / math.sqrt(block.size)
    return [float(magnitude[span].mean()) if span.stop > span.start else 0.0 for span in _band_spans(block.size, sample_rate)]


class MotorNoise:
    """A finished profile: the floor level, the band shape and the subtraction built from them."""

    def __init__(self, floor_rms: float, bands: list[float], *, sample_rate: int = SAMPLE_RATE) -> None:
        self.floor_rms = float(floor_rms)
        self.bands = [float(level) for level in bands]
        self.sample_rate = int(sample_rate)

    def as_dict(self) -> dict[str, Any]:
        return {"sample_rate": self.sample_rate, "floor_rms": self.floor_rms, "bands": list(self.bands)}

    def subtract(self, block: npt.NDArray[np.float32] | npt.NDArray[np.float64] | Any) -> npt.NDArray[np.float64]:
        """One block out, with the body's own hiss taken out of it. A silent or empty block comes back unchanged."""
        arr = np.asarray(block, dtype=np.float64).ravel()
        if arr.size == 0 or self.floor_rms <= 0.0:
            return arr
        spectrum = np.fft.rfft(arr)
        magnitude, phase = np.abs(spectrum), np.angle(spectrum)
        for span, level in zip(_band_spans(arr.size, self.sample_rate), self.bands):
            if span.stop > span.start:
                magnitude[span] = np.maximum(magnitude[span] - level * math.sqrt(arr.size), 0.0)
        cleaned = np.fft.irfft(magnitude * np.exp(1j * phase), n=arr.size)
        # Never hand back something louder than what came in: the subtraction may leave a hole, not add energy.
        before, after = _rms(arr), _rms(cleaned)
        return cleaned * (before / after) if after > before > 0.0 else cleaned


class MotorNoiseProfiler:
    """Feed it each captured block with a flag for whether the motors were driving; ``finish`` writes the file."""

    def __init__(self, path: str | os.PathLike[str], *, sample_rate: int = SAMPLE_RATE) -> None:
        self.path = Path(path)
        self.sample_rate = int(sample_rate)
        self._driven: deque[npt.NDArray[np.float64]] = deque(maxlen=MEMORY_BLOCKS)

    @property
    def ready(self) -> bool:
        """True once enough driven blocks have been seen for a profile to be worth writing."""
        return len(self._driven) >= MIN_BLOCKS

    def observe(self, block: npt.NDArray[np.float32] | npt.NDArray[np.float64] | Any, *, motors_driving: bool = False) -> bool:
        """One block in; True when a profile is ready. Blocks heard while the motors rest are ignored."""
        arr = np.asarray(block, dtype=np.float64).ravel()
        if motors_driving and arr.size:
            self._driven.append(arr)
        return self.ready

    def finish(self) -> MotorNoise | None:
        """Build the profile from the driven blocks seen and write it. None when too few were seen."""
        if not self.ready:
            return None
        blocks = list(self._driven)
        profile = MotorNoise(
            min(_rms(b) for b in blocks),
            [sum(_band_levels(b, self.sample_rate)[i] for b in blocks) / len(blocks) for i in range(len(BAND_EDGES_HZ) + 1)],
            sample_rate=self.sample_rate,
        )
        _write(self.path, profile.as_dict())
        logger.info("motor noise profile written to %s (floor %.5f)", self.path, profile.floor_rms)
        return profile


def _write(path: Path, data: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent)
    with os.fdopen(fd, "w", encoding="utf-8") as handle:
        json.dump(data, handle)
    os.replace(tmp, path)


def load_profile(path: str | os.PathLike[str], *, sample_rate: int = SAMPLE_RATE) -> MotorNoise | None:
    """The profile stored at ``path``, or None when there is none yet or the file is broken."""
    try:
        data = json.loads(Path(path).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    if not isinstance(data, dict):
        return None
    floor = data.get("floor_rms")
    bands = data.get("bands")
    if not isinstance(floor, int | float) or not isinstance(bands, list) or not bands:
        return None
    try:
        return MotorNoise(float(floor), [float(level) for level in bands], sample_rate=int(data.get("sample_rate") or sample_rate))
    except (TypeError, ValueError):
        return None
