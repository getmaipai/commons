"""Phase 0 playback contract, with synthetic PCM and a deterministic clock."""

import numpy as np
import pytest

from maipai_bot_host.speech.duplex import BLOCK_MS, BLOCK_SAMPLES, RATE, DuplexPlayer


@pytest.mark.parametrize(
    "stall_ms",
    [
        0,
        pytest.param(
            400,
            marks=pytest.mark.xfail(
                strict=True,
                raises=AssertionError,
                reason="G1: immediate playout and 200 ms delivery headroom cannot absorb a 400 ms stall; no startup/rebuffer target",
            ),
        ),
    ],
)
def test_plan_voice0_delivery_stall_200_ms_into_reply_has_no_gap_over_50_ms(stall_ms):
    """Keep the speaker running while delivery stops at t=200 ms, then catches up.

    Model Home's 200 ms send-ahead and the body's 60 ms write lead. The
    independent speaker timeline measures silence, not just gap telemetry.
    This proves a buffering gap, not the cause of any recorded robot stutter.
    """
    now = 0.0
    player = DuplexPlayer(clock=lambda: now)
    player.start(1)
    pcm = np.full(RATE, 1000, dtype="<i2")  # one second; no model or device
    delivered = played = 0
    speaker_end = None
    gaps_ms = []

    for tick_ms in range(0, 3001):
        now = tick_ms / 1000
        if tick_ms % BLOCK_MS == 0 and not 200 <= tick_ms < 200 + stall_ms:
            due = min(pcm.size, (tick_ms + 200) * RATE // 1000)
            player.push(pcm[delivered:due].tobytes())
            delivered = due

        while player.ahead_s() < 0.060:
            chunk = player.take()
            if chunk is None:
                break
            assert 0 < chunk.size <= BLOCK_SAMPLES
            if speaker_end is not None:
                gaps_ms.append(max(0.0, now - speaker_end) * 1000)
            speaker_end = max(now, speaker_end or 0.0) + chunk.size / RATE
            played += chunk.size
            player.wrote(chunk)

    # No-audio or truncated playback must not satisfy the silence budget.
    assert delivered == played == pcm.size
    assert player.drained()
    assert max(gaps_ms, default=0.0) <= 50, f"longest playback gap: {max(gaps_ms):.1f} ms"
