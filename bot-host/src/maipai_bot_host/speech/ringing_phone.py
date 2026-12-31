"""A phone ringing in the room, found by ear from the microphone alone.

A ring is a near-pure tone burst that comes back on a steady beat. A block is "tonal" when most of its energy sits in a
few spectral lines; tonal blocks join into bursts, and three bursts of ring length, on the same pitch and evenly spaced,
are a ring. Short beeps (ovens, smoke alarm pulses), speech syllables and continuous music do not make that pattern.
A ringtone that is a changing tune with no steady beat is not found. Pure arithmetic: no robot library, no audio kept.
Every number is an UNMEASURED design default until a robot run counts hits and false alarms in real rooms.
"""

from __future__ import annotations

from ..lazy_numpy import np

RATE = 16000
MIN_RMS = 0.008  # quieter than this (full scale 1.0) is not a ring across a room
BAND_HZ = (300.0, 2500.0)  # below the usual smoke alarm pitch
TOP_BINS = 6  # two tones, three lines each under a Hann window
TONAL_SHARE = 0.65  # this much of the block's energy sits in those lines
MERGE_GAP_S = 0.3  # a double ring's short gap stays inside one burst
BURST_S = (0.7, 4.0)
PERIOD_S = (2.0, 8.0)  # from one burst start to the next
PERIOD_SPREAD = 0.2
PITCH_SPREAD = 0.08
BURSTS = 3


class RingingPhoneDetector:
    """Feed it the microphone's blocks; ``accept`` is True once each time another evenly spaced ring burst ends."""

    def __init__(self, *, sample_rate: int = RATE) -> None:
        self._rate = sample_rate
        self._t = 0.0  # seconds of audio heard: the clock is the samples themselves
        self._start: float | None = None
        self._last_tonal = 0.0
        self._pitches: list[float] = []
        self._bursts: list[tuple[float, float]] = []  # (start, pitch)

    def accept(self, block) -> bool:
        """One mono block, int16 or float in -1..1, of about 30 to 100 ms."""
        x = np.asarray(block).ravel()
        if x.size == 0:
            return False
        scale = 32768.0 if x.dtype.kind == "i" else 1.0
        x = x.astype(np.float64) / scale
        began, self._t = self._t, self._t + x.size / self._rate
        pitch = self._pitch(x)
        if pitch is not None:
            if self._start is None:
                self._start, self._pitches = began, []
            self._last_tonal = self._t
            self._pitches.append(pitch)
            return False
        if self._start is None or self._t - self._last_tonal <= MERGE_GAP_S:
            return False
        start, self._start = self._start, None
        if not BURST_S[0] <= self._last_tonal - start <= BURST_S[1]:
            return False
        self._bursts = [*self._bursts, (start, float(np.median(self._pitches)))][-BURSTS:]
        return self._ringing()

    def _pitch(self, x) -> float | None:
        """The block's pitch in Hz when it is loud and nearly all tone, else None."""
        if float(np.sqrt(np.mean(x * x))) < MIN_RMS:
            return None
        power = np.abs(np.fft.rfft(x * np.hanning(x.size))) ** 2
        freqs = np.fft.rfftfreq(x.size, 1 / self._rate)
        band = np.where((freqs >= BAND_HZ[0]) & (freqs <= BAND_HZ[1]), power, 0.0)
        top = np.argsort(band)[-TOP_BINS:]
        lines = float(band[top].sum())
        if lines < TONAL_SHARE * float(power.sum()):
            return None
        return float((freqs[top] * band[top]).sum() / lines)

    def _ringing(self) -> bool:
        if len(self._bursts) < BURSTS:
            return False
        starts, pitches = zip(*self._bursts)
        periods = [b - a for a, b in zip(starts, starts[1:])]
        return (
            all(PERIOD_S[0] <= p <= PERIOD_S[1] for p in periods)
            and max(periods) - min(periods) <= PERIOD_SPREAD * max(periods)
            and max(pitches) - min(pitches) <= PITCH_SPREAD * max(pitches)
        )
