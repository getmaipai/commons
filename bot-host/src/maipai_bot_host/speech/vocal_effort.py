"""HUM-71: how hard a line was spoken, on the robot, with or without a hub.

The same rule as the Stack's ``speech/vocalEffort.ts`` (HUM-41); its numbers live in
``spec/vocab/vocal-effort-thresholds.json``. A guess about one utterance: nothing is stored or logged.
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np

_SPEC_PATH = Path(__file__).resolve().parents[4] / "spec" / "vocab" / "vocal-effort-thresholds.json"
T = json.loads(_SPEC_PATH.read_text())
#: A whisper is answered at this share of the person's own volume.
WHISPER_VOLUME_SHARE = 0.4


def vocal_effort(samples: np.ndarray, sample_rate: int) -> str:
    """``whisper``, ``soft``, ``normal``, ``raised`` or ``unknown`` for mono float audio."""
    pcm = np.asarray(samples, dtype=np.float64)
    if sample_rate <= 0 or pcm.size < sample_rate * T["min_duration_s"] or not np.all(np.isfinite(pcm)):
        return "unknown"
    frame = max(1, round(sample_rate * T["frame_s"]))
    hop = max(1, round(sample_rate * T["hop_s"]))
    probes = np.array(T["tilt_probe_hz"], dtype=np.float64)
    basis = np.exp(-2j * np.pi * np.outer(probes, np.arange(frame)) / sample_rate)
    low = (probes >= probes.min()) & (probes <= T["tilt_low_max_hz"])
    high = probes >= T["tilt_high_min_hz"]
    min_lag = sample_rate // T["pitch_max_hz"]
    max_lag = min(sample_rate // T["pitch_min_hz"], frame - 1)

    active = voiced = 0
    energy = low_energy = high_energy = 0.0
    pitches: list[float] = []
    for start in range(0, pcm.size - frame + 1, hop):
        block = pcm[start : start + frame]
        square = float(block @ block)
        if np.sqrt(square / frame) < T["noise_floor_rms"]:
            continue
        active += 1
        energy += square
        power = np.abs(basis @ block) ** 2
        low_energy += float(power[low].sum())
        high_energy += float(power[high].sum())
        best, best_lag = 0.0, 0
        for lag in range(min_lag, max_lag + 1):
            x, y = block[lag:], block[:-lag]
            scale = float(x @ x) * float(y @ y)
            corr = float(x @ y) / np.sqrt(scale or 1.0)
            if corr > best:
                best, best_lag = corr, lag
        if best > T["voiced_correlation"] and best_lag:
            voiced += 1
            pitches.append(sample_rate / best_lag)
    if not active:
        return "unknown"
    if voiced / active < T["whisper_voiced_share"]:
        return "whisper"
    pitches.sort()
    median_pitch = pitches[len(pitches) // 2] if pitches else 0.0
    tilt = 10 * np.log10((high_energy or 1e-12) / (low_energy or 1e-12))
    if tilt > T["raised_tilt_db"] and median_pitch > T["raised_pitch_hz"]:
        return "raised"
    if 20 * np.log10(np.sqrt(energy / (active * frame))) < T["soft_level_dbfs"]:
        return "soft"
    return "normal"


class EffortVolume:
    """Lowers the robot's own voice after a whisper until a normal or raised line."""

    def __init__(self, person_volume: float) -> None:
        self.person_volume = float(person_volume)
        self.volume = self.person_volume

    def after_utterance(self, effort: str) -> dict[str, str]:
        """Apply one line's effort; returns the message for the hub."""
        if effort == "whisper":
            self.volume = self.person_volume * WHISPER_VOLUME_SHARE
        elif effort in ("normal", "raised"):
            self.volume = self.person_volume
        return {"type": "effort", "value": effort}
