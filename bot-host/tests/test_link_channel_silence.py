"""A half-open link: the socket stays open, nothing arrives, and the channel must notice on its own."""

from __future__ import annotations

import threading

from maipai_bot_host.link.channel import CommandChannel


class _Silent:
    """A socket that opened and then says nothing, as after a Wi-Fi stall."""

    def __init__(self, clock, messages=()):
        self.clock, self.messages = clock, list(messages)

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def recv(self, timeout):
        self.clock[0] += 10
        if self.messages:
            self.clock[0] += 0
            return self.messages.pop(0)
        raise TimeoutError

    def send(self, data):
        pass


def _run(messages=(), rounds=40):
    clock, stop, drops = [0.0], threading.Event(), []
    socket = _Silent(clock, messages)

    def drop(reason):
        drops.append((reason, clock[0]))
        stop.set()

    real_recv = socket.recv

    def recv(timeout):
        if clock[0] >= rounds * 10:
            stop.set()
        return real_recv(timeout)

    socket.recv = recv
    CommandChannel("http://192.0.2.20", "c", connector=lambda *a, **k: socket, on_drop=drop, clock=lambda: clock[0]).run(stop)
    return drops


def test_silence_past_three_heartbeats_drops_the_link():
    drops = _run()
    assert len(drops) == 1
    assert 45 < drops[0][1] <= 60


def test_heartbeats_keep_the_link():
    assert _run(messages=['{"type": "heartbeat"}'] * 40, rounds=40) == []
