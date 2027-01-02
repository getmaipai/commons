"""Two-way (full duplex) voice with Home: the bot-neutral client.

A bot streams its microphone to Home's ``/api/voice/duplex`` socket and plays what Home sends back. Home owns speech
recognition, the model, the voice and the talk-over rules; the bot only moves audio and says how much of a reply
reached its speaker. Everything that depends on the body (how audio is captured and played, what a command does to the
head or the face) stays in the bot and arrives here as a ``DuplexHandler``.

Wire (Home side: ``backend/src/routes/voiceDuplex.ts``). Bot to Home: binary PCM s16le, 16 kHz, mono; JSON ``hello``,
``played`` (ten times a second), ``direction``, ``evidence``, ``woke``, ``overheard``, ``trace``. Home to bot: binary PCM
s16le 16 kHz mono; JSON ``audio`` (a reply generation starts), ``flush`` (cut the reply, fading over ``fade_ms``),
``state``, ``transcript``, ``command``, ``cue``, ``look``, ``hearing_help``. A message type this file does not know is passed to
``DuplexHandler.other``, so an older bot keeps working with a newer Home.
"""

from __future__ import annotations

import asyncio
import inspect
import json
import math
import threading
import time
from collections.abc import Awaitable, Callable, Sequence
from typing import Any

import numpy as np

from ..capabilities import declared as declared_capabilities
from ..presence import room_talk_view
from . import duplex_wire
from .duplex_wire import BLOCK_MS, DUPLEX_PATH, RATE  # the wire's one definition; re-exported here for existing callers

BLOCK_SAMPLES = RATE * BLOCK_MS // 1000
REPORT_S = 0.1
HELD_BLOCKS = 250  # microphone blocks kept while Home connects (5 s), so the first words are not lost
PING_S = 10.0  # a half-open link (no answer to a ping for this long) closes the session within about 20 s
PLAYOUT_DRAIN_S = 0.12  # after "sleep": let the last block leave the speaker
# A buffering player (capability ``playout_buffer``): audio it holds before it starts a reply, raised after a gap.
TARGETS_MS = (400, 600, 800)
CLEAN_REPLIES = 5  # replies without a gap before the target steps down again
RELEASE_IDLE_S = 0.15  # nothing more arrived for this long: the reply (or sentence) is all here, so play what waits
GAP_S = 0.05  # silence shorter than this is not heard as a gap


class DuplexFault(Exception):
    """The session cannot run. The text says what went wrong and what to do."""


class DuplexOff(DuplexFault):
    """Home answered 404: full duplex voice is off there, so the bot should use its turn-by-turn path."""


def ws_url(base: str) -> str:
    """The duplex socket behind Home's address: http becomes ws, https becomes wss."""
    scheme, _, rest = base.rstrip("/").partition("://")
    return {"http": "ws", "https": "wss"}.get(scheme.lower(), scheme.lower()) + "://" + rest.split("/", 1)[0] + DUPLEX_PATH


def hold(queue: asyncio.Queue, block: bytes, limit: int = HELD_BLOCKS) -> None:
    """Keep the newest ``limit`` microphone blocks while Home is slow to answer."""
    if queue.qsize() >= limit:
        queue.get_nowait()
    queue.put_nowait(block)


def pcm_blocks(data: bytes, leftover: bytes = b"") -> tuple[list[bytes], bytes]:
    """Cut s16le audio into whole 20 ms blocks; the rest is returned to be joined to the next call."""
    step = BLOCK_SAMPLES * 2
    data = leftover + data
    whole = len(data) // step * step
    return [data[i : i + step] for i in range(0, whole, step)], data[whole:]


class DuplexPlayer:
    """Reply audio waiting for the speaker, and how much of the reply has been heard.

    Blocks go to the sound device at most a short lead ahead of real time, so the played position is what was written
    minus what is still ahead. A body with its own pacing (a unit that plays from its own queue) may use any object with
    ``generation`` and ``position_ms()`` instead.

    ``buffered`` (None: the bot declares ``playout_buffer``) holds the start of a reply until the target is waiting, or until
    no more arrives. After a gap it waits for the target once, instead of playing each late block alone, and the target goes
    up for the rest of the session; it steps down after ``CLEAN_REPLIES`` replies without a gap.
    """

    def __init__(
        self,
        clock: Callable[[], float] = time.monotonic,
        rate: int = RATE,
        block_samples: int = BLOCK_SAMPLES,
        buffered: bool | None = None,
    ) -> None:
        self.buffered = "playout_buffer" in declared_capabilities() if buffered is None else buffered
        self.level = 0
        self.clean = 0
        self.written = 0
        self.gapped = False
        self.clock = clock
        self.rate = rate
        self.block_samples = block_samples
        self.lock = threading.Lock()
        self.generation = 0
        self._reset()

    def _reset(self) -> None:
        self.pending = np.zeros(0, dtype="<i2")
        self.written = 0
        self.ends_at = 0.0
        self.taken_from: int | None = None
        self._gap: tuple[float, str] | None = None
        self._waiting_since: float | None = None
        self.holding = self.buffered
        self.gapped = False
        self.pushed_at = 0.0

    @property
    def target_ms(self) -> int:
        """Audio a buffering player waits for before it starts, or starts again after a gap."""
        return TARGETS_MS[self.level]

    def _count_clean_reply(self) -> None:
        if not self.written or self.gapped:
            return
        self.clean += 1
        if self.clean >= CLEAN_REPLIES:
            self.level, self.clean = max(0, self.level - 1), 0

    def start(self, generation: int) -> None:
        """A new reply begins: forget the previous one and its clock."""
        with self.lock:
            self._count_clean_reply()
            self.generation = generation
            self._reset()

    def push(self, payload: bytes) -> None:
        with self.lock:
            self.pending = np.concatenate([self.pending, np.frombuffer(payload[: len(payload) // 2 * 2], "<i2")])
            self.pushed_at = self.clock()

    def take(self) -> np.ndarray | None:
        """The next block to play, or None when nothing waits (or a buffering player is still filling up)."""
        with self.lock:
            now = self.clock()
            if not self.pending.size:
                if self.written and now >= self.ends_at and self._waiting_since is None:
                    self._waiting_since = now
                if self.buffered and self.written and now - self.ends_at > GAP_S:
                    self.holding = True
                return None
            if self.holding:
                if self.pending.size * 1000 < self.target_ms * self.rate and now - self.pushed_at < RELEASE_IDLE_S:
                    return None
                self.holding = False
            chunk, self.pending = self.pending[: self.block_samples], self.pending[self.block_samples :]
            if self.written and now - self.ends_at > GAP_S:
                cause = "waiting" if self._waiting_since is not None else "late"
                self._gap = (now - self.ends_at, cause)
                if self.buffered and cause == "waiting":  # a slow speaker thread is not Home's delivery: no longer wait helps it
                    self.level, self.clean, self.gapped = min(len(TARGETS_MS) - 1, self.level + 1), 0, True
            self._waiting_since = None
            self.taken_from = self.generation
            return chunk

    def wrote(self, chunk: np.ndarray) -> None:
        """Note that a block went to the sound device."""
        with self.lock:
            if self.taken_from != self.generation:
                return  # a new reply started meanwhile: this block was the old one
            self.ends_at = max(self.ends_at, self.clock()) + chunk.size / self.rate
            self.written += chunk.size

    def ahead_s(self) -> float:
        with self.lock:
            return max(0.0, self.ends_at - self.clock())

    def take_gap(self) -> tuple[float, str] | None:
        """Return the next reply audio gap and whether Home or this machine caused it."""
        with self.lock:
            gap, self._gap = self._gap, None
            return gap

    def position_ms(self) -> float:
        with self.lock:
            ahead = max(0.0, self.ends_at - self.clock())
            return max(0.0, self.written / self.rate - ahead) * 1000

    def flush(self, fade_ms: int = 120) -> None:
        """Fade what waits to silence over ``fade_ms`` and drop the rest. Audio still held back is dropped whole: nothing of
        it is being heard, so there is nothing to fade."""
        with self.lock:
            self._gap = None
            self._waiting_since = None
            if self.holding:
                self.pending = self.pending[:0]
                return
            steps = max(1, fade_ms * self.rate // 1000)
            tail = self.pending[:steps].astype("float32")
            ramp = 1.0 - np.arange(tail.size, dtype="float32") / steps
            self.pending = (tail * ramp).astype("<i2")

    def drained(self) -> bool:
        with self.lock:
            return not self.pending.size and self.clock() >= self.ends_at


class DuplexHandler:
    """What the body does with what Home sends. Every method is optional; the defaults do nothing."""

    def audio_start(self, generation: int) -> None:
        """A new reply generation begins; audio that follows belongs to it."""

    def audio(self, pcm: bytes) -> None:
        """Reply audio: s16le, 16 kHz, mono."""

    def flush(self, fade_ms: int) -> None:
        """Home cut the reply (a person talked over it): fade out and drop what waits."""

    def state(self, value: str) -> None:
        """``listening``, ``thinking`` or ``speaking``."""

    def transcript(self, role: str, text: str) -> None:
        """A final line: ``role`` is ``user`` or ``assistant``."""

    def command(self, payload: dict[str, Any]) -> None:
        """A spoken command Home understood (volume, turn, look_direction, ...). Every number needs clamping here."""

    def cue(self, payload: dict[str, Any]) -> None:
        """A body cue (``notice``, ``offer``, ``relax``) with an optional ``bearing_rad``."""

    def mood(self, mood: str) -> None:
        """The mood of the sentence that follows (a name from ``reply_tags.MOODS``). A bot that shows moods declares ``reply_mood``."""

    def look(self) -> None:
        """Home asks for a fresh picture to go with the question."""

    def reply_window(self, seconds: float) -> None:
        """The line being said expects an answer: stay listening this long after it ends (speech/reply_window.py)."""

    def floor(self, is_open: bool, seconds: float | None, reason: str | None) -> None:
        """The server's floor changed: open for ``seconds`` more, or closed for ``reason`` (speech/duplex_wire.py). A bot shows its
        listening signs for exactly the open state."""

    def quiet_wake_wait(self, seconds: float) -> None:
        """The longest the server takes to answer a quiet wake; pass it to ``soft_word.Engagement`` as its drop time."""

    def other(self, kind: str | None, payload: dict[str, Any]) -> None:
        """A message type this client does not know."""

    def drained(self) -> bool:
        """True when nothing is left to play; checked before a ``sleep`` command ends the session."""
        return True


class DuplexClient:
    """One conversation with Home over the duplex socket.

    ``sign_in`` is called with no arguments in a worker thread and returns Home's session cookie; it is called again once when
    Home answers 401 or 403. ``player`` is any object with ``generation`` and ``position_ms()``.
    """

    def __init__(
        self,
        base: str,
        sign_in: Callable[[], str],
        *,
        endpoint: str,
        device: str = "",
        url: str = "",
        ssl_context: Any = None,
        ping_s: float = PING_S,
        base_source: Callable[[], str] | None = None,
        on_unreachable: Callable[[], Any] | None = None,
        off_hint: str = "turn it on in Home's voice settings",
    ) -> None:
        """``base_source`` returns Home's voice address afresh on every connect (a leased port); ``on_unreachable`` runs when
        Home cannot be reached (refresh the lease); ``off_hint`` is the next step shown when Home has full duplex off."""
        self.base = base.rstrip("/")
        self.fixed_url = url
        self.url = url or (ws_url(self.base) if self.base else "")
        self.base_source = base_source
        self.on_unreachable = on_unreachable
        self.off_hint = off_hint
        self.endpoint = endpoint
        self.device = device
        self.sign_in = sign_in
        self.ssl_context = ssl_context
        self.ping_s = ping_s
        self.cookie: str | None = None
        self.socket: Any = None

    async def connect(self) -> Any:
        from websockets.asyncio.client import connect
        from websockets.exceptions import InvalidStatus

        if self.base_source is not None:
            self.base = (self.base_source() or "").rstrip("/")
            if not self.fixed_url:
                self.url = ws_url(self.base) if self.base else ""
        if not self.base:
            raise DuplexFault("Home's address is not set; pair this bot with Home, then try again")
        loop = asyncio.get_running_loop()
        for attempt in (1, 2):
            if self.cookie is None:
                try:
                    self.cookie = await loop.run_in_executor(None, self.sign_in)
                except DuplexFault:
                    raise
                except Exception as exc:
                    raise DuplexFault(f"could not sign in to MaiPai Home ({exc}); pair this bot with Home again") from None
            try:
                extra = {"ssl": self.ssl_context} if self.ssl_context is not None and self.url.startswith("wss:") else {}
                return await connect(
                    self.url,
                    additional_headers={"Cookie": self.cookie, "Origin": self.base},
                    compression=None,
                    open_timeout=6,
                    ping_interval=self.ping_s,
                    ping_timeout=self.ping_s,
                    **extra,
                )
            except InvalidStatus as exc:
                status = exc.response.status_code
                if status in (401, 403) and attempt == 1:
                    self.cookie = None  # the sign-in ran out: do it again once
                    continue
                if status == 404:
                    raise DuplexOff(f"Home answered 404: full duplex voice is off there; {self.off_hint}") from None
                raise DuplexFault(f"Home refused the voice connection ({status}); pair this bot with Home again") from None
            except (TimeoutError, OSError) as exc:
                if self.on_unreachable is not None:
                    await _settle(self.on_unreachable())
                raise DuplexFault(f"could not reach MaiPai Home at {self.base} ({exc}); check that Home is on") from None
        raise DuplexFault("Home refused the voice connection; pair this bot with Home again")

    async def send_json(self, payload: dict[str, Any]) -> None:
        """One extra message to Home (``direction``, ``evidence``, ``woke``, ``overheard``, ``trace``); dropped when not connected."""
        if self.socket is not None:
            await self.socket.send(json.dumps(payload))

    async def run(
        self,
        mic: asyncio.Queue,
        handler: DuplexHandler,
        player: Any,
        *,
        hello: dict[str, Any] | None = None,
        on_open: Callable[[], Any] | None = None,
        on_first_block: Callable[[], Any] | None = None,
        tasks: Sequence[Callable[[Any], Awaitable[Any]]] = (),
    ) -> str:
        """Connect, say hello and stream until Home closes the socket, asks the bot to sleep, or the task is canceled.

        ``mic`` is filled by the body with 20 ms s16le blocks (see ``hold``); blocks queued while Home connects are sent first.
        Returns ``"sleep"`` when Home asked the bot to sleep and ``"closed"`` when Home closed the socket. Faults raise
        ``DuplexFault``.

        Hooks for a body with more to do: ``on_open`` and the handler methods may be async; ``on_first_block`` runs after the
        first microphone block went out; each of ``tasks`` is called with the socket and runs beside the session, and the first
        one to finish ends the run with its return value (``"sleep"`` or any reason string; ``None`` counts as ``"closed"``).
        """
        from websockets.exceptions import ConnectionClosed

        socket = await self.connect()
        self.socket = socket
        running: list[asyncio.Task] = []
        try:
            # The declared capabilities ride in the hello, so Home turns on only what this bot can show (for example ``reply_mood``).
            capabilities = sorted(declared_capabilities())
            await socket.send(
                json.dumps(
                    {"type": "hello", "endpoint": self.endpoint, "device": self.device, "capabilities": capabilities, **(hello or {})}
                )
            )
            if on_open is not None:
                await _settle(on_open())
            running = [
                asyncio.create_task(self._send(mic, socket, on_first_block)),
                asyncio.create_task(self._listen(socket, handler)),
                asyncio.create_task(self._report(socket, player)),
                *(asyncio.create_task(extra(socket)) for extra in tasks),
            ]
            done, _ = await asyncio.wait(running, return_when=asyncio.FIRST_COMPLETED)
            for task in done:
                try:
                    outcome = task.result()
                except ConnectionClosed:
                    return "closed"
                if isinstance(outcome, str) and outcome != "closed":
                    return outcome
            return "closed"
        finally:
            for task in running:
                task.cancel()
            await asyncio.gather(*running, return_exceptions=True)
            self.socket = None
            try:
                await asyncio.wait_for(socket.close(), 2)
            except Exception:  # the socket is going away either way
                pass

    @staticmethod
    async def _send(mic: asyncio.Queue, socket: Any, on_first_block: Callable[[], Any] | None = None) -> None:
        first = on_first_block
        while True:
            await socket.send(await mic.get())
            if first is not None:
                notify, first = first, None
                await _settle(notify())

    @staticmethod
    async def _report(socket: Any, player: Any) -> None:
        """Tell Home how far the reply got, ten times a second."""
        while True:
            await socket.send(json.dumps({"type": "played", "generation": player.generation, "ms": math.ceil(player.position_ms())}))
            await asyncio.sleep(REPORT_S)

    @staticmethod
    async def _listen(socket: Any, handler: DuplexHandler) -> str:
        async for message in socket:
            if isinstance(message, (bytes, bytearray)):
                await _settle(handler.audio(bytes(message)))
                continue
            try:
                payload = json.loads(message)
            except ValueError:
                continue
            if not isinstance(payload, dict):
                continue
            kind = payload.get("type")
            if kind == "audio":
                await _settle(handler.audio_start(_int(payload.get("generation"), 0)))
            elif kind == "flush":
                await _settle(handler.flush(_int(payload.get("fade_ms"), 120)))
            elif kind == "command" and payload.get("name") == "sleep":
                while not await _settle(handler.drained()):
                    await asyncio.sleep(0.02)
                await asyncio.sleep(PLAYOUT_DRAIN_S)
                return "sleep"
            elif kind == "command":
                await _settle(handler.command(payload))
            elif kind == "cue" and payload.get("cue") == "mood":
                mood = duplex_wire.parse_mood_cue(payload)
                show = getattr(handler, "mood", None)  # a handler written before moods simply has none
                if mood is not None and show is not None:  # an unknown mood name is dropped, never shown
                    await _settle(show(mood))
            elif kind == "cue":
                await _settle(handler.cue(payload))
            elif kind == "hearing_help":
                said = duplex_wire.parse_hearing_help(payload)
                if said is not None:  # shown on the bot's own page; nothing for the handler to do
                    room_talk_view.hub_said(*said)
            elif kind == "look":
                await _settle(handler.look())
            elif kind == "listen":
                seconds = duplex_wire.parse_reply_window(kind, payload)
                expect = getattr(handler, "reply_window", None)  # a handler from before the reply window ignores it
                if seconds is not None and expect is not None:
                    await _settle(expect(seconds))
            elif kind == "floor":
                wait = duplex_wire.parse_quiet_wake_wait(payload)
                waited = getattr(handler, "quiet_wake_wait", None)  # a handler from before the floor ignores both
                if wait is not None and waited is not None:
                    await _settle(waited(wait))
                floor = duplex_wire.parse_floor(payload)
                show = getattr(handler, "floor", None)
                if floor is not None and show is not None:
                    await _settle(show(*floor))
            elif kind == "state":
                await _settle(handler.state(str(payload.get("value", ""))))
            elif kind == "transcript":
                if payload.get("final", True):
                    await _settle(
                        handler.transcript(
                            "user" if payload.get("role") == "user" else "assistant",
                            " ".join(str(payload.get("text", "")).split()),
                        )
                    )
            else:
                await _settle(handler.other(kind if isinstance(kind, str) else None, payload))
        return "closed"


async def _settle(value: Any) -> Any:
    """A hook may be plain or async: await it when it is."""
    return await value if inspect.isawaitable(value) else value


def _int(value: Any, default: int) -> int:
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        return default
    return int(value)
