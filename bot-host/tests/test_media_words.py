"""HUM-97 stage 2: what a body sends while a television plays, so its words can be followed for a minute."""

import io
import wave

import numpy as np

from maipai_bot_host.speech.media_words import ASK_EVERY_S, CLIP_S, MediaWordsSender

RATE = 16_000


def speech(seconds: float) -> np.ndarray:
    t = np.arange(int(seconds * RATE)) / RATE
    return (6000 * np.sin(2 * np.pi * 220 * t)).astype(np.int16)


def listening(now: float = 0.0) -> MediaWordsSender:
    sender = MediaWordsSender()
    sender.set_enabled(True)
    sender.asked(True, now)
    return sender


def test_off_by_default_asks_nothing_and_keeps_nothing():
    sender = MediaWordsSender()
    assert not sender.should_ask(0.0)
    assert sender.offer(speech(CLIP_S), RATE, 0.0) is None


def test_nothing_is_buffered_until_the_hub_says_media_is_playing():
    sender = MediaWordsSender()
    sender.set_enabled(True)
    assert sender.should_ask(0.0)
    sender.asked(False, 0.0)
    assert sender.offer(speech(CLIP_S), RATE, 1.0) is None
    assert not sender.should_ask(1.0)
    assert sender.should_ask(ASK_EVERY_S + 0.1)


def test_a_full_clip_is_a_wav_of_four_seconds():
    sender = listening()
    assert sender.offer(speech(CLIP_S - 1), RATE, 0.0) is None
    clip = sender.offer(speech(1), RATE, 1.0)
    with wave.open(io.BytesIO(clip)) as wav:
        assert (wav.getnchannels(), wav.getframerate(), wav.getnframes()) == (1, RATE, int(CLIP_S * RATE))


def test_silence_is_not_sent():
    sender = listening()
    assert sender.offer(np.zeros(int(CLIP_S * RATE), dtype=np.int16), RATE, 0.0) is None


def test_the_robot_never_sends_its_own_voice():
    sender = listening()
    sender.offer(speech(CLIP_S - 1), RATE, 0.0)
    assert sender.offer(speech(2), RATE, 1.0, robot_speaking=True) is None
    assert sender.offer(speech(1), RATE, 2.0) is None


def test_a_refusal_stops_listening_and_drops_the_buffer():
    sender = listening()
    sender.offer(speech(CLIP_S - 1), RATE, 0.0)
    sender.answered(409, 0.0)
    assert sender.offer(speech(2), RATE, 1.0) is None


def test_turning_it_off_drops_the_buffer():
    sender = listening()
    sender.offer(speech(CLIP_S - 1), RATE, 0.0)
    sender.set_enabled(False)
    sender.set_enabled(True)
    sender.asked(True, 1.0)
    assert sender.offer(speech(1), RATE, 1.0) is None


def test_an_answer_older_than_the_ask_interval_is_not_trusted():
    sender = listening()
    assert sender.offer(speech(CLIP_S), RATE, ASK_EVERY_S + 1) is None
