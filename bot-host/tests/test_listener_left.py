"""A reply ends when the face it was spoken to leaves."""

from __future__ import annotations

import asyncio
import json

import numpy as np

from maipai_bot_host.presence.listener_left import FADE_MS, GRACE_S, ListenerLeft
from maipai_bot_host.speech.duplex import BLOCK_SAMPLES, DuplexClient, DuplexHandler, DuplexPlayer

SEEN_AT = 1000.8  # the last read that still showed the face


class Clock:
    def __init__(self, now: float = 1000.0) -> None:
        self.now = now

    def __call__(self) -> float:
        return self.now


def block(value=9000):
    return np.full(BLOCK_SAMPLES, value, "<i2").tobytes()


class Socket:
    """A Home socket with a fixed script of frames."""

    def __init__(self, frames):
        self.frames = frames

    def __aiter__(self):
        return self._go()

    async def _go(self):
        for frame in self.frames:
            yield frame


def rig(blocks=4):
    """One reply already on its way: (watch, player, cuts, states)."""
    clock = Clock()
    player = DuplexPlayer(clock=clock)
    cuts: list[int] = []
    states: list[str] = []
    watch = ListenerLeft(cut=lambda fade: (player.flush(fade), cuts.append(fade)), clock=clock)

    class Handler(DuplexHandler):
        def audio_start(self, generation):
            player.start(generation)
            watch.speak(clock.now)

        def audio(self, pcm):
            player.push(pcm)

        def state(self, value):
            states.append(value)

        def flush(self, fade_ms):
            player.flush(fade_ms)

    frames = [
        json.dumps({"type": "state", "value": "thinking"}),
        json.dumps({"type": "audio", "generation": 6}),
        *[block() for _ in range(blocks)],
        json.dumps({"type": "state", "value": "speaking"}),
    ]
    asyncio.run(DuplexClient._listen(Socket(frames), Handler()))
    return watch, player, cuts, states


def test_a_face_that_leaves_mid_reply_cuts_it():
    watch, player, cuts, states = rig()
    assert states == ["thinking", "speaking"] and player.generation == 6
    assert player.pending.size == 4 * BLOCK_SAMPLES

    for i in range(5):  # the person is there while the first seconds are spoken
        watch.see(SEEN_AT - 0.8 + i * 0.2, True)
    assert watch.tick(SEEN_AT + 0.2, speaking=True) is False and cuts == []

    for i in range(8):  # out of view, one reading every 100 ms
        watch.see(SEEN_AT + 0.4 + i * 0.1, False)
    assert watch.tick(SEEN_AT + GRACE_S - 0.1, speaking=True) is False and cuts == []

    assert watch.tick(SEEN_AT + GRACE_S, speaking=True) is True
    assert cuts == [FADE_MS]
    assert player.pending.size <= FADE_MS * 16  # only the fade is left
    assert player.pending[-1] < player.pending[0]
    assert watch.status()["listener_gone"] is True


def test_one_cut_per_reply_and_the_face_coming_back_re_arms_it():
    watch, player, cuts, _states = rig()
    watch.see(SEEN_AT, True)
    watch.see(SEEN_AT + 1.0, False)
    assert watch.tick(SEEN_AT + GRACE_S, speaking=True) is True
    assert watch.tick(SEEN_AT + GRACE_S + 1.0, speaking=True) is False  # this reply is not cut twice
    assert cuts == [FADE_MS]

    watch.see(SEEN_AT + 3.0, True)  # they walk back in
    watch.see(SEEN_AT + 4.0, False)
    assert watch.tick(SEEN_AT + 4.0 + GRACE_S, speaking=True) is True
    assert cuts == [FADE_MS, FADE_MS]

    watch.speak(SEEN_AT + 3.5)  # a new generation begins just after they left
    assert watch.tick(SEEN_AT + 3.5 + GRACE_S, speaking=True) is True
    assert len(cuts) == 3 and player.generation == 6


def test_a_face_staying_through_and_a_reply_to_nobody_stay_quiet():
    watch, _player, cuts, _states = rig()
    for i in range(30):  # held the whole reply, flickers and all
        watch.see(SEEN_AT + i * 0.2, i % 7 != 0)
    assert watch.tick(SEEN_AT + 5.8, speaking=True) is False and cuts == []

    blind = ListenerLeft(cut=lambda fade: cuts.append(fade), clock=Clock())
    assert blind.tick(1000.0 + GRACE_S, speaking=True) is False  # no camera ever showed a face
    assert blind.status()["listener_gone"] is False


def test_a_reply_begun_long_after_the_face_left_is_never_cut():
    cuts: list[int] = []
    watch = ListenerLeft(cut=cuts.append, clock=Clock())
    watch.see(SEEN_AT, True)
    watch.speak(SEEN_AT + 600.0)
    assert watch.tick(SEEN_AT + 600.0 + GRACE_S * 3, speaking=True) is False
    assert cuts == []
