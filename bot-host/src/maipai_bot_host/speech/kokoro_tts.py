# Placement: host speech (the optional Kokoro and Kitten voices beside PiperTts; body half, no firmware)
"""Kokoro and Kitten text to speech over sherpa-onnx: the natural-sounding optional voices.

Both are sherpa-onnx ``OfflineTts`` models with one speaker id per voice. ``KokoroTts`` and ``KittenTts`` have the same shape as ``PiperTts``:
``synthesize(text)`` yields one ``SpokenSegment`` per sentence, ``voice_ids`` lists the voices, ``select_voice`` / ``select_default`` switch the voice
without reloading, and the pitch and speed offsets are applied after synthesis by ``speech.pitch`` like for every other voice. The model is loaded
once when the engine is built and stays warm; a sentence never reloads it.

This module imports no ``sherpa_onnx`` at load time (``sherpa_engines._sherpa`` imports it when an engine is built), so a host that does not select
one of these voices pays nothing for them. The package layouts, voice lists and measurements are in docs/design/voices.md.
"""

from __future__ import annotations

import threading
from collections.abc import Iterator
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np

from maipai_bot_host.speech.engines import SpokenSegment
from maipai_bot_host.speech.sherpa_engines import _SENTENCE_END, EngineUnavailable, _sherpa

ENGINES = ("piper", "kokoro", "kitten")
NOT_INSTALLED = "The {name} voice is not installed. Open Settings, Personalize, Voice and press Download."
DEFAULT_THREADS = 4


@dataclass(frozen=True)
class PackVoice:
    """One speaker of a package: ``id`` is what robot.toml and the character store keep, ``sid`` the speaker number the model takes."""

    id: str
    sid: int
    name: str
    description: str


# Speaker numbers are those of kokoro-int8-multi-lang-v1_0 (read from the model's own metadata, docs/design/voices.md). The prefix of an id says
# the accent and the sex: af American female, am American male, bf British female, bm British male.
KOKORO_VOICES: tuple[PackVoice, ...] = (
    PackVoice("af_heart", 3, "Heart", "American English, female"),
    PackVoice("af_bella", 2, "Bella", "American English, female"),
    PackVoice("af_sarah", 9, "Sarah", "American English, female"),
    PackVoice("am_michael", 16, "Michael", "American English, male"),
    PackVoice("am_adam", 11, "Adam", "American English, male"),
    PackVoice("bf_emma", 21, "Emma", "British English, female"),
    PackVoice("bf_isabella", 22, "Isabella", "British English, female"),
    PackVoice("bm_george", 26, "George", "British English, male"),
)
# kitten-nano-en-v0_8-int8: eight speakers, the model's own ids (expr-voice-N-m / -f), numbered 0 to 7 in that order.
KITTEN_VOICES: tuple[PackVoice, ...] = tuple(
    PackVoice(f"expr-voice-{n}-{s}", i * 2 + (1 if s == "f" else 0), f"Kitten {n}", f"American English, {'male' if s == 'm' else 'female'}")
    for i, n in enumerate((2, 3, 4, 5))
    for s in ("m", "f")
)
VOICES = {"kokoro": KOKORO_VOICES, "kitten": KITTEN_VOICES}
LABELS = {"kokoro": "Kokoro", "kitten": "Kitten"}


def voice_entries(engine: str) -> tuple[dict[str, str], ...]:
    """The {id, name, description} list the Voice row shows for this engine; no sherpa-onnx is imported. Empty for Piper (its voices are scanned from disk)."""
    return tuple({"id": v.id, "name": v.name, "description": v.description} for v in VOICES.get(engine, ()))


def _need_file(path: Path, engine: str) -> str:
    if not path.is_file():
        raise EngineUnavailable(NOT_INSTALLED.format(name=LABELS[engine]))
    return str(path)


def _need_dir(path: Path, engine: str) -> str:
    if not path.is_dir():
        raise EngineUnavailable(NOT_INSTALLED.format(name=LABELS[engine]))
    return str(path)


class _PackTts:
    """Shared body of the two: a package folder, one shared model, a speaker id per voice. Subclasses fill in ``ENGINE`` and ``_model_config``."""

    ENGINE = ""

    def __init__(self, voice_id: str, pack_dir: Path | str, *, num_threads: int = DEFAULT_THREADS) -> None:
        self.voice_id = voice_id
        self._pack = Path(pack_dir)
        self._lock = threading.Lock()
        self._voices = {v.id: v for v in VOICES[self.ENGINE]}
        self.voice_ids: tuple[str, ...] = tuple(self._voices)
        self._default = self.voice_ids[0]
        self._active = self._default
        config = self._model_config()  # files are checked before the runtime is imported, so a missing package says so first
        sherpa = _sherpa()
        self._tts = sherpa.OfflineTts(
            sherpa.OfflineTtsConfig(model=sherpa.OfflineTtsModelConfig(**self._build_models(sherpa, config), num_threads=num_threads))
        )

    def _model_config(self) -> dict[str, str]:
        raise NotImplementedError

    def _build_models(self, sherpa: Any, config: dict[str, str]) -> dict[str, Any]:
        raise NotImplementedError

    def select_default(self) -> None:
        """Back to the first voice (the character or the page named none, or one that this package does not have)."""
        self._active = self._default

    def select_voice(self, voice_id: str) -> None:
        """Speak with this voice from now on; an id the package does not offer keeps the default voice."""
        self._active = voice_id if voice_id in self._voices else self._default

    def synthesize(self, text: str) -> Iterator[SpokenSegment]:
        for sentence in (s.strip() for s in _SENTENCE_END.split(text)):
            if not sentence:
                continue
            with self._lock:
                audio = self._tts.generate(sentence, sid=self._voices[self._active].sid, speed=1.0)
            yield SpokenSegment(text=sentence, samples=np.asarray(audio.samples, dtype=np.float32), sample_rate=int(audio.sample_rate))


class KokoroTts(_PackTts):
    """Kokoro-82M (Apache-2.0) from the k2-fsa ``kokoro-int8-multi-lang-v1_0`` package. English only here: the Chinese lexicon and dictionary stay unused."""

    ENGINE = "kokoro"

    def _model_config(self) -> dict[str, str]:
        p = self._pack
        return {
            "model": _need_file(p / "model.int8.onnx", self.ENGINE),
            "voices": _need_file(p / "voices.bin", self.ENGINE),
            "tokens": _need_file(p / "tokens.txt", self.ENGINE),
            "lexicon": _need_file(p / "lexicon-us-en.txt", self.ENGINE),
            "data_dir": _need_dir(p / "espeak-ng-data", self.ENGINE),
        }

    def _build_models(self, sherpa: Any, config: dict[str, str]) -> dict[str, Any]:
        return {"kokoro": sherpa.OfflineTtsKokoroModelConfig(**config)}


class KittenTts(_PackTts):
    """Kitten TTS nano 0.8 (Apache-2.0) from the k2-fsa ``kitten-nano-en-v0_8-int8`` package: the small fallback."""

    ENGINE = "kitten"

    def _model_config(self) -> dict[str, str]:
        p = self._pack
        return {
            "model": _need_file(p / "model.int8.onnx", self.ENGINE),
            "voices": _need_file(p / "voices.bin", self.ENGINE),
            "tokens": _need_file(p / "tokens.txt", self.ENGINE),
            "data_dir": _need_dir(p / "espeak-ng-data", self.ENGINE),
        }

    def _build_models(self, sherpa: Any, config: dict[str, str]) -> dict[str, Any]:
        return {"kitten": sherpa.OfflineTtsKittenModelConfig(**config)}


def build(engine: str, pack_dir: Path | str, *, num_threads: int = DEFAULT_THREADS) -> _PackTts:
    """The engine named ``engine`` ("kokoro" or "kitten") over its installed package folder; raises ``EngineUnavailable`` with the install hint if files are missing."""
    if engine == "kokoro":
        return KokoroTts("local", pack_dir, num_threads=num_threads)
    if engine == "kitten":
        return KittenTts("local", pack_dir, num_threads=num_threads)
    raise EngineUnavailable(
        f"The voice engine {engine!r} is not one of kokoro or kitten. Set tts_engine under [llm] in robot.toml to piper, kokoro or kitten."
    )
