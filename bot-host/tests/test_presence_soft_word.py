"""Soft wake word: the robot hears its name in a sentence, wakes quietly, Home decides whether it was meant for it."""

from maipai_bot_host.capabilities import KNOWN
from maipai_bot_host.presence import soft_word as sw
from maipai_bot_host.presence.overheard_wire import OverheardClip


class Spotter:
    def __init__(self, scores):
        self.scores, self.blocks = list(scores), []

    def feed(self, block):
        self.blocks.append(block)
        score = self.scores.pop(0) if self.scores else 0.0
        return sw.NameHit(score=score, ago_ms=300) if score else None


class Source:
    def __init__(self, clip):
        self.clip, self.taken = clip, 0

    def take(self):
        self.taken += 1
        clip, self.clip = self.clip, None
        return clip


CLIP = OverheardClip(3000, 800, b"\x01\x00" * 100)


def make(scores, **kw):
    now = [100.0]
    kw.setdefault("enabled", True)
    soft = sw.SoftWord(Spotter(scores), Source(CLIP), clock=lambda: now[0], **kw)
    return soft, now


def test_the_capability_is_registered():
    assert "wake_soft_word" in KNOWN


def test_a_hit_above_the_threshold_wakes_with_the_overheard_clip():
    soft, _ = make([0.9])
    wake = soft.on_block(b"x")
    assert wake is not None and wake.score == 0.9 and wake.clip == CLIP and wake.woke == "soft_word"


def test_a_weak_hit_does_nothing_and_takes_no_clip():
    soft, _ = make([0.3])
    assert soft.on_block(b"x") is None and soft.source.taken == 0


def test_off_never_listens_and_never_feeds_the_spotter():
    soft, _ = make([0.99], enabled=False)
    assert soft.on_block(b"x") is None and soft.spotter.blocks == []


def test_sensitivity_moves_the_threshold_and_unknown_values_mean_medium():
    low, _ = make([0.6], sensitivity="low")
    high, _ = make([0.6], sensitivity="high")
    odd, _ = make([0.6], sensitivity="loud")
    assert low.on_block(b"x") is None and high.on_block(b"x") is not None and odd.on_block(b"x") is None
    assert sw.THRESHOLDS["low"] > sw.THRESHOLDS["medium"] > sw.THRESHOLDS["high"]


def test_after_a_wake_it_waits_before_it_can_wake_again():
    soft, now = make([0.9, 0.9, 0.9])
    assert soft.on_block(b"x") is not None
    assert soft.on_block(b"x") is None
    now[0] += sw.COOLDOWN_S + 1
    assert soft.on_block(b"x") is not None


def test_settings_from_home_are_applied():
    soft, _ = make([])
    soft.configure({"robot.wake.soft_word": True, "robot.wake.soft_word_sensitivity": "high"})
    assert soft.enabled and soft.sensitivity == "high"
    soft.configure({"robot.wake.soft_word": "yes", "robot.wake.soft_word_sensitivity": "weird"})
    assert soft.enabled and soft.sensitivity == "high"
    soft.configure("junk")
    assert soft.sensitivity == "high"


def test_the_robot_is_off_by_default():
    assert sw.SoftWord(Spotter([]), None).enabled is False


def test_home_answering_or_asking_keeps_the_robot_awake():
    wake = sw.Engagement(started=10.0)
    assert wake.heard({"type": "audio", "generation": 1}) == sw.ENGAGED
    assert sw.Engagement(started=10.0).heard({"type": "cue", "cue": "offer", "bearing_rad": 0.1}) == sw.ENGAGED
    assert sw.Engagement(started=10.0).heard({"type": "state", "value": "thinking"}) == sw.ENGAGED
    assert sw.Engagement(started=10.0).heard({"type": "transcript", "role": "user", "text": "x", "final": True}) is None


def test_a_relax_cue_or_silence_is_a_drop_and_the_robot_goes_back_to_sleep_quietly():
    wake = sw.Engagement(started=10.0)
    assert wake.heard({"type": "cue", "cue": "relax"}) == sw.DROPPED
    quiet = sw.Engagement(started=10.0)
    assert quiet.verdict(10.0 + sw.DROP_AFTER_S - 0.1) is None
    assert quiet.verdict(10.0 + sw.DROP_AFTER_S + 0.1) == sw.DROPPED


def test_once_engaged_silence_is_no_longer_a_drop():
    wake = sw.Engagement(started=10.0)
    wake.heard({"type": "audio", "generation": 1})
    assert wake.verdict(10_000.0) == sw.ENGAGED


def test_the_drop_time_is_homes_when_home_sent_one_and_never_shorter_than_the_default():
    longer = sw.Engagement(10.0, drop_after_s=9.0)
    assert longer.verdict(10.0 + 8.9) is None
    assert longer.verdict(10.0 + 9.1) == sw.DROPPED
    assert sw.Engagement(0.0, drop_after_s=1.0).drop_after_s == sw.DROP_AFTER_S
    assert sw.Engagement(0.0, drop_after_s=500.0).drop_after_s == sw.DROP_AFTER_MAX_S
    assert sw.Engagement(0.0).drop_after_s == sw.DROP_AFTER_S
