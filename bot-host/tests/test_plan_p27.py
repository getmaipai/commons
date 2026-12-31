"""A fingernail on the shell is heard from the microphone and reaches the pat ladder only once the body is still."""

from __future__ import annotations

import io
import wave

import numpy as np

RATE = 16000


def scratch_clip(seconds: float = 1.2, *, seed: int = 7) -> bytes:
    """A wav of a nail drawn across a hard shell: rough high energy in short bursts over a quiet room tone."""
    rng = np.random.default_rng(seed)
    n = int(seconds * RATE)
    t = np.arange(n) / RATE
    tone = 0.01 * np.sin(2 * np.pi * 120.0 * t)  # room tone, well below the cutoff
    out = tone.copy()
    for start in (0.20, 0.55, 0.90):  # three strokes, each a burst of rough high sound
        first, last = int(start * RATE), int((start + 0.18) * RATE)
        burst = rng.standard_normal(last - first)
        burst = np.diff(burst, prepend=0.0)  # one difference: energy pushed up into the kilohertz range
        envelope = np.hanning(last - first) ** 0.35
        out[first:last] += 0.5 * envelope * burst
    out = np.clip(out, -1.0, 1.0).astype(np.float32)
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes((out * 32767).astype(np.int16).tobytes())
    return buffer.getvalue()


def _samples(path) -> np.ndarray:
    with wave.open(str(path), "rb") as w:
        assert (w.getframerate(), w.getnchannels(), w.getsampwidth()) == (RATE, 1, 2)
        frames = w.readframes(w.getnframes())
    return np.frombuffer(frames, dtype=np.int16).astype(np.float32) / 32767.0


class Mic:
    """The audio seam the capture path pulls from: hands back queued chunks, then nothing."""

    def __init__(self, samples: np.ndarray, chunk: int = 4096):
        self.chunks = [samples[i : i + chunk] for i in range(0, len(samples), chunk)]
        self.started = False

    def start_recording(self) -> None:
        self.started = True

    def stop_recording(self) -> None:
        self.started = False

    def get_audio_sample(self) -> np.ndarray | None:
        return self.chunks.pop(0) if self.chunks else None

    def get_input_audio_samplerate(self) -> int:
        return RATE


def test_plan_p27_a_scratch_in_a_replayed_wav_is_heard_once_per_stroke(tmp_path):
    from maipai_bot_host.presence.mic_scratch import ScratchDetector
    from maipai_bot_host.speech.capture import AudioCapture

    path = tmp_path / "scratch.wav"
    path.write_bytes(scratch_clip())
    capture = AudioCapture(Mic(_samples(path)))
    capture.start()
    detector = ScratchDetector()
    reports, now = [], 100.0
    pending = capture.poll_blocks()
    while pending:  # drain whatever the stream holds, block by block
        for block in pending:
            got = detector.feed(block, now=now)
            if got is not None:
                reports.append(got)
            now += len(block) / RATE
        pending = capture.poll_blocks()
    assert len(reports) >= 3, reports  # one report per stroke of the clip
    assert all(r.strength > 4.0 for r in reports)
    assert all(later.at_s - earlier.at_s > 0.2 for earlier, later in zip(reports, reports[1:], strict=False))
    assert detector.status()["quiet_floor"] > 0.0


def test_plan_p27_a_body_in_a_hand_reports_no_scratch_until_it_is_put_down():
    from maipai_bot_host.presence.mic_scratch import ScratchDetector, behind_stillness

    detector = ScratchDetector()
    heard = []
    rng = np.random.default_rng(3)
    for index in range(60):  # a quiet room first, then strokes while a hand holds the body
        at = 200.0 + index * 0.032
        level = 0.02 if index < 20 else 0.25
        block = (level * np.sin(index) + level * 0.6 * rng.standard_normal(512)).astype(np.float32)
        got = detector.feed(block, now=at)
        if got is not None:
            heard.append(got)
    assert heard, "the strokes never reached the detector"
    held = [behind_stillness(report, held=True, motors_on=False, now=200.0 + i * 0.032, quiet_until=0.0) for i, report in enumerate(heard)]
    assert all(got is None for got in held)
    free = behind_stillness(heard[0], held=False, motors_on=True, now=201.0, quiet_until=0.0)
    assert free is not None and free.at_s == heard[0].at_s
