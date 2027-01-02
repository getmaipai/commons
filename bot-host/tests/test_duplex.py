"""The shared duplex voice client against a stand-in Home: a real websocket server, no mock of the client."""

import asyncio
import json

import numpy as np
import pytest
from websockets.asyncio.server import serve
from websockets.datastructures import Headers
from websockets.http11 import Response

from maipai_bot_host.speech import duplex
from maipai_bot_host.speech.duplex import DuplexClient, DuplexFault, DuplexHandler, DuplexOff, DuplexPlayer


def block(value=1000):
    return np.full(duplex.BLOCK_SAMPLES, value, "<i2").tobytes()


class Recorder(DuplexHandler):
    def __init__(self):
        self.events = []
        self.playing = False

    def audio_start(self, generation):
        self.events.append(("start", generation))

    def audio(self, pcm):
        self.events.append(("audio", len(pcm)))

    def flush(self, fade_ms):
        self.events.append(("flush", fade_ms))

    def state(self, value):
        self.events.append(("state", value))

    def transcript(self, role, text):
        self.events.append((role, text))

    def command(self, payload):
        self.events.append(("command", payload["name"]))

    def cue(self, payload):
        self.events.append(("cue", payload["cue"]))

    def look(self):
        self.events.append(("look",))

    def other(self, kind, payload):
        self.events.append(("other", kind))

    def drained(self):
        return not self.playing


class StandInHome:
    """What Home does on the duplex path: checks the cookie, reads hello, mic audio and played reports, then talks."""

    def __init__(self, script=None, status=None, cookies=("good",)):
        self.script = script or []
        self.status = status
        self.cookies = cookies
        self.seen = []
        self.mic = 0
        self.played = []
        self.hello = None
        self.attempts = 0

    def gate(self, connection, request):
        self.attempts += 1
        if self.status:
            return Response(self.status, "x", Headers(), b"")
        cookie = request.headers.get("Cookie", "")
        if cookie not in self.cookies:
            return Response(401, "Unauthorized", Headers(), b"")
        self.seen.append(request.headers.get("Origin"))
        return None

    async def handler(self, ws):
        async def talk():
            await asyncio.sleep(0.05)
            for item in self.script:
                await ws.send(item)
                await asyncio.sleep(0.01)

        task = asyncio.create_task(talk())
        try:
            async for message in ws:
                if isinstance(message, bytes):
                    self.mic += 1
                    continue
                data = json.loads(message)
                if data["type"] == "hello":
                    self.hello = data
                elif data["type"] == "played":
                    self.played.append(data)
        finally:
            task.cancel()


async def start(home):
    server = await serve(home.handler, "127.0.0.1", 0, process_request=home.gate)
    port = server.sockets[0].getsockname()[1]
    return server, f"http://127.0.0.1:{port}"


def test_ws_url_follows_the_scheme_and_drops_the_path():
    assert duplex.ws_url("http://192.0.2.20:8787/") == "ws://192.0.2.20:8787/api/voice/duplex"
    assert duplex.ws_url("https://home.example.com/x") == "wss://home.example.com/api/voice/duplex"


def test_pcm_blocks_keep_the_rest_for_the_next_call():
    blocks, rest = duplex.pcm_blocks(b"\x01\x00" * (duplex.BLOCK_SAMPLES + 5))
    assert len(blocks) == 1 and len(rest) == 10
    more, rest = duplex.pcm_blocks(b"\x01\x00" * (duplex.BLOCK_SAMPLES - 5), rest)
    assert len(more) == 1 and rest == b""


def test_hold_keeps_the_newest_blocks():
    async def go():
        q = asyncio.Queue()
        for i in range(5):
            duplex.hold(q, bytes([i]), limit=3)
        return [q.get_nowait() for _ in range(3)]

    assert asyncio.run(go()) == [b"\x02", b"\x03", b"\x04"]


def test_player_tracks_what_was_heard_and_flush_fades():
    clock = [0.0]
    p = DuplexPlayer(clock=lambda: clock[0])
    p.start(3)
    p.push(block(8000) * 5)
    first = p.take()
    p.wrote(first)
    clock[0] = 0.01
    assert p.generation == 3 and 0 < p.position_ms() < 20
    p.flush(40)
    assert p.pending.size <= 640 and p.pending[-1] < p.pending[0]
    p.start(4)
    assert p.pending.size == 0 and p.position_ms() == 0


def test_player_reports_waiting_gap():
    clock = [0.0]
    p = DuplexPlayer(clock=lambda: clock[0])
    p.start(1)
    p.push(block())
    p.wrote(p.take())
    clock[0] = 0.08  # audio ended at 0.02; take found nothing for 60 ms
    assert p.take() is None
    p.push(block())
    p.wrote(p.take())
    assert p.take_gap() == pytest.approx((0.06, "waiting"))
    assert p.take_gap() is None


def test_player_reports_late_gap_when_audio_was_waiting():
    clock = [0.0]
    p = DuplexPlayer(clock=lambda: clock[0])
    p.start(1)
    p.push(block())
    p.wrote(p.take())
    clock[0] = 0.08
    p.push(block())
    chunk = p.take()
    assert chunk is not None
    p.wrote(chunk)
    assert p.take_gap() == pytest.approx((0.06, "late"))


def test_player_does_not_report_normal_pacing_or_first_block_of_new_reply():
    clock = [0.0]
    p = DuplexPlayer(clock=lambda: clock[0])
    p.start(1)
    p.push(block() * 2)
    p.wrote(p.take())
    clock[0] = 0.02
    p.wrote(p.take())
    assert p.take_gap() is None
    clock[0] = 2.0
    p.start(2)
    p.push(block())
    p.wrote(p.take())
    assert p.take_gap() is None


def test_a_conversation_end_to_end():
    async def go():
        script = [
            json.dumps({"type": "state", "value": "listening"}),
            json.dumps({"type": "transcript", "role": "user", "text": " what  time ", "final": True}),
            json.dumps({"type": "transcript", "role": "user", "text": "partial", "final": False}),
            json.dumps({"type": "audio", "generation": 7}),
            block(),
            json.dumps({"type": "cue", "cue": "notice", "bearing_rad": 0.2}),
            json.dumps({"type": "command", "name": "volume", "level": 40}),
            json.dumps({"type": "flush", "fade_ms": 90}),
            json.dumps({"type": "brand_new", "x": 1}),
            json.dumps({"type": "look"}),
            json.dumps({"type": "command", "name": "sleep"}),
        ]
        home = StandInHome(script)
        server, base = await start(home)
        try:
            client = DuplexClient(base, lambda: "good", endpoint="stackchan", device="unit-1")
            mic = asyncio.Queue()
            for _ in range(3):
                duplex.hold(mic, block())
            handler, player = Recorder(), DuplexPlayer()
            reason = await asyncio.wait_for(client.run(mic, handler, player, hello={"woke": "wake_word"}), 5)
            return reason, handler.events, home
        finally:
            server.close()

    reason, events, home = asyncio.run(go())
    assert reason == "sleep"
    assert home.hello == {"type": "hello", "endpoint": "stackchan", "device": "unit-1", "capabilities": [], "woke": "wake_word"}
    assert home.mic == 3 and home.seen[0].startswith("http://127.0.0.1")
    assert events == [
        ("state", "listening"),
        ("user", "what time"),
        ("start", 7),
        ("audio", 640),
        ("cue", "notice"),
        ("command", "volume"),
        ("flush", 90),
        ("other", "brand_new"),
        ("look",),
    ]
    assert home.played and home.played[0]["type"] == "played"


def test_home_closing_the_socket_ends_the_run():
    async def go():
        home = StandInHome([])
        server, base = await start(home)
        try:
            client = DuplexClient(base, lambda: "good", endpoint="x")
            task = asyncio.create_task(client.run(asyncio.Queue(), Recorder(), DuplexPlayer()))
            await asyncio.sleep(0.2)
            server.close(close_connections=True)
            return await asyncio.wait_for(task, 5)
        finally:
            server.close()

    assert asyncio.run(go()) == "closed"


def test_a_404_says_duplex_is_off():
    async def go():
        home = StandInHome(status=404)
        server, base = await start(home)
        try:
            await DuplexClient(base, lambda: "good", endpoint="x").run(asyncio.Queue(), Recorder(), DuplexPlayer())
        finally:
            server.close()

    with pytest.raises(DuplexOff, match="turn it on"):
        asyncio.run(go())


def test_an_expired_sign_in_is_redone_once():
    async def go():
        home = StandInHome([json.dumps({"type": "command", "name": "sleep"})], cookies=("fresh",))
        server, base = await start(home)
        cookies = iter(["stale", "fresh"])
        try:
            reason = await asyncio.wait_for(
                DuplexClient(base, lambda: next(cookies), endpoint="x").run(asyncio.Queue(), Recorder(), DuplexPlayer()), 5
            )
            return reason, home.attempts
        finally:
            server.close()

    assert asyncio.run(go()) == ("sleep", 2)


def test_a_refusal_and_an_unreachable_home_are_faults_with_a_next_step():
    async def refused():
        home = StandInHome(cookies=())
        server, base = await start(home)
        try:
            await DuplexClient(base, lambda: "bad", endpoint="x").run(asyncio.Queue(), Recorder(), DuplexPlayer())
        finally:
            server.close()

    with pytest.raises(DuplexFault, match="pair this bot"):
        asyncio.run(refused())
    with pytest.raises(DuplexFault, match="check that Home is on"):
        asyncio.run(DuplexClient("http://127.0.0.1:9", lambda: "x", endpoint="x").run(asyncio.Queue(), Recorder(), DuplexPlayer()))


# --- hooks for a body with its own leases, traces and watchers --------------------------------------------------------------------


def test_the_address_comes_from_base_source_each_attempt_and_unreachable_calls_back():
    async def go():
        home = StandInHome([json.dumps({"type": "command", "name": "sleep"})])
        server, base = await start(home)
        refreshed = []
        try:
            client = DuplexClient("http://leased.invalid", lambda: "good", endpoint="x", base_source=lambda: base)
            assert await asyncio.wait_for(client.run(asyncio.Queue(), Recorder(), DuplexPlayer()), 5) == "sleep"
            assert client.base == base and home.seen[0].startswith("http://127.0.0.1")
        finally:
            server.close()
        gone = DuplexClient("http://127.0.0.1:9", lambda: "x", endpoint="x", on_unreachable=lambda: refreshed.append(1))
        with pytest.raises(DuplexFault, match="check that Home is on"):
            await gone.run(asyncio.Queue(), Recorder(), DuplexPlayer())
        return refreshed

    assert asyncio.run(go()) == [1]


def test_the_wording_of_a_fault_can_name_the_bots_own_next_step():
    async def go():
        home = StandInHome(status=404)
        server, base = await start(home)
        try:
            client = DuplexClient(base, lambda: "good", endpoint="x", off_hint="say the wake word again")
            await client.run(asyncio.Queue(), Recorder(), DuplexPlayer())
        finally:
            server.close()

    with pytest.raises(duplex.DuplexOff, match="say the wake word again"):
        asyncio.run(go())


def test_extra_tasks_run_beside_the_session_and_one_that_ends_ends_the_run():
    async def go():
        home = StandInHome()
        server, base = await start(home)
        seen = []

        async def watcher(socket):
            seen.append("started")
            await asyncio.sleep(0.1)
            return "idle"

        try:
            client = DuplexClient(base, lambda: "good", endpoint="x")
            return await asyncio.wait_for(client.run(asyncio.Queue(), Recorder(), DuplexPlayer(), tasks=[watcher]), 5), seen
        finally:
            server.close()

    assert asyncio.run(go()) == ("idle", ["started"])


def test_handlers_may_be_async_and_the_first_block_and_open_hooks_fire():
    async def go():
        home = StandInHome(
            [
                json.dumps({"type": "trace", "id": "t1"}),
                json.dumps({"type": "state", "value": "thinking"}),
                json.dumps({"type": "command", "name": "sleep"}),
            ]
        )
        server, base = await start(home)
        events = []

        class Async(DuplexHandler):
            async def other(self, kind, payload):
                await asyncio.sleep(0)
                events.append(("other", kind))

            async def state(self, value):
                await asyncio.sleep(0)
                events.append(("state", value))

        async def opened():
            await asyncio.sleep(0)
            events.append("open")

        try:
            mic = asyncio.Queue()
            duplex.hold(mic, block())
            client = DuplexClient(base, lambda: "good", endpoint="x")
            reason = await asyncio.wait_for(
                client.run(mic, Async(), DuplexPlayer(), on_open=opened, on_first_block=lambda: events.append("first")), 5
            )
            return reason, events
        finally:
            server.close()

    reason, events = asyncio.run(go())
    assert reason == "sleep"
    assert events[0] == "open" and "first" in events
    assert ("other", "trace") in events and ("state", "thinking") in events


def test_a_mood_cue_wire_message_names_one_known_mood_and_an_unknown_name_is_dropped():
    from maipai_bot_host.speech import duplex_wire

    assert duplex_wire.mood_cue("happy") == {"type": "cue", "cue": "mood", "mood": "happy"}
    assert duplex_wire.parse_mood_cue(duplex_wire.mood_cue("happy")) == "happy"
    assert duplex_wire.parse_mood_cue({"type": "cue", "cue": "mood", "mood": "furious"}) is None
    assert duplex_wire.parse_mood_cue({"type": "cue", "cue": "notice", "mood": "happy"}) is None
    assert duplex_wire.parse_mood_cue({"type": "cue", "cue": "mood"}) is None


def test_the_shared_client_hands_a_known_mood_to_the_handler_and_other_cues_stay_cues():
    import asyncio

    from maipai_bot_host.speech.duplex import DuplexClient

    seen = []

    class Handler:
        def cue(self, payload):
            seen.append(("cue", payload["cue"]))

        def mood(self, mood):
            seen.append(("mood", mood))

    class Socket:
        def __init__(self, frames):
            self.frames = frames

        def __aiter__(self):
            return self._go()

        async def _go(self):
            for frame in self.frames:
                yield frame

    frames = [
        json.dumps({"type": "cue", "cue": "mood", "mood": "happy"}),
        json.dumps({"type": "cue", "cue": "mood", "mood": "furious"}),
        json.dumps({"type": "cue", "cue": "notice"}),
    ]
    asyncio.run(DuplexClient._listen(Socket(frames), Handler()))
    assert seen == [("mood", "happy"), ("cue", "notice")]


def test_a_handler_with_no_mood_method_ignores_a_mood_cue():
    import asyncio

    from maipai_bot_host.speech.duplex import DuplexClient

    class Old:
        def cue(self, payload):
            raise AssertionError("a mood is not a plain cue")

    class Socket:
        def __aiter__(self):
            return self._go()

        async def _go(self):
            yield json.dumps({"type": "cue", "cue": "mood", "mood": "happy"})

    asyncio.run(DuplexClient._listen(Socket(), Old()))


def test_the_mood_names_equal_the_spec_vocabulary():
    from pathlib import Path

    from maipai_bot_host.reply_tags import MOODS

    spec = json.loads((Path(__file__).parents[2] / "spec" / "vocab" / "reply-moods.json").read_text())["moods"]
    assert list(MOODS) == spec and len(set(spec)) == len(spec)


def test_the_hello_carries_the_declared_capabilities_as_a_sorted_list_of_names(monkeypatch):
    monkeypatch.setattr(duplex, "declared_capabilities", lambda: frozenset({"reply_mood", "camera"}))

    async def go():
        home = StandInHome([json.dumps({"type": "command", "name": "sleep"})])
        server, base = await start(home)
        try:
            client = DuplexClient(base, lambda: "good", endpoint="stackchan", device="unit-1")
            mic = asyncio.Queue()
            duplex.hold(mic, block())
            await asyncio.wait_for(client.run(mic, Recorder(), DuplexPlayer()), 5)
            return home
        finally:
            server.close()

    assert asyncio.run(go()).hello["capabilities"] == ["camera", "reply_mood"]


def test_the_shared_client_hands_a_reply_window_to_the_handler_and_an_old_handler_ignores_it():
    import asyncio

    from maipai_bot_host.speech import duplex_wire
    from maipai_bot_host.speech.duplex import DuplexClient

    seen = []

    class Handler:
        def reply_window(self, seconds):
            seen.append(seconds)

        def other(self, kind, payload):
            seen.append(("other", kind))

    class Old:
        def other(self, kind, payload):
            seen.append(("old", kind))

    class Socket:
        def __init__(self, frames):
            self.frames = frames

        def __aiter__(self):
            return self._go()

        async def _go(self):
            for frame in self.frames:
                yield frame

    frames = [json.dumps(duplex_wire.reply_window(15)), json.dumps({"type": "listen", "reason": "reply_expected", "seconds": "soon"})]
    asyncio.run(DuplexClient._listen(Socket(frames), Handler()))
    asyncio.run(DuplexClient._listen(Socket(frames), Old()))
    assert seen == [15.0]


def test_the_shared_client_hands_the_floor_and_the_quiet_wake_wait_to_the_handler_and_an_old_handler_ignores_them():
    import asyncio

    from maipai_bot_host.speech import duplex_wire
    from maipai_bot_host.speech.duplex import DuplexClient

    seen = []

    class Handler:
        def floor(self, is_open, seconds, reason):
            seen.append((is_open, seconds, reason))

        def quiet_wake_wait(self, seconds):
            seen.append(("wait", seconds))

        def other(self, kind, payload):
            seen.append(("other", kind))

    class Old:
        def other(self, kind, payload):
            seen.append(("old", kind))

    class Socket:
        def __init__(self, frames):
            self.frames = frames

        def __aiter__(self):
            return self._go()

        async def _go(self):
            for frame in self.frames:
                yield frame

    frames = [
        json.dumps(duplex_wire.floor_closed("closed", quiet_wake_wait_s=9)),
        json.dumps(duplex_wire.floor_open(12)),
        json.dumps({"type": "floor", "open": True}),
        json.dumps(duplex_wire.floor_closed("quiet")),
    ]
    asyncio.run(DuplexClient._listen(Socket(frames), Handler()))
    asyncio.run(DuplexClient._listen(Socket(frames), Old()))
    assert seen == [("wait", 9.0), (False, None, "closed"), (True, 12.0, None), (False, None, "quiet")]
