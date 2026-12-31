"""The streaming speech session starts its voice detector fresh during a long quiet stretch."""

import numpy as np

from maipai_bot_host.speech import voice_server
from maipai_bot_host.speech.voice_server import BLOCK_SAMPLES, SttSession


class Vad:
    """Loud blocks are speech; counts the resets and the blocks seen since the last one."""

    def __init__(self):
        self.resets = 0
        self.blocks_since_reset = 0

    def is_speech(self, block):
        self.blocks_since_reset += 1
        return bool(np.abs(block).max() > 0.5)

    def reset(self):
        self.resets += 1
        self.blocks_since_reset = 0


class Stt:
    def transcribe(self, pcm, rate):
        return "hello"


def test_plan_p33_the_voice_detector_is_reset_during_a_long_quiet_stretch():
    vad, sent = Vad(), []
    session = SttSession(vad, Stt(), sent.append)
    at_start = vad.resets
    per_second = 16000 // BLOCK_SAMPLES
    noise = np.full(BLOCK_SAMPLES, 0.05, np.float32)
    for _ in range(60 * per_second):
        session.feed(noise)
    assert vad.resets > at_start
    assert vad.blocks_since_reset <= voice_server.VAD_IDLE_RESET_S * per_second + 1
    assert sent == []
    for _ in range(per_second):
        session.feed(np.ones(BLOCK_SAMPLES, np.float32))
    for _ in range(per_second):
        session.feed(noise)
    assert [m for m in sent if m["t"] == "final"] == [{"t": "final", "v": "hello"}]
