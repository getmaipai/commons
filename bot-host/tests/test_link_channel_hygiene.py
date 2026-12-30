"""Reconnect and replay behavior on the shared command channel."""

import json
import threading

from maipai_bot_host.link.channel import CommandChannel
from tests.test_link_channel_options import _cmd, _run, _Ws


def test_plan_f19_backoff_resets_only_after_a_stable_connection():
    clock, waits = [0.0], []

    class Stop:
        def is_set(self):
            return len(waits) == 5

        def wait(self, delay):
            waits.append(delay)

    stop = Stop()
    durations = iter([0, 0, 0, 60, 0])

    class Socket(_Ws):
        def recv(self, timeout):
            clock[0] += next(durations)
            raise OSError("connection lost")

    CommandChannel("http://example.com", "c", connector=lambda *a, **k: Socket([], stop), clock=lambda: clock[0]).run(stop)
    assert waits == [1, 2, 4, 1, 2]


def test_plan_f19_reply_frames_reach_the_reply_handler():
    replies = []
    reply = {"type": "alarm_action_rejected", "reason": "unavailable"}
    ws, _ = _run([reply, _cmd()], reply_handler=replies.append)
    assert replies == [reply]
    assert ws.sent == [{"type": "ack", "id": "1:0:abcdef:u"}]


def test_plan_f19_seen_ids_are_bounded_and_recent_replays_do_not_run():
    called = []
    channel = CommandChannel("http://example.com", "c", handlers={"offer": lambda p: called.append(p)})
    ws = _Ws([], threading.Event())
    for index in range(4097):
        channel._handle_text(json.dumps(_cmd(id_=str(index))), ws)
    channel._handle_text(json.dumps(_cmd(id_="4096")), ws)
    assert len(called) == 4097
    assert len(channel._processed_ids) == 4096
    assert "0" not in channel._processed_ids
    assert len(ws.sent) == 4098


def test_plan_f19_a_failing_reply_handler_does_not_drop_the_link():
    def boom(message):
        raise RuntimeError("no")

    ws, _ = _run([{"type": "alarm_action_rejected"}, _cmd()], reply_handler=boom)
    assert ws.sent == [{"type": "ack", "id": "1:0:abcdef:u"}]
