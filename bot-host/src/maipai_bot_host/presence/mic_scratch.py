"""A fingernail drawn across the shell, heard as a second pat signal beside the antenna push.

The microphone already runs all the time, so the scratch costs no extra sensor: the audio is split at ``CUTOFF_HZ`` and what
is left above it is scored frame by frame. A scratch is high, rough and short: energy that jumps up between frames inside the
``SCRATCH_BAND_HZ`` band, held for ``SCRATCH_HOLD_S``, with nothing steady under it (a fan or a hiss has no jumps). One report
comes back per scratch, and the detector waits until the level falls back near its own quiet floor before the next one counts.

The stillness gate belongs to the caller and is honoured here through two arguments: ``held`` says the body is in a hand right
now (a hand on the shell makes noise the IMU cannot tell from a scratch), and ``quiet(seconds, now)`` starts a stretch during
which nothing is reported, for the seconds right after the body moved itself. Nothing here touches a robot; feed it blocks of
mono float32 with a monotonic time in seconds. Every number is an UNMEASURED design default until a unit run counts false
scratches against real rooms.
"""

from __future__ import annotations

import math
import time
from collections.abc import Callable, Sequence
from dataclasses import dataclass

import numpy as np

from maipai_bot_host.presence.petting import PettingLadder

RATE = 16000  # the rate every body reports today; pass another one to ``ScratchDetector`` if a body differs
FRAME_SAMPLES = 256  # 16 ms: long enough for a spectrum, short enough to catch the start of a stroke
CUTOFF_HZ = 2000.0  # below this lives room tone, speech and servo hiss; a nail on a shell lives above it
SCRATCH_BAND_HZ = (2500.0, 9000.0)  # where the rough part of a scratch sits
SCRATCH_HOLD_S = 0.12  # this much high, jumping energy in a row is one scratch
JUMP_RATIO = 1.8  # a frame this much above the previous one is a jump; steady noise never jumps
QUIET_FLOOR_SHARE = 4.0  # a frame this far above the learned quiet floor is sound worth scoring
MIN_BLOCK_RMS = 0.002  # quieter than this is silence whatever the floor says
REARM_SHARE = 1.6  # the level must fall back to this far above the floor before another scratch counts
FLOOR_MEMORY_FRAMES = 240  # the quiet floor is the median of this many recent frames, about four seconds


@dataclass(frozen=True)
class ScratchReport:
    """One scratch, as the detector heard it."""

    at_s: float
    strength: float  # the loudest frame's level over the quiet floor while it ran
    frames: int  # how many frames in a row carried it


def _one_pole_highpass(samples: np.ndarray, cutoff_hz: float, rate: int) -> np.ndarray:
    """First order high-pass by subtracting a slow moving average: cheap, and plenty at these frequencies."""
    span = max(2, int(round(rate / (math.tau * cutoff_hz))))
    kernel = np.ones(span, dtype=np.float64) / span
    low = np.convolve(samples, kernel, mode="full")[: len(samples)]  # causal: only past samples feed the average
    return samples - low


def _band_magnitudes(frame: np.ndarray, rate: int) -> np.ndarray:
    magnitude = np.abs(np.fft.rfft(frame * np.hanning(len(frame))))
    lo = max(1, int(round(SCRATCH_BAND_HZ[0] * len(frame) / rate)))
    hi = min(len(magnitude), int(round(SCRATCH_BAND_HZ[1] * len(frame) / rate)) + 1)
    return magnitude[lo:hi]


class ScratchDetector:
    """Feed it mono blocks with a monotonic time; it answers with a ``ScratchReport`` once per scratch."""

    def __init__(self, *, sample_rate: int = RATE, clock: Callable[[], float] | None = None) -> None:
        self.sample_rate = int(sample_rate)
        self._clock = clock
        self._ladder: PettingLadder | None = None
        self._floor: list[float] = []
        self._quiet_level = 0.0
        self._previous: np.ndarray | None = None
        self._run: list[tuple[float, float, bool]] = []
        self._last_report = float("-inf")
        self._quiet_until = 0.0
        self._rearmed = True
        self.scratches = 0

    def reset(self) -> None:
        """Forget the learned floor and any run in progress, for example after the body was carried elsewhere."""
        ladder = self._ladder
        self.__init__(sample_rate=self.sample_rate, clock=self._clock)
        self._ladder = ladder

    def use_ladder(self, ladder: PettingLadder) -> None:
        """Send the scratches that pass the gate to this pat ladder, so a scratch counts as a stroke beside the antenna push."""
        self._ladder = ladder

    def quiet(self, seconds: float, now: float) -> None:
        """Nothing is reported until ``seconds`` have gone by from ``now``: the body just moved itself."""
        self._quiet_until = max(self._quiet_until, now + seconds)
        self._run.clear()

    def feed(self, block: Sequence[float] | np.ndarray, *, now: float | None = None) -> ScratchReport | None:
        """One block in, one scratch out or None. ``now`` defaults to the injected clock when there is one."""
        at = float(now) if now is not None else (self._clock() if self._clock is not None else 0.0)
        samples = np.asarray(block, dtype=np.float64).ravel()
        if samples.size == 0:
            return None
        high = _one_pole_highpass(samples, CUTOFF_HZ, self.sample_rate)
        report: ScratchReport | None = None
        for start in range(0, len(high) - FRAME_SAMPLES + 1, FRAME_SAMPLES):
            got = self._frame(high[start : start + FRAME_SAMPLES], at)
            if got is not None:
                report = got
        return report

    def heard(
        self, block: Sequence[float] | np.ndarray, *, held: bool, motors_on: bool, now: float | None = None
    ) -> tuple[ScratchReport | None, str | None]:
        """One block through the detector and the stillness gate, then through the pat ladder.

        Answers ``(report, verdict)``: the report the microphone heard (None when it heard nothing) and what the ladder says
        about it (None when the gate kept it). ``held`` is the carry state and ``motors_on`` says the body is on its own feet.
        """
        at = float(now) if now is not None else (self._clock() if self._clock is not None else time.monotonic())
        report = self.feed(block, now=at)
        kept = behind_stillness(report, held=held, motors_on=motors_on, now=at, quiet_until=self._quiet_until)
        return report, (self._ladder.stroke() if kept is not None and self._ladder is not None else None)

    def _frame(self, frame: np.ndarray, at: float) -> ScratchReport | None:
        band = _band_magnitudes(frame, self.sample_rate)
        level = float(np.sqrt(np.mean(band * band))) if band.size else 0.0
        rms = float(math.sqrt(float(np.mean(frame * frame))))
        self._floor.append(level)
        if len(self._floor) > FLOOR_MEMORY_FRAMES:
            del self._floor[: len(self._floor) - FLOOR_MEMORY_FRAMES]
        self._quiet_level = float(np.median(self._floor)) if self._floor else 0.0
        floor = max(self._quiet_level, MIN_BLOCK_RMS)
        loud = level >= QUIET_FLOOR_SHARE * floor and rms >= MIN_BLOCK_RMS
        jumped = self._previous is not None and level >= JUMP_RATIO * float(np.max(self._previous))
        self._previous = band if band.size else None
        if level <= REARM_SHARE * floor:
            self._rearmed = True  # back down near the floor: the next scratch may count

        if at < self._quiet_until:
            self._run.clear()
            return None
        if not loud or not self._rearmed:
            self._run.clear()
            return None
        if self._run and abs(at - self._run[-1][0]) > 3 * FRAME_SAMPLES / self.sample_rate:
            self._run.clear()  # a gap this long is a new sound, not the same stroke
        self._run.append((at, level, jumped))
        held_s = len(self._run) * FRAME_SAMPLES / self.sample_rate
        if held_s + 1e-9 < SCRATCH_HOLD_S:
            return None
        rough = sum(1 for _, _, up in self._run if up)
        strength = max(value for _, value, _ in self._run) / floor
        if rough == 0:
            self._run.clear()  # loud but perfectly steady is a fan or a hiss, not a nail
            return None
        report = ScratchReport(at_s=self._run[0][0], strength=strength, frames=len(self._run))
        self._last_report = at
        self.scratches += 1
        self._rearmed = False
        self._run.clear()
        return report

    def status(self) -> dict[str, object]:
        return {"quiet_floor": self._quiet_level, "last_scratch_at": None if self._last_report == float("-inf") else self._last_report}


def behind_stillness(report: ScratchReport | None, *, held: bool, motors_on: bool, now: float, quiet_until: float) -> ScratchReport | None:
    """The report a stillness gate lets through: only when the body is free, upright on its own motors and past its own move.

    ``held`` is the carry state (a hand on the shell), ``motors_on`` says the body is not lying still after a fall, and
    ``quiet_until`` is the end of the stretch started by ``ScratchDetector.quiet``. Anything else gives None.
    """
    if report is None or held or not motors_on or now < quiet_until:
        return None
    return report
