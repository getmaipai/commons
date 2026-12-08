"""LINK-STATE-01 rung 1: the sherpa-onnx keyword spotter behind ``CommandRecognizer``.

While the hub is away, a wake is followed by a short listen for one of six
fixed phrases (the bot's command phrases, first phrase of each).
The spotter is a streaming transducer that matches only the token sequences
in ``kws_keywords.txt``; it has no vocabulary beyond them, so speech off the
list returns ``None`` rather than a guess at a transcript.

Two pieces, so the funnel is testable with no model:

* :class:`SherpaKeywordEngine` is the seam to sherpa-onnx (``begin``,
  ``accept`` a 16 kHz float block, ``finish``).
* :class:`KeywordSpotterRecognizer` pulls blocks from ``AudioCapture`` for a
  bounded window of audio and returns the first phrase heard.

It listens in audio time (a block count) with a wall-clock cap, so a stream
that runs dry cannot hold the funnel. Keyword spotting is substring-like:
"stopping by the shop" contains "stop". The window after the wake and the
router's closed list are what keep that to a rung 1 command, never a turn.

The model is an optional download (``uv sync --extra kws``): CPU and
false-accepts on the Compute Module beside the wake model are UNVERIFIED
(``docs/dev/measurements.md``, ``docs/dev/offline-ladder-unit-checks.md``),
and the app does not wire this recognizer until that row is measured.
"""

from __future__ import annotations

import logging
import math
import tarfile
import threading
import time
from collections.abc import Callable, Iterable
from pathlib import Path
from typing import Protocol

import numpy as np
import numpy.typing as npt

from maipai_bot_host.model_assets import ensure_asset, pinned_asset
from maipai_bot_host.speech.capture import BLOCK_DURATION_S

logger = logging.getLogger("maipai_bot_host.speech.kws")

SAMPLE_RATE = 16000
# The spotter's default operating point (sherpa-onnx's own defaults). A sweep
# on synthesized speech (docs/dev/measurements.md) found no better setting.
KEYWORDS_THRESHOLD = 0.25
KEYWORDS_SCORE = 1.0
# The stop-word operating point (docs/design/stop-words.md has the sweep behind it) and the
# debug-only probe that shows near misses.
STOP_KEYWORDS_THRESHOLD = 0.15
STOP_KEYWORDS_SCORE = 1.0
STOP_PROBE_THRESHOLD = 0.05
STOP_PHASES = 2
STOP_MAX_ACTIVE_PATHS = 4
# How long after the wake a command may start and finish. UNMEASURED.
DEFAULT_WINDOW_S = 4.0
_POLL_SLEEP_S = 0.01
_TAIL_PAD_S = 0.3  # zeros that let the last token of a phrase decode
_CHUNK_SAMPLES = 5120  # one encoder chunk of the pinned model, 320 ms at 16 kHz

_phrase_source: Callable[[], Iterable[str]] | None = None
_keyword_phrases: tuple[str, ...] | None = None


def configure_command_phrases(source: Callable[[], Iterable[str]] | None) -> None:
    """The bot names its fixed command phrases (the first phrase of each command); read on first use, so it may import late."""
    global _phrase_source, _keyword_phrases
    _phrase_source = source
    _keyword_phrases = None


def keyword_phrases() -> tuple[str, ...]:
    global _keyword_phrases
    if _keyword_phrases is None:
        if _phrase_source is None:
            raise RuntimeError(
                "No command phrases are set. The bot's package must call maipai_bot_host.speech.kws.configure_command_phrases when it is imported."
            )
        _keyword_phrases = tuple(_phrase_source())
    return _keyword_phrases


def __getattr__(name: str):
    if name == "KEYWORD_PHRASES":
        return keyword_phrases()
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")


STOP_WORD_PHRASES: tuple[str, ...] = (
    "stop",
    "stop it",
    "be quiet",
    "quiet",
    "shut up",
    "enough",
    "cancel",
    "never mind",
    "hush",
)

KEYWORDS_FILE = Path(__file__).with_name("kws_keywords.txt")
# MUTE-LOCAL-01: while muted the spotter listens for this phrase alone.
UNMUTE_PHRASE = "listen again"
UNMUTE_KEYWORDS_FILE = Path(__file__).with_name("kws_unmute_keywords.txt")

# OFFER-01: the offer window listens for these and nothing else (OWNER-ANSWERS 3: spoken
# words only, no brand name). The hub's consent vocabulary reads the accepted words
# ("go ahead", "yes please", "okay go ahead" are all consent) and treats "not now" as a
# 30 minute snooze and "no thanks" as a decline.
ACCEPT_PHRASES: tuple[str, ...] = ("go ahead", "yes please", "okay go ahead")
DECLINE_PHRASES: tuple[str, ...] = ("not now", "no thanks")
OFFER_PHRASES: tuple[str, ...] = ACCEPT_PHRASES + DECLINE_PHRASES
OFFER_KEYWORDS_FILE = Path(__file__).with_name("kws_offer_keywords.txt")

_MODEL_DIR = "sherpa-onnx-kws-zipformer-gigaspeech-3.3M-2024-01-01"
_SUFFIX = "epoch-12-avg-2-chunk-16-left-64.int8.onnx"
MODEL_FILES = {
    "tokens": "tokens.txt",
    "encoder": f"encoder-{_SUFFIX}",
    "decoder": f"decoder-{_SUFFIX}",
    "joiner": f"joiner-{_SUFFIX}",
}
# The shared spec pin is Apache-2.0; the hub is the only asset source.
KWS_MODEL = pinned_asset("sherpa-kws-zipformer-gigaspeech-3_3m")


class KeywordSpotterUnavailable(RuntimeError):
    """The optional ``kws`` extra (sherpa-onnx) is not installed."""


def keywords_text() -> str:
    return KEYWORDS_FILE.read_text(encoding="utf-8")


def render_keywords(bpe_model: Path) -> str:
    """Rebuild ``kws_keywords.txt`` from the closed list and the model's BPE model.

    Dev only (needs ``sentencepiece``, not an extra): the file is committed so
    the robot never tokenizes. Run it again, and diff, whenever the list or
    the pinned model changes::

        python -c "from pathlib import Path; from maipai_bot_host.speech.kws import *; \\
        KEYWORDS_FILE.write_text(render_keywords(Path('<model dir>/bpe.model')), encoding='utf-8')"
    """
    import sentencepiece

    processor = sentencepiece.SentencePieceProcessor(model_file=str(bpe_model))
    lines = []
    for phrase in keyword_phrases():
        tokens = processor.encode(phrase.upper(), out_type=str)
        lines.append(f"{' '.join(tokens)} @{phrase.replace(' ', '_')}")
    return "\n".join(lines) + "\n"


def tag_to_phrase(tag: str) -> str | None:
    """The command phrase a spotter tag names, or ``None`` off the list."""
    phrase = tag.strip().lstrip("@").replace("_", " ")
    return phrase if phrase in keyword_phrases() else None


def offer_tag_to_phrase(tag: str) -> str | None:
    """The offer-window phrase a spotter tag names, or ``None`` off that list."""
    phrase = tag.strip().lstrip("@").replace("_", " ")
    return phrase if phrase in OFFER_PHRASES else None


def render_offer_keywords(bpe_model: Path) -> str:
    """Rebuild ``kws_offer_keywords.txt`` from :data:`OFFER_PHRASES`; same dev-only
    recipe as :func:`render_keywords`. The committed file was written by hand from
    the token pieces of ``kws_keywords.txt`` and is UNVERIFIED until this has been
    run against the pinned model's ``bpe.model`` and the diff read."""
    import sentencepiece

    processor = sentencepiece.SentencePieceProcessor(model_file=str(bpe_model))
    lines = []
    for phrase in OFFER_PHRASES:
        tokens = processor.encode(phrase.upper(), out_type=str)
        lines.append(f"{' '.join(tokens)} @{phrase.replace(' ', '_')}")
    return "\n".join(lines) + "\n"


def ensure_kws_model(cache_dir: Path) -> Path:
    """Fetch, verify and unpack the model files and BPE vocabulary; return their directory."""
    dest = cache_dir / "kws"
    if all((dest / name).exists() for name in MODEL_FILES.values()) and (dest / "bpe.model").exists():
        return dest
    archive = ensure_asset(KWS_MODEL, cache_dir)
    dest.mkdir(parents=True, exist_ok=True)
    wanted = {f"{_MODEL_DIR}/{name}": name for name in (*MODEL_FILES.values(), "bpe.model")}
    with tarfile.open(archive, "r:bz2") as tar:
        for member in tar.getmembers():
            name = wanted.get(member.name)
            if name is None or not member.isfile():
                continue
            source = tar.extractfile(member)
            assert source is not None
            part = dest / f"{name}.part"
            part.write_bytes(source.read())
            part.rename(dest / name)
    if not (dest / "bpe.model").is_file():
        raise KeywordSpotterUnavailable("The synced keyword model has no bpe.model. Refresh the pinned model from MaiPai Home, then retry.")
    return dest


_STOP_KEYWORDS_LOCK = threading.Lock()


def ensure_stop_keywords(model_dir: Path) -> Path:
    """Render the one stop phrase list with the pinned model's own BPE tokens."""
    path = model_dir / "kws_stop_keywords.txt"
    with _STOP_KEYWORDS_LOCK:
        content = render_stop_keywords(model_dir / "bpe.model")
        if not path.exists() or path.read_text(encoding="utf-8") != content:
            path.write_text(content, encoding="utf-8")
    return path


class KeywordEngine(Protocol):
    def begin(self) -> None: ...

    def accept(self, block: npt.NDArray[np.float32]) -> str | None: ...

    def finish(self) -> str | None: ...


class SherpaKeywordEngine:
    """sherpa-onnx's ``KeywordSpotter`` over the pinned model, one stream per listen.

    ``phases`` above 1 runs that many streams on the one loaded model, each started
    ``phase_samples`` later than the last. The streaming encoder decodes in 320 ms chunks and a short
    word that ends near a chunk edge is often missed; staggered streams put the edge somewhere else for
    at least one of them (``docs/design/stop-words.md`` has the numbers). The model is loaded once.
    """

    def __init__(
        self,
        model_dir: Path,
        *,
        threshold: float = KEYWORDS_THRESHOLD,
        score: float = KEYWORDS_SCORE,
        num_threads: int = 1,
        keywords_file: Path = KEYWORDS_FILE,
        max_active_paths: int = 4,
        phases: int = 1,
        phase_samples: int | None = None,
    ) -> None:
        try:
            import sherpa_onnx
        except ImportError as exc:
            raise KeywordSpotterUnavailable("sherpa-onnx is not installed; `uv sync --extra kws` adds it") from exc
        paths = {key: str(model_dir / name) for key, name in MODEL_FILES.items()}
        self._spotter = sherpa_onnx.KeywordSpotter(
            tokens=paths["tokens"],
            encoder=paths["encoder"],
            decoder=paths["decoder"],
            joiner=paths["joiner"],
            keywords_file=str(keywords_file),
            keywords_threshold=threshold,
            keywords_score=score,
            max_active_paths=max_active_paths,
            num_threads=num_threads,
            provider="cpu",
        )
        self._phases = max(1, int(phases))
        # Spread the streams evenly over one 320 ms encoder chunk unless told otherwise.
        self._phase_samples = int(phase_samples) if phase_samples is not None else _CHUNK_SAMPLES // self._phases
        self._streams: list = []
        self._skip: list[int] = []

    def begin(self) -> None:
        self._streams = [self._spotter.create_stream() for _ in range(self._phases)]
        self._skip = [k * self._phase_samples for k in range(self._phases)]

    def accept(self, block: npt.NDArray[np.float32]) -> str | None:
        assert self._streams
        found: str | None = None
        for k, stream in enumerate(self._streams):
            piece = block
            if self._skip[k]:
                dropped = min(self._skip[k], len(block))
                self._skip[k] -= dropped
                piece = block[dropped:]
            if len(piece):
                stream.accept_waveform(SAMPLE_RATE, piece)
            tag = self._decode(stream)
            found = found or tag
        return found

    def finish(self) -> str | None:
        assert self._streams
        found: str | None = None
        for stream in self._streams:
            stream.accept_waveform(SAMPLE_RATE, np.zeros(int(_TAIL_PAD_S * SAMPLE_RATE), "f4"))
            stream.input_finished()
            found = found or self._decode(stream)
        return found

    def _decode(self, stream) -> str | None:
        while self._spotter.is_ready(stream):
            self._spotter.decode_stream(stream)
            tag = self._spotter.get_result(stream)
            if tag:
                return tag
        return None


class KeywordSpotterRecognizer:
    """``CommandRecognizer``: the phrase heard in the window after a wake, or ``None``."""

    def __init__(
        self,
        engine: KeywordEngine,
        *,
        window_s: float = DEFAULT_WINDOW_S,
        clock: Callable[[], float] = time.monotonic,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        self._engine = engine
        self._window_s = window_s
        self._clock = clock
        self._sleep = sleep

    @property
    def window_s(self) -> float:
        return self._window_s

    def listen(self, capture, stop_event: threading.Event) -> str | None:
        engine = self._engine
        engine.begin()
        budget = math.ceil(self._window_s / BLOCK_DURATION_S)
        # The wall cap is looser than the audio window: it only ends a stream that stopped.
        deadline = self._clock() + self._window_s * 2
        fed = 0
        while fed < budget and not stop_event.is_set() and self._clock() < deadline:
            blocks = capture.poll_blocks()
            if not blocks:
                self._sleep(_POLL_SLEEP_S)
                continue
            for block in blocks:
                fed += 1
                phrase = tag_to_phrase(engine.accept(block) or "")
                if phrase is not None:
                    return phrase
                if fed >= budget:
                    break
        if stop_event.is_set():
            return None
        return tag_to_phrase(engine.finish() or "")


class KeywordStopDetector:
    """BARGE-02: the keyword spotter's ``stop`` over the robot's own playback.

    The same ``StopDetector`` seam ``TranscriptStopDetector`` fills, but the
    word is caught mid-span instead of at its end. ``reset`` opens a fresh
    stream when playback starts. Only ``stop`` counts here; the wake word stays
    with the wake scorer."""

    def __init__(self, engine: KeywordEngine) -> None:
        self._engine = engine
        self._engine.begin()

    def reset(self) -> None:
        self._engine.begin()

    def accept(self, block: npt.NDArray[np.float32]) -> bool:
        tag = self._engine.accept(block)
        return bool(tag) and tag_to_phrase(tag) == "stop"


def render_stop_keywords(bpe_model: Path) -> str:
    """Build the stop-only model vocabulary from the pinned model's BPE tokens."""
    import sentencepiece

    processor = sentencepiece.SentencePieceProcessor(model_file=str(bpe_model))
    lines = []
    for phrase in STOP_WORD_PHRASES:
        tokens = processor.encode(phrase.upper(), out_type=str)
        lines.append(f"{' '.join(tokens)} @{phrase.replace(' ', '_')}")
    return "\n".join(lines) + "\n"


def stop_model_ready(cache_dir: Path) -> bool:
    """True when the pinned model is already unpacked in ``cache_dir`` (no fetch, no import of sherpa-onnx)."""
    dest = cache_dir / "kws"
    return all((dest / name).is_file() for name in MODEL_FILES.values()) and (dest / "bpe.model").is_file()


class StopWordsDetector:
    """Matches one stop phrase anywhere in audio fed during playback.

    This is intentionally substring-like: for example, ``stop by the shop`` is accepted.
    There is no end-of-sentence or standalone-word check in a streaming keyword spotter.

    One instance serves every reply: :meth:`reset` opens a fresh stream and nothing is reloaded.
    The spotter reports only the phrase it accepted, never a partial transcript, so "near
    misses" come from an optional ``probe`` engine at a much lower threshold (debug use only,
    ``MAIPAI_STOP_DEBUG_DIR``); without it :meth:`take_hypotheses` stays empty.
    """

    def __init__(self, engine: KeywordEngine, probe: KeywordEngine | None = None) -> None:
        self._engine = engine
        self._probe = probe
        self._blocks = 0
        self._hypotheses: list[str] = []
        self._engine.begin()
        if self._probe is not None:
            self._probe.begin()

    @property
    def probing(self) -> bool:
        return self._probe is not None

    def reset(self) -> None:
        self._blocks = 0
        self._engine.begin()
        if self._probe is not None:
            self._probe.begin()

    def warm(self, seconds: float = 1.0) -> None:
        """Run silence through the spotter so the first real packet does not pay for first-use allocation."""
        block = np.zeros(int(SAMPLE_RATE * BLOCK_DURATION_S), dtype=np.float32)
        for _ in range(max(1, math.ceil(seconds / BLOCK_DURATION_S))):
            self.accept(block)
        self.reset()
        self._hypotheses = []

    def take_hypotheses(self) -> list[str]:
        """Near-miss phrases the probe saw since the last call (``phrase@seconds``), then clear them."""
        seen, self._hypotheses = self._hypotheses, []
        return seen

    def accept(self, block: npt.NDArray[np.float32]) -> str | None:
        self._blocks += 1
        tag = self._engine.accept(block)
        phrase = tag.strip().lstrip("@").replace("_", " ") if tag else ""
        if self._probe is not None:
            probed = self._probe.accept(block)
            probed_phrase = probed.strip().lstrip("@").replace("_", " ") if probed else ""
            if probed_phrase in STOP_WORD_PHRASES and probed_phrase != phrase:
                self._hypotheses.append(f"{probed_phrase}@{self._blocks * BLOCK_DURATION_S:.2f}s")
        return phrase if phrase in STOP_WORD_PHRASES else None


def build_stop_detector(
    cache_dir: Path,
    *,
    probe: bool = False,
    threshold: float = STOP_KEYWORDS_THRESHOLD,
    score: float = STOP_KEYWORDS_SCORE,
    probe_threshold: float = STOP_PROBE_THRESHOLD,
    model_dir: Path | None = None,
    phases: int = STOP_PHASES,
    max_active_paths: int = STOP_MAX_ACTIVE_PATHS,
    keywords_file: Path | None = None,
) -> StopWordsDetector:
    """The one stop-word spotter: pinned model, stop phrase list, tuned operating point.

    ``model_dir`` skips :func:`ensure_kws_model` (the replay tool points at an unpacked model).
    """
    model = model_dir if model_dir is not None else ensure_kws_model(cache_dir)
    keywords = keywords_file if keywords_file is not None else ensure_stop_keywords(model)
    engine = SherpaKeywordEngine(
        model,
        threshold=threshold,
        score=score,
        keywords_file=keywords,
        max_active_paths=max_active_paths,
        phases=phases,
    )
    probe_engine = (
        SherpaKeywordEngine(
            model,
            threshold=probe_threshold,
            score=score,
            keywords_file=keywords,
            max_active_paths=max_active_paths,
        )
        if probe
        else None
    )
    return StopWordsDetector(engine, probe_engine)


# Audio fed to one stream before it is started afresh, so a muted robot left on for
# days never grows a stream without bound.
_UNMUTE_RESET_BLOCKS = math.ceil(10.0 / BLOCK_DURATION_S)


class UnmuteListener:
    """MUTE-LOCAL-01: while muted, the one phrase that unmutes.

    Wraps a :class:`KeywordEngine` built on ``UNMUTE_KEYWORDS_FILE`` (that
    phrase only). The audio goes nowhere else: no STT stream, no wake scorer,
    nothing stored. :meth:`feed` returns True once per spotted phrase.
    """

    def __init__(self, engine: KeywordEngine) -> None:
        self._engine = engine
        self._fed = 0
        self._engine.begin()

    def reset(self) -> None:
        self._fed = 0
        self._engine.begin()

    def feed(self, block: npt.NDArray[np.float32]) -> bool:
        self._fed += 1
        heard = tag_to_phrase(self._engine.accept(block) or "") == UNMUTE_PHRASE
        if heard or self._fed >= _UNMUTE_RESET_BLOCKS:
            self.reset()
        return heard
