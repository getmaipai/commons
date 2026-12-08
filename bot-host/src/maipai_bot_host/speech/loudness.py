"""One loudness step for every spoken voice (owner request 2026-12-03: all voices louder, automatically).

Every voice the host plays to the unit (built-in, own-LLM address, Home) reaches the bot's audio player (its locked frame writer); the gain is applied there, once, so no voice
can skip it and none is lifted twice. The unit's volume cap is untouched: this fills headroom the voice leaves. A fixed gain keeps a sentence's dynamics (no per-chunk
pumping); a soft limiter keeps peaks under the ceiling so a voice that is already loud is rounded, never clipped."""

from __future__ import annotations

import numpy as np

SPEECH_GAIN = 1.4  # +2.9 dB: a built-in voice peaks near 0.65 of full scale
SPEECH_KNEE = 0.7  # below this a sample is only scaled
SPEECH_CEILING = 0.95  # no sample goes past this


def louder_speech(audio: np.ndarray) -> np.ndarray:
    """Scale by SPEECH_GAIN, then bend any sample above the knee smoothly toward the ceiling."""
    samples = np.asarray(audio, dtype=np.float32)
    if samples.size == 0:
        return samples
    scaled = samples * np.float32(SPEECH_GAIN)
    mag = np.abs(scaled)
    over = mag > SPEECH_KNEE
    if over.any():
        room = SPEECH_CEILING - SPEECH_KNEE
        mag[over] = SPEECH_KNEE + room * np.tanh((mag[over] - SPEECH_KNEE) / room)
        scaled = np.copysign(mag, scaled)
    return scaled.astype(np.float32, copy=False)
