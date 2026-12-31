"""The local two-way voice server: the real DuplexClient against it, a recorded Home turn against the client, turn-taking,
and a hostile peer. Real websockets on the loopback address; only the three body seams are fakes."""

import asyncio
import base64
import json
import logging
import os
import pathlib
import threading

import pytest
from websockets.asyncio.client import connect
from websockets.asyncio.server import serve

from maipai_bot_host.speech import duplex
from maipai_bot_host.speech import duplex_server as ds
from maipai_bot_host.speech import duplex_wire as wire
from maipai_bot_host.speech.duplex import DuplexClient

FIXTURE = json.loads((pathlib.Path(__file__).parent / "fixtures" / "home_duplex_conversation.json").read_text())
LOUD = (3000).to_bytes(2, "little", signed=True) * duplex.BLOCK_SAMPLES
QUIET = bytes(duplex.BLOCK_SAMPLES * 2)
BLOCK = b"\x10\x00" * duplex.BLOCK_SAMPLES


class Scripted:
    """A Transcriber whose events the test hands in: the next pushed block returns what was queued."""

    def __init__(self):
        self.queue = []
        self.pushed = 0

    async def push(self, block):
        self.pushed += 1
        out, self.queue = self.queue, []
        return out


class Body:
    def __init__(self, blocks=5, reply_chunks=("Hello there.", "How are you?"), take_turns=False, endless=False):
        self.tr = Scripted()
        self.blocks = blocks
        self.chunks = reply_chunks
        self.endless = endless
        self.asked = []
        self.spoken = []
        self.reply_closed = threading.Event()
        self.turns = take_turns

    async def reply(self, text, history, context):
        self.asked.append((text, list(history)))
        try:
            for chunk in self.chunks:
                yield chunk
                await asyncio.sleep(0.02)
            while self.endless:
                yield "more and more words."
                await asyncio.sleep(0.01)
        finally:
            self.reply_closed.set()

    async def speak(self, text):
        self.spoken.append(text)
        for _ in range(self.blocks):
            yield BLOCK
            await asyncio.sleep(0.005)

    def seams(self, **extra):
        return ds.Seams(lambda: self.tr, self.reply, self.speak, take_turns=lambda: self.turns, **extra)


async def started(body, **opts):
    server = ds.DuplexServer(body.seams(), **opts)
    await server.start()
    return server


def link(server, **kw):
    """A raw client with the server's own secret, the way the bot's in-process client has it."""
    return connect(url(server), additional_headers={"Cookie": server.cookie}, **kw)


def url(server):
    return duplex.ws_url(server.base)


async def say(ws, body, *events):
    body.tr.queue = [ds.TranscriptEvent(*e) for e in events]
    await ws.send(BLOCK)


async def read_until(ws, predicate, timeout=3.0):
    seen = []
    async with asyncio.timeout(timeout):
        while True:
            m = await ws.recv()
            item = m if isinstance(m, bytes) else json.loads(m)
            seen.append(item)
            if predicate(item, seen):
                return seen


def types(seen):
    return [m["type"] if isinstance(m, dict) else "pcm" for m in seen]


class Recorder(duplex.DuplexHandler):
    def __init__(self):
        self.events = []
        self.playing = False

    def audio_start(self, g):
        self.events.append(("start", g))

    def audio(self, pcm):
        self.events.append(("audio", len(pcm)))

    def flush(self, fade):
        self.events.append(("flush", fade))

    def state(self, v):
        self.events.append(("state", v))

    def transcript(self, role, text):
        self.events.append((role, text))

    def command(self, p):
        self.events.append(("command", p["name"]))

    def cue(self, p):
        self.events.append(("cue", p.get("cue")))

    def look(self):
        self.events.append(("look",))

    def other(self, kind, p):
        self.events.append(("other", kind))

    def drained(self):
        return True


class Pos:
    generation = 0

    def position_ms(self):
        return 0.0


# 1. the contract: the real client against this server
def test_real_client_holds_a_conversation_with_the_local_server():
    async def go():
        body = Body()
        server = await started(body)
        handler, mic = Recorder(), asyncio.Queue()
        client = DuplexClient(server.base, lambda: server.cookie, endpoint="reachy", device="d1")
        run = asyncio.create_task(client.run(mic, handler, Pos()))
        await asyncio.sleep(0.1)
        body.tr.queue = [
            ds.TranscriptEvent("speechStart"),
            ds.TranscriptEvent("speechEnd"),
            ds.TranscriptEvent("final", "what is the time please"),
        ]
        await mic.put(BLOCK)
        await asyncio.sleep(0.8)
        run.cancel()
        await asyncio.gather(run, return_exceptions=True)
        await server.stop()
        return body, handler.events

    body, events = asyncio.run(go())
    assert body.asked[0][0] == "what is the time please"
    assert ("user", "what is the time please") in events and ("start", 1) in events
    assert [e for e in events if e[0] == "state"][:2] == [("state", "thinking"), ("state", "speaking")]
    assert sum(1 for e in events if e[0] == "audio") >= 10 and events[-1] == ("state", "listening")
    assert body.spoken == ["Hello there.", "How are you?"]


# 2. a recorded Home turn against the client: the client reads Home's wire the same way
def test_client_reads_a_recorded_home_turn_and_ignores_future_types():
    async def go():
        async def home(ws):
            for item in FIXTURE["script"]:
                if "pcm_blocks" in item:
                    for _ in range(item["pcm_blocks"]):
                        await ws.send(BLOCK)
                else:
                    await ws.send(json.dumps(item))
                await asyncio.sleep(0.005)
            await asyncio.sleep(0.3)

        srv = await serve(home, "127.0.0.1", 0)
        base = f"http://127.0.0.1:{srv.sockets[0].getsockname()[1]}"
        handler = Recorder()
        client = DuplexClient(base, lambda: "c", endpoint="reachy")
        await asyncio.wait_for(client.run(asyncio.Queue(), handler, Pos()), 2)
        srv.close()
        return handler.events

    events = asyncio.run(go())
    assert [list(e) for e in events] == FIXTURE["expect"]


def test_every_message_the_server_sends_is_in_the_shared_wire_table():
    async def go():
        body = Body(take_turns=False)
        server = await started(body)
        async with link(server) as ws:
            await say(ws, body, ("speechStart",), ("final", "tell me a long story please"))
            seen = await read_until(ws, lambda m, s: m == {"type": "state", "value": "listening"} and "audio" in types(s), 3)
        await server.stop()
        return seen

    for m in asyncio.run(go()):
        if isinstance(m, dict):
            assert m["type"] in wire.HOME_TO_ROBOT
            assert all(k in m for k in wire.HOME_TO_ROBOT[m["type"]])


# 3. barge-in
def test_a_long_remark_over_a_reply_cuts_it_and_starts_a_new_turn():
    async def go():
        body = Body(blocks=200, reply_chunks=("A very long first sentence.",))
        server = await started(body)
        async with link(server) as ws:
            await say(ws, body, ("speechStart",), ("final", "tell me about the weather today"))
            await read_until(ws, lambda m, s: m == {"type": "state", "value": "speaking"})
            await asyncio.sleep(0.8)  # the reply has been heard, so it cannot fold into the next remark
            await say(ws, body, ("speechStart",))
            await asyncio.sleep(0.9)  # a person speaking for under 0.8 s over a reply is a noise, not a turn
            await say(ws, body, ("speechEnd",), ("final", "no actually tell me a joke"))
            seen = await read_until(ws, lambda m, s: isinstance(m, dict) and m.get("type") == "audio" and m["generation"] == 2)
        await server.stop()
        return body, seen

    body, seen = asyncio.run(go())
    assert any(isinstance(m, dict) and m["type"] == "flush" and m["generation"] == 1 for m in seen)
    assert [t for t, _ in body.asked] == ["tell me about the weather today", "no actually tell me a joke"]


def test_talking_over_a_reply_pauses_it_and_a_short_filler_lets_it_go_on():
    async def go():
        body = Body(blocks=60, reply_chunks=("One long sentence.",))
        server = await started(body)
        async with link(server) as ws:
            await say(ws, body, ("speechStart",), ("final", "tell me about the weather today"))
            await read_until(ws, lambda m, s: m == {"type": "state", "value": "speaking"})
            await say(ws, body, ("speechStart",), ("speechEnd",), ("final", "mm hm"))
            seen = await read_until(ws, lambda m, s: m == {"type": "transcript", "role": "user", "text": "mm hm", "final": True})
            more = await read_until(ws, lambda m, s: m == b"" or isinstance(m, bytes), 2)
        await server.stop()
        return body, seen + more

    body, seen = asyncio.run(go())
    assert len(body.asked) == 1 and not any(isinstance(m, dict) and m["type"] == "flush" for m in seen)


def test_a_stop_word_cuts_the_reply_and_starts_no_turn():
    async def go():
        body = Body(blocks=60, reply_chunks=("One long sentence.",))
        server = await started(body)
        async with link(server) as ws:
            await say(ws, body, ("speechStart",), ("final", "tell me about the weather today"))
            await read_until(ws, lambda m, s: m == {"type": "state", "value": "speaking"})
            await say(ws, body, ("speechStart",), ("speechEnd",), ("final", "Stop."))
            seen = await read_until(ws, lambda m, s: isinstance(m, dict) and m["type"] == "flush")
            await asyncio.sleep(0.3)
        await server.stop()
        return body, seen

    body, seen = asyncio.run(go())
    assert len(body.asked) == 1 and any(
        m == {"type": "transcript", "role": "user", "text": "Stop.", "final": True} for m in seen if isinstance(m, dict)
    )


# 4. handled
def test_handled_drops_the_reply_and_says_the_bots_line():
    async def go():
        body = Body(blocks=60, reply_chunks=("One long sentence.",))
        server = await started(body)
        async with link(server) as ws:
            await say(ws, body, ("speechStart",), ("final", "turn the brightness up please"))
            await read_until(ws, lambda m, s: m == {"type": "state", "value": "speaking"})
            await ws.send(json.dumps({"type": "handled", "say": "Brightness is up."}))
            seen = await read_until(ws, lambda m, s: isinstance(m, dict) and m.get("type") == "audio" and m["generation"] == 2)
            await asyncio.sleep(0.1)
        await server.stop()
        return body, seen

    body, seen = asyncio.run(go())
    assert any(isinstance(m, dict) and m["type"] == "flush" for m in seen)
    assert body.spoken[-1] == "Brightness is up." and len(body.asked) == 1


def test_handled_with_no_line_only_cuts():
    async def go():
        body = Body(blocks=60, reply_chunks=("One long sentence.",))
        server = await started(body)
        async with link(server) as ws:
            await say(ws, body, ("speechStart",), ("final", "set an alarm for seven please"))
            await read_until(ws, lambda m, s: m == {"type": "state", "value": "speaking"})
            await ws.send(json.dumps({"type": "handled"}))
            seen = await read_until(ws, lambda m, s: m == {"type": "state", "value": "listening"})
        await server.stop()
        return body, seen

    body, seen = asyncio.run(go())
    assert "flush" in types(seen) and body.spoken == ["One long sentence."]


# 5. take turns
def test_take_turns_listens_to_nothing_while_a_reply_is_active():
    async def go():
        body = Body(blocks=60, reply_chunks=("One long sentence.",), take_turns=True)
        server = await started(body)
        async with link(server) as ws:
            await say(ws, body, ("speechStart",), ("final", "tell me about the weather today"))
            await read_until(ws, lambda m, s: m == {"type": "state", "value": "speaking"})
            before = body.tr.pushed
            await say(ws, body, ("speechStart",), ("final", "no actually tell me a joke now"))
            await asyncio.sleep(0.15)
            after = body.tr.pushed
        await server.stop()
        return body, before, after

    body, before, after = asyncio.run(go())
    assert before == after and len(body.asked) == 1


# 6. disconnect mid turn: no traceback, the reply is closed, the session is gone
def test_disconnect_mid_turn_leaves_no_traceback_and_closes_the_reply(caplog):
    async def go():
        loop_errors = []
        asyncio.get_running_loop().set_exception_handler(lambda loop, ctx: loop_errors.append(ctx))
        body = Body(blocks=60, endless=True)
        server = await started(body)
        ws = await link(server)
        await say(ws, body, ("speechStart",), ("final", "tell me about the weather today"))
        await read_until(ws, lambda m, s: m == {"type": "state", "value": "speaking"})
        await ws.close()
        await asyncio.sleep(0.3)
        left = len(server.sessions)
        await server.stop()
        return body, left, loop_errors

    with caplog.at_level(logging.WARNING):
        body, left, loop_errors = asyncio.run(go())
    assert left == 0 and body.reply_closed.is_set() and not loop_errors
    assert not [r for r in caplog.records if r.exc_info]


# 7. hostile peer
def test_bad_frames_are_ignored_and_an_oversize_frame_closes_only_that_socket():
    async def go():
        body = Body()
        server = await started(body)
        async with link(server) as ws:
            for junk in ["", "{", "[]", "null", '{"type":"played"}', '{"type":"direction","rad":99}', json.dumps({"type": "x" * 5000})]:
                await ws.send(junk)
            await ws.send(b"\x01")  # half a sample, never a whole block
            await say(ws, body, ("speechStart",), ("final", "tell me about the weather today"))
            await read_until(ws, lambda m, s: m == {"type": "state", "value": "speaking"})
        async with link(server) as big:
            await big.send(b"\x00" * (ds.FRAME_MAX_BYTES + 1))
            with pytest.raises(Exception):
                async with asyncio.timeout(2):
                    while True:
                        await big.recv()
            code = big.close_code
        async with link(server) as ok:  # the server is still up
            await ok.send(BLOCK)
        await server.stop()
        return code

    assert asyncio.run(go()) == 1009


def test_wrong_cookie_wrong_path_and_a_full_house_are_refused():
    async def go():
        body = Body()
        server = await started(body, cookie="secret", max_sessions=1)
        codes = []
        for target, cookie in [(url(server), "nope"), (url(server).replace("duplex", "other"), "secret")]:
            try:
                async with connect(target, additional_headers={"Cookie": cookie}):
                    codes.append(0)
            except Exception as exc:
                codes.append(exc.response.status_code)
        async with connect(url(server), additional_headers={"Cookie": "secret"}):
            try:
                async with connect(url(server), additional_headers={"Cookie": "secret"}):
                    codes.append(0)
            except Exception as exc:
                codes.append(exc.response.status_code)
        await server.stop()
        return codes

    assert asyncio.run(go()) == [401, 404, 503]


def test_a_client_that_never_reads_is_dropped_with_bounded_threads_and_memory():
    async def go():
        body = Body(blocks=2000, reply_chunks=("x" * 10,))  # a stream far bigger than any socket buffer
        server = await started(body, ping_s=0.3)
        threads = threading.active_count()
        ws = await link(server, max_size=None)
        await say(ws, body, ("speechStart",), ("final", "tell me about the weather today"))
        # never read again: the transport buffers fill and the server closes the conversation
        async with asyncio.timeout(10):
            while server.sessions:
                await asyncio.sleep(0.1)
        biggest = threads
        await server.stop()
        return threading.active_count() - biggest

    ds.SEND_TIMEOUT_S, saved = 0.5, ds.SEND_TIMEOUT_S
    try:
        assert asyncio.run(go()) <= 2
    finally:
        ds.SEND_TIMEOUT_S = saved


def test_reply_audio_is_capped():
    async def go():
        body = Body(blocks=100_000)
        server = await started(body)
        async with link(server) as ws:
            await say(ws, body, ("speechStart",), ("final", "tell me about the weather today"))
            await read_until(ws, lambda m, s: m == {"type": "state", "value": "speaking"})
            session = next(iter(server.sessions))
            await asyncio.sleep(1.0)
            size = len(session.stream)
        await server.stop()
        return size

    assert asyncio.run(go()) <= ds.REPLY_MAX_MS * wire.BYTES_PER_MS


# the energy gate and sleep
def test_utterance_transcriber_finds_an_utterance_and_calls_transcribe_once():
    async def go():
        calls = []
        t = ds.UtteranceTranscriber(lambda audio: calls.append(len(audio)) or "hello robot", hangover_ms=100)
        events = []
        for b in [QUIET] * 3 + [LOUD] * 10 + [QUIET] * 8:
            events += await t.push(b)
        return calls, events

    calls, events = asyncio.run(go())
    assert len(calls) == 1 and [e.kind for e in events] == ["speechStart", "speechEnd", "final"] and events[-1].text == "hello robot"


def test_sleep_request_says_goodbye_then_sends_sleep_after_it_played():
    async def go():
        body = Body(blocks=3, reply_chunks=())
        server = ds.DuplexServer(
            ds.Seams(lambda: body.tr, body.reply, body.speak, sleep_after_goodbye=True, sleep_names=lambda: ["reachy"])
        )
        await server.start()
        async with link(server) as ws:
            await say(ws, body, ("speechStart",))
            await asyncio.sleep(0.4)
            await say(ws, body, ("speechEnd",), ("final", "Reachy, go to sleep"))
            seen = await read_until(ws, lambda m, s: isinstance(m, dict) and m.get("type") == "audio")
            await asyncio.sleep(0.3)
            await ws.send(json.dumps({"type": "played", "generation": 1, "ms": 60}))
            seen += await read_until(ws, lambda m, s: m == {"type": "command", "name": "sleep"})
        await server.stop()
        return body

    assert asyncio.run(go()).spoken == [ds.SLEEP_GOODBYE]


def test_a_non_loopback_address_always_has_a_secret():
    assert ds.DuplexServer(Body().seams(), host="0.0.0.0").cookie


# --- network review fixes
async def http_status(server, host_header, origin=None, cookie=True):
    reader, writer = await asyncio.open_connection(server.host, server.port)
    lines = [
        f"GET {wire.DUPLEX_PATH} HTTP/1.1",
        f"Host: {host_header}",
        "Upgrade: websocket",
        "Connection: Upgrade",
        f"Sec-WebSocket-Key: {base64.b64encode(os.urandom(16)).decode()}",
        "Sec-WebSocket-Version: 13",
    ]
    if origin:
        lines.append(f"Origin: {origin}")
    if cookie:
        lines.append(f"Cookie: {server.cookie}")
    writer.write(("\r\n".join(lines) + "\r\n\r\n").encode())
    status = (await asyncio.wait_for(reader.readline(), 2)).decode().split()[1]
    writer.close()
    return int(status)


def test_a_web_page_cannot_reach_the_socket_by_origin_or_by_a_rebound_host():
    async def go():
        server = await started(Body())
        own = f"127.0.0.1:{server.port}"
        out = [
            await http_status(server, own, origin="http://evil.example"),
            await http_status(server, f"evil.example:{server.port}"),
            await http_status(server, own, origin=server.base),
            await http_status(server, own),
            await http_status(server, f"localhost:{server.port}"),
            await http_status(server, "127.0.0.1:1"),
        ]
        await server.stop()
        return out

    assert asyncio.run(go()) == [403, 403, 101, 101, 101, 403]


def test_a_listed_origin_is_allowed_and_a_secret_is_made_by_default():
    async def go():
        server = ds.DuplexServer(Body().seams(), allowed_origins=("http://app.example",))
        await server.start()
        ok = await http_status(server, f"127.0.0.1:{server.port}", origin="http://app.example")
        bare = None
        try:
            async with connect(url(server)):
                bare = 0
        except Exception as exc:
            bare = exc.response.status_code
        await server.stop()
        return ok, bare, len(server.cookie)

    ok, bare, size = asyncio.run(go())
    assert (ok, bare) == (101, 401) and size >= 24


def test_no_secret_is_only_by_an_explicit_unsafe_opt_out():
    async def go():
        server = ds.DuplexServer(Body().seams(), insecure_no_cookie=True)
        await server.start()
        async with connect(url(server)) as ws:
            await ws.send(BLOCK)
        await server.stop()

    asyncio.run(go())
    with pytest.raises(ValueError):
        ds.DuplexServer(Body().seams(), host="0.0.0.0", insecure_no_cookie=True)


def test_an_empty_secret_is_refused_on_any_address():
    for host in ("127.0.0.1", "0.0.0.0"):
        with pytest.raises(ValueError):
            ds.DuplexServer(Body().seams(), host=host, cookie="")


def test_the_secret_is_compared_in_constant_time(monkeypatch):
    calls = []
    real = ds.hmac.compare_digest
    monkeypatch.setattr(ds.hmac, "compare_digest", lambda a, b: calls.append(1) or real(a, b))

    async def go():
        server = await started(Body())
        await http_status(server, f"127.0.0.1:{server.port}")
        await server.stop()

    asyncio.run(go())
    assert calls


def test_idle_connections_are_closed_and_a_stale_one_gives_way_to_a_new_one():
    async def go():
        body = Body()
        server = await started(body, max_sessions=1, idle_s=0.6, stale_s=0.2)
        old = await link(server)
        await asyncio.sleep(0.4)  # no audio for longer than stale_s
        async with link(server) as fresh:  # the same slot goes to the newer connection
            await fresh.send(BLOCK)
            await asyncio.sleep(0.1)
            replaced = len(server.sessions)
        await old.wait_closed()
        async with asyncio.timeout(3):
            while server.sessions:
                await asyncio.sleep(0.05)  # an idle fresh one is closed too
        await server.stop()
        return replaced

    assert asyncio.run(go()) == 1


def test_a_second_connection_from_the_same_bot_replaces_the_first():
    async def go():
        server = await started(Body(), max_sessions=2)
        async with link(server) as a:
            await a.send(json.dumps({"type": "hello", "endpoint": "reachy", "device": "bot1"}))
            await asyncio.sleep(0.1)
            async with link(server) as b:
                await b.send(json.dumps({"type": "hello", "endpoint": "reachy", "device": "bot1"}))
                await asyncio.wait_for(a.wait_closed(), 2)
                alive = len(server.sessions)
        await server.stop()
        return alive

    assert asyncio.run(go()) == 1


def test_each_connection_gets_its_own_transcriber():
    async def go():
        made = []

        def factory():
            made.append(ds.UtteranceTranscriber(lambda audio: "x"))
            return made[-1]

        body = Body()
        server = ds.DuplexServer(ds.Seams(factory, body.reply, body.speak))
        await server.start()
        async with link(server) as a, link(server) as b:
            await a.send(BLOCK)
            await b.send(BLOCK)
            await asyncio.sleep(0.1)
        await server.stop()
        return made

    made = asyncio.run(go())
    assert len(made) == 2 and made[0] is not made[1]


def test_a_blocking_sync_reply_does_not_stall_the_event_loop():
    import time

    async def go():
        def slow(text, history, context):
            for chunk in ("one.", "two."):
                time.sleep(0.4)
                yield chunk

        body = Body()
        server = ds.DuplexServer(ds.Seams(lambda: body.tr, slow, body.speak))
        await server.start()
        gaps, last = [], [None]

        async def beat():
            while True:
                now = asyncio.get_running_loop().time()
                if last[0] is not None:
                    gaps.append(now - last[0])
                last[0] = now
                await asyncio.sleep(0.02)

        beater = asyncio.create_task(beat())
        async with link(server) as ws:
            await say(ws, body, ("speechStart",), ("final", "tell me about the weather today"))
            await read_until(ws, lambda m, s: m == {"type": "state", "value": "speaking"})
            await asyncio.sleep(0.6)
        beater.cancel()
        await server.stop()
        return max(gaps)

    assert asyncio.run(go()) < 0.2


def test_a_raising_seam_is_logged_and_the_session_goes_on(caplog):
    async def go():
        body = Body()

        def boom():
            raise RuntimeError("seam broke")

        server = ds.DuplexServer(
            ds.Seams(
                lambda: body.tr, body.reply, body.speak, take_turns=boom, unheard_line=boom, sleep_names=boom, sleep_after_goodbye=True
            )
        )
        await server.start()
        async with link(server) as ws:
            await say(ws, body, ("speechStart",), ("speechEnd",), ("final", "tell me about the weather today"))
            await read_until(ws, lambda m, s: m == {"type": "state", "value": "speaking"})
            await say(ws, body, ("unheard",))
            await asyncio.sleep(0.1)
            await ws.send(BLOCK)
        await server.stop()
        return body

    with caplog.at_level(logging.WARNING):
        body = asyncio.run(go())
    assert len(body.asked) == 1 and any("boom" in r.getMessage() for r in caplog.records)


def test_localhost_binds_one_address_and_reports_its_port():
    async def go():
        server = await started(Body(), host="localhost")
        status = await http_status(server, f"localhost:{server.port}")
        await server.stop()
        return server.host, status

    assert asyncio.run(go()) == ("127.0.0.1", 101)


# --- second review fixes
def test_the_own_origin_matches_every_loopback_name_the_host_check_accepts():
    async def go():
        server = await started(Body())
        out = [
            await http_status(server, f"localhost:{server.port}", origin=f"http://localhost:{server.port}"),
            await http_status(server, f"127.0.0.1:{server.port}", origin=f"http://[::1]:{server.port}"),
        ]
        await server.stop()
        return out

    assert asyncio.run(go()) == [101, 101]
    assert ds.DuplexServer(Body().seams(), host="::1", port=5).base == "http://[::1]:5"


def test_a_session_closed_while_transcribing_never_calls_the_model():
    async def go():
        body = Body()
        gate = asyncio.Event()

        class Slow:
            async def push(self, block):
                await gate.wait()
                return [ds.TranscriptEvent("final", "tell me about the weather today")]

        server = ds.DuplexServer(ds.Seams(lambda: Slow(), body.reply, body.speak))
        await server.start()
        ws = await link(server)
        await ws.send(BLOCK)
        await asyncio.sleep(0.1)
        session = next(iter(server.sessions))
        session.closed = True  # the session is being dropped while the engine still works
        gate.set()
        await asyncio.sleep(0.2)
        await ws.close()
        await server.stop()
        return body

    assert asyncio.run(go()).asked == []


def test_logs_name_the_failing_seam_but_never_carry_the_exception_text(caplog):
    async def go():
        body = Body()

        def boom():
            raise RuntimeError("private words said at the table")

        server = ds.DuplexServer(ds.Seams(lambda: body.tr, body.reply, body.speak, take_turns=boom))
        await server.start()
        async with link(server) as ws:
            await ws.send(BLOCK)
            await asyncio.sleep(0.1)
        await server.stop()

    with caplog.at_level(logging.WARNING):
        asyncio.run(go())
    assert any("boom" in r.getMessage() and "RuntimeError" in r.getMessage() for r in caplog.records)
    assert not any("private words" in r.getMessage() for r in caplog.records)


def test_a_failing_tick_is_logged_at_a_limited_rate(caplog):
    async def go():
        body = Body()
        server = await started(body)
        async with link(server):
            session = next(iter(server.sessions))

            async def bad():
                raise RuntimeError("x")

            session.tick = bad
            await asyncio.sleep(0.5)
        await server.stop()

    with caplog.at_level(logging.WARNING):
        asyncio.run(go())
    assert len([r for r in caplog.records if "tick failed" in r.getMessage()]) <= 2


def test_two_gates_in_a_row_cannot_both_take_the_last_slot():
    from websockets.datastructures import Headers
    from websockets.http11 import Request

    async def go():
        server = ds.DuplexServer(Body().seams(), max_sessions=1)
        server.port = 4000

        def ask():
            headers = Headers([("Host", "127.0.0.1:4000"), ("Cookie", server.cookie)])
            return server._gate(None, Request(wire.DUPLEX_PATH, headers))

        return ask(), ask()

    first, second = asyncio.run(go())
    assert first is None and second.status_code == 503


def test_a_repeated_header_is_refused_with_400():
    async def go():
        server = await started(Body())
        reader, writer = await asyncio.open_connection(server.host, server.port)
        writer.write(
            (
                f"GET {wire.DUPLEX_PATH} HTTP/1.1\r\nHost: 127.0.0.1:{server.port}\r\nHost: evil.example\r\n"
                f"Upgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {base64.b64encode(os.urandom(16)).decode()}\r\n"
                f"Sec-WebSocket-Version: 13\r\nCookie: {server.cookie}\r\nCookie: {server.cookie}\r\n\r\n"
            ).encode()
        )
        status = int((await asyncio.wait_for(reader.readline(), 2)).decode().split()[1])
        writer.close()
        await server.stop()
        return status

    assert asyncio.run(go()) in (400, 403)


def test_plan_p37_the_replys_own_words_do_not_stop_it():
    """The speaker leaks into the microphone: what comes back is the reply's own words, partial then final."""

    async def go():
        body = Body(reply_chunks=("The museum opens at nine tomorrow morning.",), endless=True)
        server = await started(body)
        try:
            async with link(server) as ws:
                await say(ws, body, ds.TranscriptEvent("final", "when does it open"))
                await read_until(ws, lambda m, _: isinstance(m, bytes))
                await say(ws, body, ds.TranscriptEvent("speechStart"), ds.TranscriptEvent("partial", "museum opens at nine"))
                await asyncio.sleep(ds.TALK_OVER_S + 0.3)
                await say(ws, body, ds.TranscriptEvent("speechEnd"), ds.TranscriptEvent("final", "museum opens at nine tomorrow"))
                await asyncio.sleep(0.3)
                session = next(iter(server.sessions))
                assert session.gen == 1 and session.playing_or_generating() and not session.paused
                assert len(body.asked) == 1
                await say(ws, body, ds.TranscriptEvent("speechStart"))
                await asyncio.sleep(ds.SHORT_SPEECH_S + 0.2)
                await say(ws, body, ds.TranscriptEvent("speechEnd"), ds.TranscriptEvent("final", "what about the library"))
                await asyncio.sleep(0.3)
                assert len(body.asked) == 2
        finally:
            await server.stop()

    asyncio.run(go())
