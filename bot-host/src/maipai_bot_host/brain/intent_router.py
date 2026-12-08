# Placement: host brain half (built-in mini model only; never the custom LLM, Home or the cloud)
"""Works out what a spoken sentence needs: web search, clock, date, math, unit conversion, countdown, plain chat or a robot command.

The sentence is turned into a vector by all-MiniLM-L6-v2 (a 25 MB model served by the same llama-server runtime as the chat model,
on its own port, started the first time a turn needs it) and compared with a few example sentences per intent
(`intent_examples.json`). The words "search", "look up" and "google" always force a search, and the exact regexes in
`local_tools` stay as precise fast paths. Slots (the numbers, units and dates) are read by the regex code AFTER routing,
never from the vector. Any timeout or error returns None and the caller keeps the regexes it had before: a turn is never blocked.
Design and measured numbers: docs/design/intent-router.md.
"""

from __future__ import annotations

import atexit
import hashlib
import json
import logging
import math
import os
import re
import socket
import subprocess
import threading
import time
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from pathlib import Path

LOG = logging.getLogger(__name__)

INTENTS = ("search", "clock", "date", "math", "convert", "countdown", "command", "chat")
EXAMPLES_PATH = Path(__file__).with_name("intent_examples.json")

# ---- The tuned values, all in one place ---------------------------------------------------------------------------------
# MiniLM scores for short spoken sentences sit low (0.55 left most searches as chat; see the doc), so the fitted threshold is 0.30.
# Fitted on the "tune" half of host/tests/fixtures/intent_utterances.json and reported on the "heldout" half in
# docs/design/intent-router.md (section Thresholds). Re-run `uv run python scripts/measure_intent_router.py` after any
# change to the examples or the labeled set, then copy the numbers it prints.
THRESHOLD = 0.30  # the top intent's score (mean of its two best similarities) must reach this, else the sentence is chat
MARGIN = 0.04  # and it must lead the best other intent by this much, else the sentence is chat
SHORT_WORDS = 2  # a sentence of this many words or fewer ...
SHORT_EXTRA = 0.10  # ... must clear the threshold by this much more (one or two words match everything loosely)
TOP_K = 2  # an intent's score is the mean of its K best similarities
EMBED_TIMEOUT_S = 0.3  # one embedding call per sentence; on timeout the regexes answer instead
# ---------------------------------------------------------------------------------------------------------------------------

EMBED_DIM = 384
MODEL_FILE = "all-minilm-l6-v2-q8_0.gguf"  # inside <stack folder>/embed/
CACHE_FILE = "intent-vectors.json"
_NORMALIZATION = 1  # bump when normalize() changes: it invalidates the cached example vectors

# A sentence that asks for a search outright. "I told it to search" has no question in it, so no pattern could guess it.
# A bare "look up" is the head command (look up, look down), so "look up" counts only with something to look up after it.
_KEYWORD_SEARCH = re.compile(
    r"\b(?:search(?:es)?|google|look\s+(?:it|that|this)\s+up|look\s+up\s+(?!(?:at|a\s+(?:bit|little)|and|to|please|now|there|here|again)\b)\w)",
    re.I,
)
# Weather has no tool here and is never searched (the same rule web_search.should_search has always had).
_WEATHER = re.compile(r"\bweather\b", re.I)


class EmbedError(RuntimeError):
    """The embedding server did not answer in time or answered badly. The caller falls back to the regexes."""


@dataclass(frozen=True)
class Route:
    intent: str
    score: float  # 1.0 for a keyword or regex route
    margin: float
    via: str  # keyword | regex | weather | router | threshold


def normalize(text: str) -> str:
    text = text.lower().replace("\u2019", "'")
    text = re.sub(r"[^a-z0-9' ]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def dot(a: Sequence[float], b: Sequence[float]) -> float:
    """Cosine of two vectors the server already L2-normalized."""
    return sum(x * y for x, y in zip(a, b))


def load_examples(path: Path = EXAMPLES_PATH) -> dict[str, list[str]]:
    raw = json.loads(path.read_text(encoding="utf-8"))["intents"]
    unknown = set(raw) - set(INTENTS)
    if unknown or "chat" not in raw:
        raise ValueError(f"intent_examples.json names {sorted(unknown)} that are not intents, or lacks chat. Fix the file.")
    return {name: [normalize(s) for s in sentences if normalize(s)] for name, sentences in raw.items()}


def examples_hash(examples: dict[str, list[str]]) -> str:
    return hashlib.sha256(json.dumps(examples, sort_keys=True).encode()).hexdigest()


def keyword_intent(text: str) -> str | None:
    """The rule that wins first: the words search, look up and google force a search."""
    return "search" if _KEYWORD_SEARCH.search(text) else None


class IntentRouter:
    """Pure decision rule over an embedder. `embed` takes a list of sentences and returns one unit vector each."""

    def __init__(
        self,
        embed: Callable[[list[str]], list[list[float]]],
        examples: dict[str, list[str]] | None = None,
        *,
        vectors: dict[str, list[list[float]]] | None = None,
        threshold: float = THRESHOLD,
        margin: float = MARGIN,
        short_extra: float = SHORT_EXTRA,
    ) -> None:
        self._embed = embed
        self.examples = examples if examples is not None else load_examples()
        self.threshold, self.margin, self.short_extra = threshold, margin, short_extra
        self.vectors = vectors if vectors is not None else self._embed_examples()

    def _embed_examples(self) -> dict[str, list[list[float]]]:
        names = list(self.examples)
        flat = [s for name in names for s in self.examples[name]]
        vectors = self._embed(flat)  # ALL examples in one batched call
        if len(vectors) != len(flat):
            raise EmbedError("The embedding model returned the wrong number of vectors.")
        out, at = {}, 0
        for name in names:
            count = len(self.examples[name])
            out[name] = vectors[at : at + count]
            at += count
        return out

    def scores(self, vector: Sequence[float]) -> dict[str, float]:
        result = {}
        for name, rows in self.vectors.items():
            best = sorted((dot(vector, row) for row in rows), reverse=True)[:TOP_K]
            result[name] = sum(best) / len(best) if best else -1.0
        return result

    def decide(self, text: str, vector: Sequence[float]) -> Route:
        return self.decide_scores(text, self.scores(vector))

    def decide_scores(self, text: str, scores: dict[str, float]) -> Route:
        ranked = sorted(scores.items(), key=lambda item: -item[1])
        top, top_score = ranked[0]
        other = ranked[1][1] if len(ranked) > 1 else -1.0
        margin = top_score - other
        words = len(text.split())
        need = self.threshold + (self.short_extra if words <= SHORT_WORDS else 0.0)
        if top == "chat":
            return Route("chat", top_score, margin, "router")
        if top_score >= need and margin >= self.margin:
            return Route(top, top_score, margin, "router")
        return Route("chat", top_score, margin, "threshold")

    def classify(self, text: str) -> Route:
        """Embed one sentence and decide. Raises EmbedError when the embedder fails."""
        clean = normalize(text)
        if not clean:
            return Route("chat", 0.0, 0.0, "threshold")
        vectors = self._embed([clean])
        if len(vectors) != 1:
            raise EmbedError("The embedding model returned the wrong number of vectors.")
        return self.decide(clean, vectors[0])


def route_text(router: IntentRouter, text: str, fast_path: Callable[[str], str | None] | None = None) -> Route:
    """The whole decision: keyword rules first, then the exact regex fast paths, then the embedding. Raises EmbedError."""
    forced = keyword_intent(text)
    if forced:
        return Route(forced, 1.0, 1.0, "keyword")
    if _WEATHER.search(text):
        return Route("chat", 1.0, 1.0, "weather")
    if fast_path is not None:
        fast = fast_path(text)
        if fast:
            return Route(fast, 1.0, 1.0, "regex")
    return router.classify(text)


# ---- the embedding server ---------------------------------------------------------------------------------------------
def stack_folder() -> Path:
    """Where the minimal local stack lives (the same folder app.py hands to the Brain page)."""
    base = Path(os.environ.get("MAIPAI_BOT_DATA_DIR") or Path.home() / ".local/share/maipai-bot")
    return base / "local-stack"


def find_server(folder: Path) -> Path | None:
    return next(iter(sorted((folder / "runtime").rglob("llama-server"))), None)


def _free_port() -> int:
    from maipai_bot_host.brain_setup import catalog

    for _ in range(20):
        with socket.socket() as probe:
            probe.bind(("127.0.0.1", 0))
            port = probe.getsockname()[1]
        if port != catalog.LLAMA_PORT:
            return port
    raise RuntimeError("No spare local port was found for the small embedding model. Close other programs and try again.")


def _file_sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


class EmbedServer:
    """One `llama-server --embeddings` child on 127.0.0.1 (never the chat model's port). It stops with the host."""

    def __init__(
        self, server: Path, model: Path, *, popen: Callable[..., object] = subprocess.Popen, session=None, cpu_only: bool = False
    ) -> None:
        self.server, self.model = Path(server), Path(model)
        self.cpu_only = cpu_only
        self._popen = popen
        self._session = session
        self._proc = None
        self.port = 0

    def start(self, *, flash_attn_off: bool = False) -> None:
        if not self.server.is_file() or not self.model.is_file():
            raise RuntimeError("The small embedding model or the model server is missing. Install it from the AI page, then try again.")
        self.port = _free_port()
        command = [
            str(self.server),
            "-m",
            str(self.model),
            "--embeddings",
            "--pooling",
            "mean",
            "-c",
            "512",
            "-ub",
            "512",
            "-b",
            "512",
            "--host",
            "127.0.0.1",
            "--port",
            str(self.port),
            "--no-webui",
        ]
        if self.cpu_only:
            command.extend(["-ngl", "0"])
        if flash_attn_off:
            command.extend(["--flash-attn", "off"])
        self._proc = self._popen(command, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    def _http(self):
        if self._session is None:
            import requests

            self._session = requests.Session()
        return self._session

    def wait_until_up(self, timeout: float = 30.0) -> bool:
        end = time.monotonic() + timeout
        while time.monotonic() < end:
            if self._proc is not None and getattr(self._proc, "poll", lambda: None)() is not None:
                return False
            try:
                if self._http().get(f"http://127.0.0.1:{self.port}/health", timeout=1).status_code == 200:
                    return True
            except Exception:
                pass
            time.sleep(0.1)
        return False

    def embed(self, texts: list[str], timeout: float = EMBED_TIMEOUT_S) -> list[list[float]]:
        try:
            response = self._http().post(
                f"http://127.0.0.1:{self.port}/v1/embeddings", json={"input": texts, "model": "embed"}, timeout=timeout
            )
            response.raise_for_status()
            rows = sorted(response.json()["data"], key=lambda row: row["index"])
            vectors = [[float(x) for x in row["embedding"]] for row in rows]
        except Exception as error:
            raise EmbedError(f"The embedding model did not answer ({type(error).__name__}).") from error
        if len(vectors) != len(texts) or any(len(v) != EMBED_DIM or any(math.isnan(x) for x in v) for v in vectors):
            raise EmbedError("The embedding model returned a bad vector.")
        return vectors

    def running(self) -> bool:
        return self._proc is not None and getattr(self._proc, "poll", lambda: None)() is None

    @property
    def pid(self) -> int | None:
        return getattr(self._proc, "pid", None)

    def stop(self) -> None:
        proc, self._proc = self._proc, None
        if proc is not None and getattr(proc, "poll", lambda: None)() is None:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except Exception:
                proc.kill()


def self_check(embed: Callable[[list[str]], list[list[float]]]) -> None:
    """Start-up sanity check: identical sentences near 1.0, unrelated sentences below 0.5, no NaN. Raises EmbedError."""
    a, b, c = embed(["what time is it", "what time is it", "my grandmother planted tomatoes in the garden"])
    if dot(a, b) < 0.99 or dot(a, c) > 0.5:
        raise EmbedError("The embedding model failed its start-up check (similar sentences did not match, or unrelated ones did).")


class IntentService:
    """Lazy owner of the embedding server and the example vectors. route() never blocks a turn and never raises:
    it returns None until the model is ready, and again after any failure, so the caller keeps its regexes."""

    RETRY_AFTER_S = 120.0
    FAILURES_BEFORE_RESTART = 3

    def __init__(
        self,
        folder: Path | None = None,
        *,
        popen: Callable[..., object] = subprocess.Popen,
        fast_path: Callable[[str], str | None] | None = None,
    ) -> None:
        self._folder = folder
        self._popen = popen
        self._fast_path = fast_path
        self._lock = threading.Lock()
        self._state = "off"  # off | starting | ready | failed
        self._failed_at = float("-inf")
        self._failures = 0
        self._server: EmbedServer | None = None
        self._router: IntentRouter | None = None
        self._last: tuple[str, float, Route] | None = None
        self.detail = ""
        atexit.register(self.shutdown)

    @property
    def folder(self) -> Path:
        return self._folder if self._folder is not None else stack_folder()

    def model_path(self) -> Path:
        return self.folder / "embed" / MODEL_FILE

    def installed(self) -> bool:
        return self.model_path().is_file() and find_server(self.folder) is not None

    def status(self) -> dict:
        return {"state": self._state, "installed": self.installed(), "detail": self.detail}

    def prepare(self) -> None:
        """Start the embedding server in the background if it is not running (called when the model is warmed). Never blocks."""
        with self._lock:
            self._maybe_start(time.monotonic())

    def _maybe_start(self, now: float) -> bool:
        """Caller holds the lock. True when a start was begun (or tried and refused) and the caller should use the regexes."""
        if self._state == "off" or (self._state == "failed" and now - self._failed_at >= self.RETRY_AFTER_S):
            if not self.installed():
                self._state, self._failed_at, self.detail = "failed", now, "not installed"
                return True
            self._state = "starting"
            threading.Thread(target=self._start, name="intent-router-start", daemon=True).start()
            return True
        return False

    def route(self, text: str) -> Route | None:
        with self._lock:
            now = time.monotonic()
            if self._last is not None and self._last[0] == text and now - self._last[1] < 10:
                return self._last[2]  # the clock tool and the search gate ask about the same sentence: one embedding call
            if self._maybe_start(now):
                return None
            if self._state != "ready" or self._router is None:
                return None
            router = self._router
        try:
            result = route_text(router, text, self._fast_path)
        except EmbedError as error:
            self._note_failure(str(error))
            return None
        except Exception as error:  # never block a turn
            self._note_failure(f"{type(error).__name__}")
            return None
        with self._lock:
            self._failures = 0
            self._last = (text, time.monotonic(), result)
        return result

    def _note_failure(self, detail: str) -> None:
        with self._lock:
            self._failures += 1
            self.detail = detail
            LOG.info("intent router fell back to the regexes: %s", detail)
            if self._failures >= self.FAILURES_BEFORE_RESTART:
                server, self._server, self._router = self._server, None, None
                self._state, self._failed_at, self._failures = "failed", time.monotonic(), 0
                threading.Thread(target=lambda: server.stop() if server else None, daemon=True).start()

    def _start(self) -> None:
        server = None
        try:
            model = self.model_path()
            # CPU only: measured 2.1 ms per sentence on the CPU against 2.5 to 4.4 ms on Metal for this 25 MB model, and the chat model keeps the GPU to itself
            server = EmbedServer(find_server(self.folder), model, popen=self._popen, cpu_only=True)
            for flash_off in (False, True):  # a NaN answer is the known BERT flash-attention pitfall: try once more without it
                server.start(flash_attn_off=flash_off)
                if not server.wait_until_up():
                    raise EmbedError("The embedding model server did not start in time.")
                try:
                    self_check(lambda texts: server.embed(texts, 5.0))
                    break
                except EmbedError:
                    if flash_off:
                        raise
                    server.stop()
            examples = load_examples()
            key = hashlib.sha256(f"{_file_sha256(model)}|{examples_hash(examples)}|{_NORMALIZATION}".encode()).hexdigest()
            cache = self.folder / CACHE_FILE
            vectors = _read_cache(cache, key)
            router = IntentRouter(lambda texts: server.embed(texts, 10.0 if len(texts) > 8 else EMBED_TIMEOUT_S), examples, vectors=vectors)
            if vectors is None:
                _write_cache(cache, key, router.vectors)
            router._embed = lambda texts: server.embed(texts, EMBED_TIMEOUT_S)
            with self._lock:
                self._server, self._router, self._state, self.detail = server, router, "ready", ""
        except Exception as error:
            if server is not None:
                server.stop()
            with self._lock:
                self._state, self._failed_at, self.detail = "failed", time.monotonic(), str(error) or type(error).__name__
            LOG.info("intent router could not start: %s", self.detail)

    def shutdown(self) -> None:
        """Switch off: stop the embedding server so it costs no memory."""
        with self._lock:
            server, self._server, self._router = self._server, None, None
            self._state, self._last = "off", None
        if server is not None:
            server.stop()


def _read_cache(path: Path, key: str) -> dict[str, list[list[float]]] | None:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        if data.get("key") == key:
            return data["vectors"]
    except (OSError, ValueError, KeyError, AttributeError):
        pass
    return None


def _write_cache(path: Path, key: str, vectors: dict[str, list[list[float]]]) -> None:
    try:
        rounded = {name: [[round(x, 6) for x in row] for row in rows] for name, rows in vectors.items()}
        temp = path.with_suffix(".tmp")
        temp.write_text(json.dumps({"key": key, "vectors": rounded}), encoding="utf-8")
        os.replace(temp, path)
    except OSError:
        LOG.info("intent router could not save its example vectors; they are rebuilt at the next start")


def _fast_path(text: str) -> str | None:
    from maipai_bot_host.brain import local_tools

    return local_tools.fast_path_intent(text)


SERVICE = IntentService(fast_path=_fast_path)


def router_active(config) -> bool:
    """True for the built-in model with the Smarter understanding switch on (default on)."""
    from maipai_bot_host.brain.local_tools import built_in_model_active

    return bool(built_in_model_active(config) and config.packages.smarter_understanding.enabled)


def _regex_says_search(text: str) -> bool:
    from maipai_packages.web_search.search import should_search

    return len(text.split()) >= 3 and should_search(text)  # one or two words are never a search question ("look up" is a head command)


def prepare(config) -> None:
    """Called when the chat model is warmed: start the small model in the background when the switch is on. Never raises."""
    try:
        if router_active(config):
            SERVICE.prepare()
    except Exception:
        LOG.debug("intent router prepare failed", exc_info=True)


def route_for(config, text: str) -> Route | None:
    """The route for this sentence, or None when the switch is off, the model is not ready or anything failed (use the regexes).

    Search backstop (measured in docs/design/intent-router.md): when the router says plain chat but the old search patterns say the
    sentence asks for something recent, it is searched anyway. A command is never searched, and nothing is searched while the Web
    search switch is off (the package is then not even imported)."""
    try:
        if not router_active(config):
            if SERVICE._state != "off":
                SERVICE.shutdown()
            return None
        route = SERVICE.route(text)
        if (
            route is not None
            and route.intent == "chat"
            and route.via != "weather"
            and config.packages.web_search.enabled
            and _regex_says_search(text)
        ):
            return Route("search", route.score, route.margin, "backstop")
        return route
    except Exception:
        return None
