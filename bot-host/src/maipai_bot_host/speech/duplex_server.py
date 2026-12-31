"""A local two-way voice server for a bot whose brain is its own AI: the same wire as Home's ``/api/voice/duplex``.

A bot with no Home (platform principle 2) points its ``DuplexClient`` at this server on the loopback address and gets one
voice path, the same one it uses with Home. The body supplies three seams and nothing else:

* ``transcribe(audio) -> text`` (one utterance, ``UtteranceTranscriber`` finds the utterance with an energy gate), or a
  streaming ``Transcriber`` with ``push(block) -> events`` for an engine that already finds utterances itself;
* ``reply(text, history, context) -> async text chunks`` (the bot's own model);
* ``speak(text) -> audio frames`` (bytes, an iterable or async iterable of PCM s16le 16 kHz mono, or an awaitable of one).

The server follows Home's turn rules for the subset an own-AI brain needs: a reply is paced at most 200 ms ahead of the
speaker; a person talking over it pauses it, and talking on cuts it with a 200 ms fade; a stop word cuts it and starts no turn;
a filler ("mm hm") or a very short sound never starts a turn while a reply is active; four or more real words always do; a
remark cut mid-sentence merges into the next one; the reply's own words heard back are ignored; ``handled`` drops the reply and says the bot's line instead; take-turns
mode listens to nothing while a reply is active; a spoken "go to sleep" says goodbye and sends the ``sleep`` command once the
goodbye has played. What the bot heard of its own reply is read from the ``played`` reports, so a cut reply keeps only the
sentences the speaker finished in the history.

Left out, because only Home can do them: people evidence and speaker recognition (``direction`` and ``evidence`` reach the
``reply`` context and nothing more), memory, companions and their voices, safety and child gates, overheard-clip turns (the
clip's frames are read as live sound), turn tracing, offers and notices, ambient sound commands, and the speaker-aware overlap
gate. The wire is ``duplex_wire``; the client is ``duplex.DuplexClient``.

Optional feature: nothing imports this module unless the bot's brain is its own AI, and ``websockets`` loads when the server
starts. Limits: one 64 KiB frame, two conversations at a time, a connection with no audio for 30 s is closed, a client that stops
reading is dropped after 5 s, a reply is at most two minutes of audio, the history is the last 24 lines. Two things to know: a plain (sync) seam that is cancelled mid-call keeps its worker thread until it returns,
and two clients that use one device name replace each other in turn. Logs name a failing seam and the error type only
(the text is logged at DEBUG), because a seam's error text may hold what a person said. Guards: a random
secret per start, no browser ``Origin`` and no foreign ``Host`` (see ``DuplexServer``).
"""

from __future__ import annotations

import asyncio
import hmac
import inspect
import json
import logging
import math
import secrets
import time
from array import array
from collections.abc import AsyncIterable, Callable, Iterable
from dataclasses import dataclass
from difflib import SequenceMatcher
from typing import Any, NamedTuple, Protocol

from ..presence.partial_nods import PartialNods
from . import duplex_wire as wire

log = logging.getLogger("maipai.duplex_server")

BLOCK_BYTES = wire.BYTES_PER_MS * wire.BLOCK_MS
AHEAD_MS = 200
FRAME_MAX_BYTES = 64 * 1024
SEND_TIMEOUT_S = 5.0
REPLY_MAX_MS = 120_000
HISTORY_MAX = 24
CUT_ACTIVE_S = 2.0  # a reply counts as active this long after it was cut
FLUSH_HOLD_S = 2.0  # a stop word or filler this soon after a flush never starts a turn
SHORT_SPEECH_S = 0.8
MERGE_GAP_S = 3.0
MERGE_AUDIO_MS = 500
TALK_OVER_S = 1.5  # talking this long over a reply cuts it
RESUME_S = 2.0  # a paused reply picks up again when the person has been quiet this long with no words
UNHEARD_ENGAGED_S = 30.0
ECHO_MIN_WORDS = 3  # shorter remarks (a stop word, a yes) are never taken for the reply's own sound
ECHO_MATCH = 0.8  # this share of the heard words, in runs of two or more, found in the reply being played
SLEEP_GOODBYE = "Goodbye. Going to sleep now."
STOP_WORDS = frozenset({"stop", "okay stop", "be quiet", "quiet", "shush", "hold on", "wait", "enough", "that's enough"})
FILLER_WORDS = frozenset({"mm", "mm hm", "mhm", "uh huh", "yeah", "yes", "okay", "ok", "right", "sure", "oh", "wow", "cool", "i see"})
_SLEEP_CORES = frozenset({"go to sleep", "go back to sleep", "good night", "goodnight"})
_SLEEP_LEADS = ("hey", "ok", "okay", "please")
_SLEEP_TAILS = ("for me", "now", "please", "then")


class TranscriptEvent(NamedTuple):
    """``kind`` is speechStart, speechEnd, partial, final or unheard; ``text`` is set for partial and final."""

    kind: str
    text: str = ""


class Transcriber(Protocol):
    async def push(self, block: bytes) -> list[TranscriptEvent]:
        """One 20 ms block of microphone audio in, the events it caused out."""


class RobotCommand(NamedTuple):
    """A spoken command the body handled: messages to send the bot, and the one short line to say."""

    messages: list[dict[str, Any]]
    say: str


@dataclass
class Seams:
    transcriber: Callable[[], Transcriber]  # a factory: every connection gets its own (utterance state is per conversation)
    reply: Callable[[str, list[dict[str, str]], dict[str, Any]], Any]
    speak: Callable[[str], Any]
    take_turns: Callable[[], bool] = lambda: False
    robot_command: Callable[[str], RobotCommand | None] | None = None
    unheard_line: Callable[[], str | None] | None = None
    sleep_names: Callable[[], list[str]] | None = None
    sleep_after_goodbye: bool = False
    clock: Callable[[], float] = time.monotonic


async def _settle(value: Any) -> Any:
    return await value if inspect.isawaitable(value) else value


def _safe(fn: Callable[..., Any] | None, default: Any, *args: Any) -> Any:
    """Call a small body seam; a seam that raises is logged and the session goes on with ``default``."""
    if fn is None:
        return default
    try:
        return fn(*args)
    except Exception as exc:
        log.warning("a voice seam failed (%s): %s", getattr(fn, "__name__", "seam"), type(exc).__name__)
        log.debug("a voice seam failed: %s", exc)
        return default


async def _call(fn: Callable[..., Any], *args: Any) -> Any:
    """Call a seam that may be slow: plain functions run in a worker thread, so they never stall the other sessions."""
    if inspect.iscoroutinefunction(fn) or inspect.isasyncgenfunction(fn):
        return fn(*args)
    return await asyncio.get_running_loop().run_in_executor(None, fn, *args)


_DONE = object()


async def _each(source: Any) -> AsyncIterable[Any]:
    """Items of an async iterable, an iterable (each step in a worker thread), or a single value."""
    if hasattr(source, "__aiter__"):
        async for item in source:
            yield item
    elif isinstance(source, (str, bytes, bytearray)) or not isinstance(source, Iterable):
        yield source
    else:
        iterator = iter(source)
        loop = asyncio.get_running_loop()
        while (item := await loop.run_in_executor(None, next, iterator, _DONE)) is not _DONE:
            yield item


def level_db(block: bytes) -> float:
    """Loudness of one s16le block in dB below full scale (-90 for silence)."""
    samples = array("h")
    samples.frombytes(block[: len(block) // 2 * 2])
    if not samples:
        return -90.0
    rms = math.sqrt(sum(s * s for s in samples) / len(samples))
    return 20 * math.log10(rms / 32768) if rms > 0 else -90.0


class UtteranceTranscriber:
    """Turns ``transcribe(audio) -> text`` into a ``Transcriber``: an energy gate finds where a person starts and stops.

    Speech starts after two loud blocks (the 200 ms before it are kept), ends after ``hangover_ms`` of quiet, and is cut at
    ``max_ms`` so one long noise cannot grow memory. A sync ``transcribe`` runs in a worker thread.
    """

    def __init__(
        self,
        transcribe: Callable[[bytes], Any],
        *,
        threshold_db: float = -45.0,
        hangover_ms: int = 700,
        min_ms: int = 160,
        max_ms: int = 15_000,
    ) -> None:
        self.transcribe = transcribe
        self.threshold_db = threshold_db
        self.hangover = max(1, hangover_ms // wire.BLOCK_MS)
        self.min_blocks = max(1, min_ms // wire.BLOCK_MS)
        self.max_blocks = max(1, max_ms // wire.BLOCK_MS)
        self.preroll: list[bytes] = []
        self.utterance: list[bytes] = []
        self.loud_run = 0
        self.quiet_run = 0
        self.inside = False

    async def push(self, block: bytes) -> list[TranscriptEvent]:
        loud = level_db(block) > self.threshold_db
        if not self.inside:
            self.preroll.append(block)
            del self.preroll[:-10]
            self.loud_run = self.loud_run + 1 if loud else 0
            if self.loud_run < 2:
                return []
            self.inside = True
            self.utterance = list(self.preroll)
            self.preroll = []
            self.quiet_run = 0
            return [TranscriptEvent("speechStart")]
        self.utterance.append(block)
        self.quiet_run = 0 if loud else self.quiet_run + 1
        if self.quiet_run < self.hangover and len(self.utterance) < self.max_blocks:
            return []
        audio = b"".join(self.utterance)
        voiced = len(self.utterance) - self.quiet_run
        self.inside, self.utterance, self.loud_run, self.quiet_run = False, [], 0, 0
        events = [TranscriptEvent("speechEnd")]
        text = ""
        if voiced >= self.min_blocks:
            try:
                if inspect.iscoroutinefunction(self.transcribe):
                    text = await self.transcribe(audio)
                else:
                    text = await asyncio.get_running_loop().run_in_executor(None, self.transcribe, audio)
                    text = await _settle(text)
            except Exception as exc:  # the engine failed: say nothing, hear the next line
                log.warning("transcribe failed: %s", type(exc).__name__)
                log.debug("transcribe failed: %s", exc)
        text = " ".join(str(text or "").split())
        events.append(TranscriptEvent("final", text) if text else TranscriptEvent("unheard"))
        return events


def normalize(text: str) -> str:
    return " ".join("".join(" " if c in ".,!?" else c for c in text.lower()).split())


def is_sleep_request(text: str, names: list[str] | None = None) -> bool:
    words = normalize(text)
    for name in [n.lower() for n in (names or [])]:
        words = " ".join(w for w in words.split() if w != name)
    for lead in _SLEEP_LEADS:
        if words.startswith(lead + " "):
            words = words[len(lead) + 1 :]
    for tail in _SLEEP_TAILS:
        if words.endswith(" " + tail):
            words = words[: -len(tail) - 1]
    return words in _SLEEP_CORES


def is_echo(heard: str, reply: str) -> bool:
    """True when what was heard is mostly the reply's own words in its own order: the speaker leaking into the microphone."""
    words = normalize(heard).split()
    if len(words) < ECHO_MIN_WORDS:
        return False
    blocks = SequenceMatcher(None, words, normalize(reply).split(), autojunk=False).get_matching_blocks()
    return sum(b.size for b in blocks if b.size >= 2) >= ECHO_MATCH * len(words)


async def _frames(source: Any) -> AsyncIterable[bytes]:
    async for frame in _each(await _settle(source)):
        yield bytes(frame)


class _Session:
    def __init__(self, ws: Any, seams: Seams, device: str = "") -> None:
        self.ws = ws
        self.seams = seams
        self.transcriber = seams.transcriber()
        self.last_audio_at = seams.clock()
        self.last_seen_at = self.last_audio_at
        self.clock = seams.clock
        self.device = device
        self.closed = False
        self.history: list[dict[str, str]] = []
        self.leftover = b""
        self.gen = 0
        self.stream = bytearray()
        self.spans: list[tuple[str, int]] = []
        self.said: list[str] = []  # the latest reply's sentences, kept past a cut so late echo is still known
        self.echoing = False
        self.sent = 0
        self.played_ms = 0.0
        self.done = True
        self.anchor: float | None = None
        self.paused = False
        self.paused_at = 0.0
        self.task: asyncio.Task | None = None
        self.state_value = ""
        self.last_cut_at: float | None = None
        self.last_flush_at: float | None = None
        self.last_final_at: float | None = None
        self.last_final_text: str | None = None
        self.speech_started_at: float | None = None
        self.speech_ended_at: float | None = None
        self.last_engaged = self.clock()
        self.direction: float | None = None
        self.evidence: list[Any] = []
        self.sleep_gen: int | None = None
        self.transcriber_failed = False
        self.nods = PartialNods(self.send, clock=self.clock)

    # --- wire out
    async def send(self, payload: Any) -> None:
        if self.closed:
            return
        try:
            await asyncio.wait_for(self.ws.send(json.dumps(payload) if isinstance(payload, dict) else payload), SEND_TIMEOUT_S)
        except TimeoutError:
            log.warning("a client stopped reading; closing its conversation")
            await self.close(1008, "client too slow")
        except Exception:  # the socket is gone: the receive loop ends the session
            self.closed = True

    async def close(self, code: int = 1000, reason: str = "") -> None:
        self.closed = True
        await self._end_reply()
        try:
            await asyncio.wait_for(self.ws.close(code, reason), 2)
        except Exception:
            pass

    async def set_state(self, value: str) -> None:
        if value != self.state_value:
            self.state_value = value
            await self.send(wire.state(value))

    # --- reply bookkeeping
    @property
    def stream_ms(self) -> float:
        return len(self.stream) / wire.BYTES_PER_MS

    def sent_ms(self) -> float:
        return self.sent / wire.BYTES_PER_MS

    def playing_or_generating(self) -> bool:
        return self.gen > 0 and (not self.done or self.sent < len(self.stream))

    def reply_active(self) -> bool:
        if self.playing_or_generating():
            return True
        return self.gen > 0 and self.last_cut_at is not None and self.clock() - self.last_cut_at <= CUT_ACTIVE_S

    def commit(self) -> None:
        for text, end_ms in self.spans:
            if end_ms <= self.played_ms + 1:
                self.history.append({"role": "assistant", "text": text})
        self.spans = []
        del self.history[:-HISTORY_MAX]

    async def _end_reply(self) -> None:
        task, self.task = self.task, None
        self.done = True
        if task is not None and not task.done():
            task.cancel()
            await asyncio.gather(task, return_exceptions=True)

    async def cut(self, fade_ms: int = 120) -> None:
        """Stop the reply now: tell the bot, keep the played sentences, forget the rest."""
        if self.gen == 0:
            return
        if self.playing_or_generating():
            self.last_flush_at = self.clock()
        self.sleep_gen = None
        await self._end_reply()
        await self.send(wire.flush(self.gen, fade_ms))
        self.commit()
        self.stream = bytearray()
        self.sent = 0
        self.anchor = None
        self.paused = False
        self.last_cut_at = self.clock()

    def context(self) -> dict[str, Any]:
        return {"generation": self.gen, "device": self.device, "direction_rad": self.direction, "evidence": list(self.evidence)}

    async def start_reply(self, text: str, model_turn: bool = True, fixed: str = "") -> None:
        if self.closed:
            return  # the session was dropped while the engine worked: the model is never called for it
        if self.playing_or_generating():
            await self.cut(120)
        self.commit()
        self.gen += 1
        gen = self.gen
        self.stream, self.spans, self.sent, self.played_ms = bytearray(), [], 0, 0.0
        self.anchor, self.paused, self.done = None, False, False
        self.said, self.echoing = [], False
        self.last_engaged = self.clock()
        self.sleep_gen = None
        await self.send(wire.audio(gen))
        await self.set_state("thinking")
        self.task = asyncio.create_task(self._reply_task(gen, text, model_turn, fixed))

    async def _speak(self, gen: int, sentence: str) -> None:
        began = len(self.stream)
        self.said.append(sentence)
        async for frame in _frames(await _call(self.seams.speak, sentence)):
            if self.closed or gen != self.gen:
                return
            if self.stream_ms + len(frame) / wire.BYTES_PER_MS <= REPLY_MAX_MS:
                self.stream += frame
        if len(self.stream) > began:
            self.spans.append((sentence, int(self.stream_ms)))

    async def _reply_task(self, gen: int, text: str, model_turn: bool, fixed: str) -> None:
        iterator = None
        try:
            if not model_turn:
                await self._speak(gen, fixed)
            else:
                iterator = _chunks(await _call(self.seams.reply, text, list(self.history), self.context()))
                async for chunk in iterator:
                    if self.closed or gen != self.gen:
                        break
                    if chunk.strip():
                        await self._speak(gen, chunk)
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            log.warning("reply failed: %s", type(exc).__name__)
            log.debug("reply failed: %s", exc)
            if gen == self.gen and not self.closed:
                await self.send(wire.flush(gen, 120))
                await self.set_state("listening")
        finally:
            if iterator is not None and hasattr(iterator, "aclose"):
                try:
                    await iterator.aclose()
                except Exception:
                    pass
            if gen == self.gen:
                self.done = True

    # --- wire in
    async def on_text(self, text: str) -> None:
        message = wire.parse_robot_message(text)
        if message is None:
            return
        kind = message["type"]
        if kind == "played":
            if int(message["generation"]) == self.gen:
                self.played_ms = max(self.played_ms, min(self.stream_ms, max(0.0, float(message["ms"]))))
        elif kind == "handled":
            await self.handled(message["say"])
        elif kind == "direction":
            self.direction = float(message["rad"])
        elif kind == "evidence":
            self.evidence = (self.evidence + [message["source"]])[-64:]

    async def handled(self, say: str) -> None:
        if self.reply_active():
            await self.cut(120)
        if say:
            await self.start_reply("", False, say)
        else:
            await self.set_state("listening")

    async def on_audio(self, data: bytes) -> None:
        data = self.leftover + data
        whole = len(data) // BLOCK_BYTES * BLOCK_BYTES
        self.leftover = data[whole:]
        for at in range(0, whole, BLOCK_BYTES):
            if self.closed:
                return
            if _safe(self.seams.take_turns, False) and self.reply_active():
                continue  # take turns: nobody is listened to while the reply is active
            try:
                events = await self.transcriber.push(data[at : at + BLOCK_BYTES])
            except Exception as exc:
                if not self.transcriber_failed:
                    self.transcriber_failed = True
                    log.warning("speech recognition failed: %s", type(exc).__name__)
                    log.debug("speech recognition failed: %s", exc)
                continue
            for event in events:
                if self.closed:
                    return
                await self.on_event(event)

    async def on_event(self, event: TranscriptEvent) -> None:
        now = self.clock()
        if not self.reply_active():  # a nod is for listening; never over our own reply
            await self.nods.on_event(event)
        if event.kind == "speechStart":
            self.speech_started_at, self.speech_ended_at = now, None
            self.echoing = False
            if self.reply_active() and self.playing_or_generating():
                self.paused, self.paused_at = True, now
        elif event.kind == "partial":
            self.echoing = self.reply_active() and is_echo(event.text, " ".join(self.said))
            if self.echoing:
                self.resume()
        elif event.kind == "speechEnd":
            self.speech_ended_at = now
        elif event.kind == "unheard":
            if not self.reply_active() and now - self.last_engaged <= UNHEARD_ENGAGED_S and self.seams.unheard_line:
                line = _safe(self.seams.unheard_line, None)
                if line:
                    await self.start_reply("", False, line)
        elif event.kind == "final" and event.text.strip():
            await self.on_final(" ".join(event.text.split()))

    def resume(self) -> None:
        if self.paused:
            self.paused = False
            self.anchor = self.clock() - self.sent_ms() / 1000

    async def on_final(self, text: str) -> None:
        now = self.clock()
        active = self.reply_active()
        norm = normalize(text)
        stop, filler = norm in STOP_WORDS, norm in FILLER_WORDS
        if active and not stop and is_echo(text, " ".join(self.said)):
            self.resume()  # our own sound: not a turn, not a transcript line
            return
        if active and stop:
            self.history.append({"role": "user", "text": text})
            await self.send(wire.transcript("user", text))
            await self.cut(120)
            self.last_final_at, self.last_final_text = now, None
            return
        if self.speech_started_at is None:
            speech_s = math.inf
        else:
            speech_s = (self.speech_ended_at or now) - self.speech_started_at
        words = norm.split()
        long_content = len(words) >= 4 and not stop and not filler
        in_window = self.last_flush_at is not None and now - self.last_flush_at <= FLUSH_HOLD_S
        sleeping = self.seams.sleep_after_goodbye and is_sleep_request(text, _safe(self.seams.sleep_names, None))
        if in_window:
            swallow = not long_content and (stop or filler)
        else:
            swallow = (sleeping and speech_s < 0.25) or (active and not sleeping and (stop or filler or speech_s < SHORT_SPEECH_S))
        if swallow:
            await self.send(wire.transcript("user", text))
            self.resume()
            return
        self.history.append({"role": "user", "text": text})
        await self.send(wire.transcript("user", text))
        merged = text
        if (
            self.gen > 0
            and self.last_final_text is not None
            and self.last_final_at is not None
            and now - self.last_final_at <= MERGE_GAP_S
            and self.sent_ms() <= MERGE_AUDIO_MS
        ):
            merged = f"{self.last_final_text} {text}"
            await self.cut(120)
        self.last_final_at, self.last_final_text = now, merged
        if sleeping:
            await self.start_reply(merged, False, SLEEP_GOODBYE)
            self.sleep_gen = self.gen
            return
        outcome = None
        if self.seams.robot_command is not None:
            try:
                outcome = self.seams.robot_command(text)
            except Exception:
                outcome = None
        if outcome is not None:
            for message in outcome.messages:
                await self.send(message)
            await self.start_reply(merged, False, outcome.say)
            return
        await self.start_reply(merged)

    # --- the 20 ms beat
    async def tick(self) -> None:
        now = self.clock()
        if self.paused:
            if now - self.paused_at >= TALK_OVER_S and self.speech_ended_at is None and not self.echoing:
                await self.cut(200)  # talked over for long enough: the reply ends
            elif self.speech_ended_at is not None and now - self.speech_ended_at >= RESUME_S:
                self.resume()
        if not self.paused and self.gen > 0 and self.sent < len(self.stream):
            if self.anchor is None:
                self.anchor = now
            limit_ms = (now - self.anchor) * 1000 + AHEAD_MS
            while self.sent_ms() < limit_ms and self.sent < len(self.stream) and not self.closed:
                end = min(self.sent + BLOCK_BYTES, len(self.stream))
                if end - self.sent < BLOCK_BYTES and not self.done:
                    break  # wait for a whole block while the reply is still coming
                chunk = bytes(self.stream[self.sent : end])
                self.sent = end
                await self.send(chunk)
        if not self.paused and self.gen > 0:
            if self.stream_ms > 0 and (self.sent < len(self.stream) or not self.done):
                await self.set_state("speaking")
            elif self.done:
                await self.set_state("listening")
        if self.done and self.sent >= len(self.stream) and self.stream_ms > 0 and self.played_ms >= self.stream_ms - 1:
            self.commit()
            if self.sleep_gen == self.gen:
                self.sleep_gen = None
                await self.send(wire.command("sleep"))


async def _chunks(source: Any) -> AsyncIterable[str]:
    async for chunk in _each(await _settle(source)):
        yield str(chunk)


LOOPBACK = ("127.0.0.1", "::1")
TICK_LOG_EVERY_S = 5.0
PENDING_S = 5.0  # a slot is held this long for a handshake that has passed the gate


class DuplexServer:
    """Serves ``/api/voice/duplex``. Bound to the loopback address, guarded by a secret the server makes at start.

    ``cookie`` is the secret the client must send as its Cookie header; left out, the server makes a random one
    (``server.cookie``) and the bot hands it to its own client in process. ``insecure_no_cookie=True`` is the only way to
    run with no secret, and only on loopback. A request that carries an ``Origin`` is refused unless it is the server's own
    address or listed in ``allowed_origins`` (a browser page always sends one; a robot client sends its own address), and
    while bound to loopback the ``Host`` header must be a loopback name with this server's port (a rebound DNS name is
    refused). A connection with no audio for ``idle_s`` is closed; one with none for ``stale_s`` gives its slot to a newer
    connection when the server is full; a new connection from the same device replaces the earlier one.
    """

    def __init__(
        self,
        seams: Seams,
        *,
        host: str = "127.0.0.1",
        port: int = 0,
        cookie: str | None = None,
        insecure_no_cookie: bool = False,
        allowed_origins: tuple[str, ...] = (),
        max_sessions: int = 2,
        ping_s: float = 10.0,
        idle_s: float = 30.0,
        stale_s: float = 5.0,
    ) -> None:
        if host == "localhost":
            host = "127.0.0.1"  # one address family, one port
        if cookie is not None and not cookie:
            raise ValueError("the voice server's secret is empty; pass a non-empty cookie or leave it out to make one")
        if insecure_no_cookie and host not in LOOPBACK:
            raise ValueError("a voice server on a non-loopback address always needs a secret; insecure_no_cookie is for loopback only")
        if insecure_no_cookie and cookie is not None:
            raise ValueError("insecure_no_cookie and cookie together: pick one")
        self.seams = seams
        self.host = host
        self.port = port
        self.cookie = None if insecure_no_cookie else (cookie or secrets.token_urlsafe(24))
        self.allowed_origins = frozenset(allowed_origins)
        self.max_sessions = max_sessions
        self.ping_s = ping_s
        self.idle_s = idle_s
        self.stale_s = stale_s
        self.sessions: set[_Session] = set()
        self._closing: set[asyncio.Task] = set()
        self._pending: list[float] = []
        self._server: Any = None

    @property
    def base(self) -> str:
        return f"http://[{self.host}]:{self.port}" if ":" in self.host else f"http://{self.host}:{self.port}"

    def _drop(self, session: _Session, reason: str) -> None:
        """Take a session out of the count now and close it in the background."""
        self.sessions.discard(session)
        task = asyncio.get_running_loop().create_task(session.close(1001, reason))
        self._closing.add(task)
        task.add_done_callback(self._closing.discard)

    def _own_names(self) -> list[str]:
        return [f"127.0.0.1:{self.port}", f"localhost:{self.port}", f"[::1]:{self.port}"]

    def _gate(self, connection: Any, request: Any) -> Any:
        from websockets.datastructures import Headers
        from websockets.http11 import Response

        def refuse(code: int, text: str) -> Any:
            return Response(code, text, Headers(), b"")

        if request.path.split("?", 1)[0] != wire.DUPLEX_PATH:
            return refuse(404, "Not Found")
        try:
            origin = request.headers.get("Origin")
            host_header = request.headers.get("Host", "")
            cookie = request.headers.get("Cookie", "")
        except Exception:  # a repeated Origin, Host or Cookie header is not a request this server answers
            return refuse(400, "Bad Request")
        loopback = self.host in LOOPBACK
        own_origins = {self.base} | ({f"http://{name}" for name in self._own_names()} if loopback else set())
        if origin is not None and origin not in own_origins and origin not in self.allowed_origins:
            return refuse(403, "Forbidden")
        if loopback and host_header not in self._own_names():
            return refuse(403, "Forbidden")
        if self.cookie is not None and not hmac.compare_digest(cookie.encode(), self.cookie.encode()):
            return refuse(401, "Unauthorized")
        now = self.seams.clock()
        self._pending = [t for t in self._pending if t > now]  # slots held for handshakes still under way
        if len(self.sessions) + len(self._pending) >= self.max_sessions:
            stale = [s for s in self.sessions if now - s.last_audio_at > self.stale_s]
            if not stale:
                return refuse(503, "Busy")
            self._drop(min(stale, key=lambda s: s.last_audio_at), "replaced by a newer connection")
        self._pending.append(now + PENDING_S)
        return None

    async def _handle(self, ws: Any) -> None:
        if self._pending:
            self._pending.pop(0)
        session = _Session(ws, self.seams)
        self.sessions.add(session)
        beat = asyncio.create_task(self._beat(session))
        try:
            async for message in ws:
                session.last_seen_at = self.seams.clock()
                if isinstance(message, (bytes, bytearray)):
                    session.last_audio_at = session.last_seen_at
                    await session.on_audio(bytes(message))
                else:
                    if session.device == "":
                        hello = wire.parse_robot_message(message)
                        if hello is not None and hello["type"] == "hello":
                            session.device = str(hello.get("device", ""))[:80]
                            for other in [o for o in self.sessions if o is not session and session.device and o.device == session.device]:
                                self._drop(other, "replaced by a newer connection from the same device")
                    await session.on_text(message)
        except Exception as exc:  # a closed or broken socket is the normal end of a call
            if type(exc).__name__ not in ("ConnectionClosedError", "ConnectionClosedOK", "ConnectionClosed"):
                log.warning("duplex session ended: %s", type(exc).__name__)
                log.debug("duplex session ended: %s", exc)
        finally:
            beat.cancel()
            await asyncio.gather(beat, return_exceptions=True)
            session.closed = True
            await session._end_reply()
            self.sessions.discard(session)

    async def _beat(self, session: _Session) -> None:
        last_tick_log = -TICK_LOG_EVERY_S
        while not session.closed:
            try:
                if session.clock() - session.last_audio_at > self.idle_s:
                    log.info("a voice connection sent no audio for %.0f s; closing it", self.idle_s)
                    self._drop(session, "idle")
                    return
                await session.tick()
            except asyncio.CancelledError:
                raise
            except Exception as exc:
                now = session.clock()
                if now - last_tick_log >= TICK_LOG_EVERY_S:
                    last_tick_log = now
                    log.warning("duplex tick failed: %s", type(exc).__name__)
                log.debug("duplex tick failed: %s", exc)
            await asyncio.sleep(wire.BLOCK_MS / 1000)

    async def start(self) -> None:
        from websockets.asyncio.server import serve

        self._server = await serve(
            self._handle,
            self.host,
            self.port,
            process_request=self._gate,
            max_size=FRAME_MAX_BYTES,
            max_queue=8,
            compression=None,
            close_timeout=1,
            ping_interval=self.ping_s,
            ping_timeout=self.ping_s,
        )
        self.port = self._server.sockets[0].getsockname()[1]

    async def stop(self) -> None:
        if self._server is not None:
            self._server.close()
            await self._server.wait_closed()
            self._server = None
