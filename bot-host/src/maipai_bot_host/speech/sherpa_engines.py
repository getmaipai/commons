"""VOICE-01: the real engines behind ``engines.py``, over sherpa-onnx.

UNVERIFIED. ``sherpa_onnx`` does not load on the dev Mac (its
``libonnxruntime.dylib`` is not found) and the unit is not here, so none of
these classes has run against a model. They follow sherpa-onnx's documented
Python API and are exercised only for what they can prove without it: lazy
imports and a clear error when a model file is missing. M-06 (Moonshine and
Silero on the CM4), M-08 (CAM++) and M-09 (Piper time to first audio) are the
rows that turn this on. Model files are fetched by the pinned-asset path
(``speech.models``), never vendored; the spec does not pin Moonshine, Silero,
Piper or CAM++ yet, so these take paths and that pin work is blocked on a
commons spec change.
"""

from __future__ import annotations

import re
import threading
from collections import OrderedDict
from collections.abc import Iterator
from pathlib import Path

import numpy as np
import numpy.typing as npt

from maipai_bot_host.speech.engines import SpokenSegment

_SENTENCE_END = re.compile(r"(?<=[.!?])\s+")


class EngineUnavailable(RuntimeError):
    """A speech model is missing or the runtime cannot load; the message says what to do."""


def _need(path: Path | str, what: str) -> str:
    if not Path(path).is_file():
        raise EngineUnavailable(f"{what} is missing at {path}; fetch the robot's speech models")
    return str(path)


def _sherpa():
    try:
        import sherpa_onnx
    except ImportError as exc:  # also raised when the native library will not load
        raise EngineUnavailable(f"sherpa-onnx could not load ({exc}); run `uv sync --extra kws` on the robot") from exc
    return sherpa_onnx


class SileroVad:
    """``VadEngine`` over the Silero model, one 32 ms block at a time."""

    def __init__(self, model: Path | str, *, threshold: float = 0.5) -> None:
        sherpa = _sherpa()
        config = sherpa.VadModelConfig()
        config.silero_vad.model = _need(model, "the Silero VAD model")
        config.silero_vad.threshold = threshold
        config.sample_rate = 16000
        self._detector = sherpa.VoiceActivityDetector(config, buffer_size_in_seconds=5)

    def is_speech(self, block: npt.NDArray[np.float32]) -> bool:
        self._detector.accept_waveform(block)
        return bool(self._detector.is_speech_detected())

    def reset(self) -> None:
        self._detector.reset()


class MoonshineStt:
    """``SttEngine`` over an installed Moonshine base or legacy tiny directory."""

    def __init__(self, model_dir: Path | str, *, num_threads: int = 2) -> None:
        sherpa = _sherpa()
        root = resolve_moonshine_dir(Path(model_dir))
        self.model_dir = root
        self._recognizer = sherpa.OfflineRecognizer.from_moonshine(
            preprocessor=_need(root / "preprocess.onnx", "the Moonshine preprocessor"),
            encoder=_need(root / "encode.int8.onnx", "the Moonshine encoder"),
            uncached_decoder=_need(root / "uncached_decode.int8.onnx", "the Moonshine decoder"),
            cached_decoder=_need(root / "cached_decode.int8.onnx", "the Moonshine cached decoder"),
            tokens=_need(root / "tokens.txt", "the Moonshine tokens"),
            num_threads=num_threads,
        )

    def transcribe(self, samples: npt.NDArray[np.float32], sample_rate: int) -> str:
        stream = self._recognizer.create_stream()
        stream.accept_waveform(sample_rate, samples)
        self._recognizer.decode_stream(stream)
        return str(stream.result.text).strip()


def resolve_moonshine_dir(path: Path) -> Path:
    """Resolve an installed model, preferring base while retaining tiny installs.

    Configured paths usually name the model directory itself. A path that
    names the shared ``stt`` folder (or a missing base directory beneath it)
    is resolved against the folders actually unpacked there.
    """
    from maipai_bot_host.brain_setup import catalog

    if path.name in (catalog.STT_BASE_FOLDER, catalog.STT_TINY_FOLDER):
        root = path.parent
    elif (path / "preprocess.onnx").is_file():
        return path
    else:
        root = path
    for folder in (catalog.STT_BASE_FOLDER, catalog.STT_TINY_FOLDER):
        candidate = root / folder
        if (candidate / "preprocess.onnx").is_file():
            return candidate
    return path


class PiperTts:
    """``TtsEngine`` over Piper voice packages, one sentence per segment.

    With a ``voices_dir`` holding several packages (``speech.piper_voices``) the voices are the package names and ``select_voice`` switches without a
    restart; at most ``MAX_LOADED`` models stay in memory, the least recently used one is dropped. Otherwise a multi-speaker model offers one voice per
    speaker id ("0", "1", ...). An unknown or unloadable voice falls back to the default (the model given first)."""

    MAX_LOADED = 2

    def __init__(
        self,
        voice_id: str,
        model: Path | str,
        tokens: Path | str,
        data_dir: Path | str,
        voices_dir: Path | str | None = None,
        *,
        num_threads: int = 2,
    ) -> None:
        self.voice_id = voice_id
        self._num_threads = num_threads
        self._data_dir = str(data_dir)
        self._lock = threading.Lock()
        self._models: OrderedDict[str, object] = OrderedDict()
        self._default = Path(model).stem
        self._voices_dir = voices_dir
        self._scan_stamp: int | None = None
        self._scan_lock = threading.Lock()
        self._packages: dict[str, tuple[Path, Path]] = {self._default: (Path(model), Path(tokens))}
        self._rescan()
        self._active = self._default
        self._sid = 0
        self._tts = self._load(self._default)
        self._speakers = int(getattr(self._tts, "num_speakers", 1) or 1)

    def _rescan(self) -> None:
        """Pick up voices downloaded after start: the folder is read again only when its modified time changed."""
        if not self._voices_dir:
            return
        try:
            stamp = Path(self._voices_dir).stat().st_mtime_ns
        except OSError:
            return
        with self._scan_lock:
            if stamp == self._scan_stamp:
                return
            self._scan_stamp = stamp
            from maipai_bot_host.speech import piper_voices

            for v in piper_voices.scan(self._voices_dir):
                self._packages.setdefault(v.id, (v.model, v.tokens))

    @property
    def voice_ids(self) -> tuple[str, ...]:
        """What ``select_voice`` accepts: the package names when several are installed, else one id per speaker of a multi-speaker model."""
        self._rescan()
        if len(self._packages) > 1:
            return tuple(self._packages)
        return tuple(str(n) for n in range(self._speakers)) if self._speakers > 1 else ()

    def _load(self, stem: str):
        """The loaded model for this package, kept in a small least-recently-used cache."""
        if stem in self._models:
            self._models.move_to_end(stem)
            return self._models[stem]
        model, tokens = self._packages[stem]
        sherpa = _sherpa()
        vits = sherpa.OfflineTtsVitsModelConfig(
            model=_need(model, "the Piper voice model"), tokens=_need(tokens, "the Piper voice tokens"), data_dir=self._data_dir
        )
        tts = sherpa.OfflineTts(sherpa.OfflineTtsConfig(model=sherpa.OfflineTtsModelConfig(vits=vits, num_threads=self._num_threads)))
        self._models[stem] = tts
        while len(self._models) > self.MAX_LOADED:
            self._models.popitem(last=False)
        return tts

    def select_default(self) -> None:
        """Back to the first voice (the character or the page named none, or one that is not installed)."""
        self.select_voice(self._default if self._default in self._packages else "0")

    def select_voice(self, voice_id: str) -> None:
        """Speak with this package, or this speaker id of a multi-speaker model, from now on; an id that is not offered keeps the default voice."""
        with self._lock:
            if voice_id in self._packages:
                try:
                    self._tts, self._active, self._sid = self._load(voice_id), voice_id, 0
                except Exception:
                    self._tts, self._active, self._sid = self._load(self._default), self._default, 0
            elif voice_id.isdigit():
                self._sid = int(voice_id)
            else:
                self._tts, self._active, self._sid = self._load(self._default), self._default, 0

    def synthesize_voice(self, text: str, voice_id: str) -> Iterator[SpokenSegment]:
        """Speak ``text`` with one package without touching the voice replies use (a test sample may run while a reply is being made).
        A voice that is not installed or does not load speaks with the default voice."""
        self._rescan()
        stem = voice_id if voice_id in self._packages else self._default
        for sentence in (s.strip() for s in _SENTENCE_END.split(text)):
            if not sentence:
                continue
            with self._lock:
                try:
                    tts = self._load(stem)
                except Exception:
                    tts = self._load(self._default)
                audio = tts.generate(sentence, sid=0, speed=1.0)
            yield SpokenSegment(text=sentence, samples=np.asarray(audio.samples, dtype=np.float32), sample_rate=int(audio.sample_rate))

    def synthesize(self, text: str) -> Iterator[SpokenSegment]:
        for sentence in (s.strip() for s in _SENTENCE_END.split(text)):
            if not sentence:
                continue
            with self._lock:
                audio = self._tts.generate(sentence, sid=self._sid, speed=1.0)
            yield SpokenSegment(
                text=sentence,
                samples=np.asarray(audio.samples, dtype=np.float32),
                sample_rate=int(audio.sample_rate),
            )


class CamPlusPlusEmbedder:
    """``SpeakerEmbedder`` over the CAM++ model (SPEAK-01's voice print input)."""

    def __init__(self, model: Path | str, model_sha256: str, *, num_threads: int = 1) -> None:
        sherpa = _sherpa()
        self.model_id = Path(model).name
        self.model_sha256 = model_sha256
        config = sherpa.SpeakerEmbeddingExtractorConfig(model=_need(model, "the CAM++ speaker model"), num_threads=num_threads)
        self._extractor = sherpa.SpeakerEmbeddingExtractor(config)

    def embed(self, samples: npt.NDArray[np.float32], sample_rate: int) -> npt.NDArray[np.float32]:
        stream = self._extractor.create_stream()
        stream.accept_waveform(sample_rate=sample_rate, waveform=samples)
        stream.input_finished()
        return np.asarray(self._extractor.compute(stream), dtype=np.float32)
