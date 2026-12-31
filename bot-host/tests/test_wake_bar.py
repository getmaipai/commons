"""Wakes followed by silence raise the wake bar; it comes back down on its own."""

import threading

import numpy as np

from maipai_bot_host import run_loop
from maipai_bot_host.speech import wake
from maipai_bot_host.speech.stt_stream import SttStreamResult


class Engine:
    def __init__(self):
        self.value = 0.0

    def score(self, block):
        return self.value

    def reset(self):
        pass


class Audio:
    def get_doa(self):
        return None


class Capture:
    def start(self):
        pass

    def stop(self):
        pass

    def poll_blocks(self):
        return [np.zeros(512, np.float32)]


def loop_with(scorer, sessions, stop):
    """A conversation loop with only what a wake and a silent listen touch."""
    loop = object.__new__(run_loop.ConversationLoop)
    left = [sessions]

    class Stt:
        on_ease_down = None

        def run(self, capture, **kw):
            left[0] -= 1
            if left[0] == 0:
                stop.set()
            return SttStreamResult(kind="no_speech")

    class Offer:
        def service(self):
            return False

    loop._wake, loop._stt, loop._capture, loop.offer = scorer, Stt(), Capture(), Offer()
    loop._capture_scope = __import__("contextlib").nullcontext
    loop._presence_loop = lambda stop_event: None
    loop._vision_watch = loop._is_asleep = loop._touch = loop._hub_credentials = None
    loop._safety_alarm = False
    loop._expression = object()
    loop._is_muted = loop._in_outage = lambda: False
    loop._cancel_settle_timer = lambda: None
    loop._enter = loop._render = lambda *a: None
    loop._next_cue_seq = lambda: 1
    loop._on_hold = lambda: None
    return loop


def test_plan_p85_three_silent_wakes_raise_the_wake_bar():
    now = [0.0]
    engine = Engine()
    scorer = wake.WakeScorer(engine, Audio(), clock=lambda: now[0])
    engine.value = wake.WAKE_THRESHOLD + 0.01
    stop = threading.Event()
    loop_with(scorer, 3, stop).run(stop)
    block = np.zeros(512, np.float32)
    assert scorer.poll(block) is None
    engine.value = wake.WAKE_THRESHOLD + wake.WAKE_BAR_STEP
    assert scorer.poll(block) is not None
    now[0] += wake.WAKE_BAR_HOLD_S + 1
    engine.value = wake.WAKE_THRESHOLD
    assert scorer.poll(block) is not None


def test_plan_p85_the_bar_stops_at_its_cap_and_speech_breaks_the_run():
    bar = wake.WakeBar(0.8, clock=lambda: 0.0)
    bar.silent_session()
    bar.silent_session()
    bar.heard_speech()
    bar.silent_session()
    assert bar.threshold() == 0.8
    for _ in range(30):
        bar.silent_session()
    assert bar.threshold() == 0.8 + wake.WAKE_BAR_MAX_RAISE
