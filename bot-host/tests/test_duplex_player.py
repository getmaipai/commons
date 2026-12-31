"""Phase 0 playback contract, with synthetic PCM and a deterministic clock."""

import numpy as np
import pytest

from maipai_bot_host.speech.duplex import BLOCK_MS, BLOCK_SAMPLES, RATE, DuplexPlayer


@pytest.mark.parametrize("stall_ms", [0, 400])
def test_plan_rv1_delivery_stall_200_ms_into_reply_has_no_gap_over_50_ms(stall_ms):
    """Keep the speaker running while delivery stops at t=200 ms, then catches up.

    Model Home's 200 ms send-ahead and the body's 60 ms write lead. The
    independent speaker timeline measures silence, not just gap telemetry.
    This proves a buffering gap, not the cause of any recorded robot stutter.
    """
    now = 0.0
    player = DuplexPlayer(clock=lambda: now, buffered=True)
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


class Speaker:
    """A player on a fake clock: ``run`` delivers ``pushes`` (ms -> audio ms) and writes like a body with a 60 ms lead."""

    def __init__(self, **kwargs):
        self.now = 0.0
        self.player = DuplexPlayer(clock=lambda: self.now, buffered=True, **kwargs)
        self.generation = 0
        self.first_ms = None

    def reply(self, pushes, until_ms=1500):
        self.generation += 1
        self.player.start(self.generation)
        origin, self.first_ms = self.now, None
        for tick in range(until_ms + 1):
            self.now = origin + tick / 1000
            if tick in pushes:
                self.player.push(np.full(pushes[tick] * RATE // 1000, 1000, dtype="<i2").tobytes())
            while self.player.ahead_s() < 0.060 and (chunk := self.player.take()) is not None:
                self.first_ms = tick if self.first_ms is None else self.first_ms
                self.player.wrote(chunk)
        self.now += 1.0


GAPPED = {0: 500, 900: 500}
CLEAN = {0: 1000}


def test_plan_rv1_target_rises_after_a_gap_and_falls_after_five_clean_replies():
    speaker = Speaker()
    assert speaker.player.target_ms == 400
    speaker.reply(GAPPED)
    assert speaker.player.target_ms == 600
    speaker.reply(GAPPED)
    speaker.reply(GAPPED)
    assert speaker.player.target_ms == 800
    for _ in range(5):
        speaker.reply(CLEAN)
    assert speaker.player.target_ms == 800  # the fifth clean reply is counted when the next one starts
    speaker.reply(CLEAN)
    assert speaker.player.target_ms == 600


def test_plan_rv1_after_a_gap_it_rebuffers_to_the_target_instead_of_dribbling():
    speaker = Speaker()
    dribble = {0: 500, **{t: 20 for t in range(900, 1300, 20)}}
    speaker.reply(dribble, until_ms=1800)
    gap = speaker.player.take_gap()
    assert gap is not None and gap[1] == "waiting" and gap[0] > 0.7  # one long wait, not twenty short ones


def test_plan_rv1_a_short_reply_is_not_held_for_the_target():
    speaker = Speaker()
    speaker.reply({0: 100})
    assert speaker.first_ms is not None and speaker.first_ms <= 150
    assert speaker.player.drained() and speaker.player.position_ms() == 100


def test_plan_rv1_barge_in_cuts_within_the_fade_and_lead():
    speaker = Speaker()
    speaker.reply({0: 1000}, until_ms=0)
    speaker.now += 0.2
    player = speaker.player
    player.flush(120)
    left = 0
    while (chunk := player.take()) is not None:
        left += chunk.size
    assert left * 1000 // RATE == 120


def test_plan_rv1_a_cut_before_any_sound_plays_no_blip():
    speaker = Speaker()
    speaker.reply({0: 200}, until_ms=0)
    speaker.player.flush(120)
    assert speaker.player.take() is None and speaker.player.drained()


def test_plan_rv1_a_bot_without_the_capability_is_not_buffered():
    player = DuplexPlayer()
    player.start(1)
    player.push(np.zeros(BLOCK_SAMPLES, dtype="<i2").tobytes())
    assert player.take() is not None
