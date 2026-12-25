"""The overheard wire: what a bot hands over (one seam) and the messages Home gets (one definition)."""

import asyncio
import json

from maipai_bot_host.capabilities import KNOWN
from maipai_bot_host.presence import overheard_wire as wire

RATE = 16000


def test_the_capability_is_registered():
    assert "overheard" in KNOWN


def test_the_header_counts_the_clip_and_the_blocks_are_exactly_that_long():
    clip = wire.OverheardClip(started_ms_ago=2500, ended_ms_ago=1000, pcm=b"\x01\x00" * (RATE * 3 // 2))
    header, blocks = wire.messages(clip, rate=RATE, block_bytes=640)
    assert header == {"type": "overheard", "started_ms_ago": 2500, "ended_ms_ago": 1000}
    assert sum(len(b) for b in blocks) == 1500 * RATE // 1000 * 2
    assert all(len(b) <= 640 for b in blocks)


def test_a_short_clip_is_padded_with_silence_and_a_long_one_keeps_its_newest_audio():
    short = wire.OverheardClip(1000, 0, b"\x07\x00" * 100)
    _, blocks = wire.messages(short, rate=RATE, block_bytes=640)
    joined = b"".join(blocks)
    assert len(joined) == RATE * 2 and joined.startswith(b"\x07\x00") and joined.endswith(b"\x00\x00")
    long = wire.OverheardClip(1000, 0, b"\x01\x00" * RATE + b"\x09\x00" * RATE)
    _, blocks = wire.messages(long, rate=RATE, block_bytes=640)
    assert b"".join(blocks).endswith(b"\x09\x00") and b"\x01\x00" not in b"".join(blocks)


def test_a_clip_that_ends_after_it_starts_sends_the_header_and_no_audio():
    _, blocks = wire.messages(wire.OverheardClip(500, 900, b"\x01\x00" * 50), rate=RATE, block_bytes=640)
    assert blocks == []


def test_send_writes_the_header_then_the_blocks_and_nothing_without_a_clip():
    class Socket:
        def __init__(self):
            self.sent = []

        async def send(self, item):
            self.sent.append(item)

    async def go(clip):
        socket = Socket()
        await wire.send(socket, clip, rate=RATE, block_bytes=640)
        return socket.sent

    assert asyncio.run(go(None)) == []
    sent = asyncio.run(go(wire.OverheardClip(100, 0, b"\x01\x00" * 1600)))
    assert json.loads(sent[0])["type"] == "overheard" and all(isinstance(b, bytes) for b in sent[1:])


def test_settings_are_on_until_home_says_off_and_the_window_is_clamped():
    s = wire.OverheardSettings()
    assert s.enabled and s.window_s == 4.0
    s.apply({"robot.overheard.enabled": False, "robot.overheard.window_seconds": 6})
    assert not s.enabled and s.window_s == 6.0
    s.apply({"robot.overheard.window_seconds": 99, "robot.overheard.enabled": "yes"})
    assert s.window_s == 6.0 and not s.enabled
    s.apply("nonsense")
    assert s.window_s == 6.0


def test_a_bot_source_is_the_seam():
    class Mine:
        def take(self):
            return wire.OverheardClip(10, 0, b"")

    assert isinstance(Mine(), wire.OverheardSource)
