"""HUM-91: the open follow-up window has one tone, an ease-down before it closes, and a settle."""

from __future__ import annotations

import threading
import time

from maipai_bot_host import run_loop
from maipai_bot_host.cue import Cue, Phase, map_cue_to_primitive
from maipai_bot_host.speech import stt_stream


class _Ws:
    def __init__(self, messages=()):
        self.messages = list(messages)

    def send(self, data):
        pass

    def recv(self, timeout=None):
        raise TimeoutError


class _Capture:
    def __init__(self, seconds):
        self.ends = time.monotonic() + seconds

    def poll_blocks(self):
        return []

    def follow_up_deadline(self, now):
        return self.ends


def _run(messages, seconds, calls):
    client = stt_stream.SttStreamClient("http://192.0.2.1", "cookie")
    client._await_ready = lambda ws: None
    pending = list(messages)
    client._recv_nonblocking = lambda ws: pending.pop(0) if pending else time.sleep(0.01)
    client.on_ease_down = lambda: calls.append(1)
    return client._run_over(_Ws(), _Capture(seconds))


def test_the_stream_eases_down_once_before_a_silent_window_closes():
    calls = []
    _run([], 0.2, calls)
    assert calls == [1]


def test_no_ease_down_after_a_person_starts_speaking(monkeypatch):
    monkeypatch.setattr(stt_stream, "EASE_DOWN_S", 0.05)
    calls = []
    _run([{"t": "vad", "speaking": True}], 0.2, calls)
    assert calls == []


def _loop():
    loop = object.__new__(run_loop.ConversationLoop)
    loop.seen, loop.clips = [], []
    loop._render = loop.seen.append
    loop._next_cue_seq = lambda: 1
    loop._is_muted = lambda: False
    loop._quiet_hours = lambda: False
    loop._say_clip = lambda clip, fallback_text=None: loop.clips.append(clip) or True
    return loop


def test_the_ease_down_keeps_the_listen_pose_and_is_marked():
    loop = _loop()
    loop._render_ease_down()
    cue = loop.seen[0]
    assert isinstance(cue, Cue) and cue.phase is Phase.HEARD and cue.follow_up
    assert cue.follow_up_phase == "ease_down" and map_cue_to_primitive(cue) == "listen"


def test_one_open_tone_and_none_in_quiet_hours_or_muted():
    loop = _loop()
    loop._play_follow_up_open_tone(threading.Event())
    assert loop.clips == ["listen.open"]
    loop._quiet_hours = lambda: True
    loop._play_follow_up_open_tone(threading.Event())
    loop._quiet_hours, loop._is_muted = lambda: False, lambda: True
    loop._play_follow_up_open_tone(threading.Event())
    assert loop.clips == ["listen.open"]
