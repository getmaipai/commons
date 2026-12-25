"""The optional channel settings a bot with a slightly different Home link uses (all off by default)."""

from __future__ import annotations

import json
import threading

from maipai_bot_host.link.channel import CommandChannel


class _Ws:
    def __init__(self, messages, stop):
        self.messages, self.sent, self.stop = [json.dumps(m) for m in messages], [], stop

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def recv(self, timeout):
        if self.messages:
            return self.messages.pop(0)
        self.stop.set()
        raise TimeoutError

    def send(self, data):
        self.sent.append(json.loads(data))


def _cmd(kind="offer", id_="1:0:abcdef:u", payload=None):
    return {"type": "device-command", "id": id_, "kind": kind, "payload": payload or {}}


def _run(messages, **options):
    stop, seen = threading.Event(), {}
    ws = _Ws(messages, stop)

    def connect(url, **kw):
        seen.update(url=url, **kw)
        return ws

    CommandChannel("https://192.0.2.20", "abc", connector=connect, **options).run(stop)
    return ws, seen


def test_default_handler_takes_every_kind_without_a_handler_and_ack_fields_shape_the_ack():
    got = []

    def default(kind, payload):
        got.append((kind, payload))
        return {"result": "said", "self_voice": True, "extra": "dropped"}

    def fields(result):
        return {"result": result["result"], "self_voice": result["self_voice"]} if result else {}

    ws, _ = _run([_cmd(payload={"a": 1})], default_handler=default, ack_fields=fields)
    assert got == [("offer", {"a": 1})]
    assert ws.sent == [{"type": "ack", "id": "1:0:abcdef:u", "result": "said", "self_voice": True}]


def test_a_failing_handler_is_still_acknowledged_when_asked_and_not_otherwise():
    def boom(kind, payload):
        raise RuntimeError("no")

    ws, _ = _run([_cmd()], default_handler=boom, ack_on_error=True)
    assert ws.sent == [{"type": "ack", "id": "1:0:abcdef:u"}]
    ws, _ = _run([_cmd()], default_handler=boom)
    assert ws.sent == []


def test_header_hook_and_ssl_context_reach_the_connection():
    marker = object()
    _, seen = _run([], header_hook=lambda h: {**h, "Cookie": "session=raw", "Origin": "https://192.0.2.20"}, ssl_context=marker)
    assert seen["additional_headers"]["Origin"] == "https://192.0.2.20" and seen["ssl"] is marker
    _, plain = _run([])
    assert "ssl" not in plain and plain["additional_headers"]["Cookie"] == "session=abc"


def test_own_heartbeat_is_sent_on_its_period():
    stop, clock = threading.Event(), [0.0]
    ws = _Ws([], stop)

    def recv(timeout):
        clock[0] += 5
        if clock[0] > 60:
            stop.set()
        raise TimeoutError

    ws.recv = recv
    CommandChannel(
        "http://192.0.2.20", "c", connector=lambda *a, **k: ws, clock=lambda: clock[0], heartbeat_s=20.0, silence_limit_s=999
    ).run(stop)
    beats = [m for m in ws.sent if m["type"] == "heartbeat"]
    assert 2 <= len(beats) <= 4 and "device_time" in beats[0]


def test_a_refused_sign_in_calls_the_hook():
    stop, called = threading.Event(), []

    class Refused(Exception):
        pass

    def connect(url, **kw):
        raise Refused("server rejected WebSocket connection: HTTP 401")

    def hook():
        called.append(1)
        stop.set()

    CommandChannel("http://192.0.2.20", "c", connector=connect, on_auth_failure=hook).run(stop)
    assert called == [1]
