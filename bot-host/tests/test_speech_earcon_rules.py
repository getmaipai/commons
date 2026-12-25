"""The shared earcon rules: night, sounds off, mute, the urgent cue, the chime allow list, the gap and the daily cap."""

from maipai_bot_host.speech.earcon_rules import ChimeGate, EarconRules, refusal

RULES = EarconRules(
    earcons=("needs_you", "shutter", "popup", "success"),
    night_ok=frozenset({"shutter", "popup"}),
    safety=frozenset({"shutter"}),
    chime_allowed=frozenset({"needs_you", "shutter"}),
    gap_by_cue={"shutter": 2.0},
    daily_cap_by_cue={"shutter": 500},
)
DAY = dict(muted=False, enabled=True, night=False, night_allowed=False)


def test_an_unknown_name_and_the_mute():
    assert refusal(RULES, "nope", **DAY) == "unknown_sound"
    assert refusal(RULES, "shutter", **{**DAY, "muted": True}) == "muted"
    assert refusal(RULES, "success", **{**DAY, "muted": True}, test=True) == "muted"


def test_sounds_off_keeps_the_safety_cue_and_the_urgent_one():
    off = {**DAY, "enabled": False}
    assert refusal(RULES, "success", **off) == "disabled"
    assert refusal(RULES, "shutter", **off) is None
    assert refusal(RULES, "needs_you", **off) == "disabled"
    assert refusal(RULES, "needs_you", **off, urgent=True) is None
    assert refusal(RULES, "success", **off, test=True) is None


def test_night_allows_only_the_night_cues_unless_the_owner_says_so():
    night = {**DAY, "night": True}
    assert refusal(RULES, "success", **night) == "night"
    assert refusal(RULES, "popup", **night) is None
    assert refusal(RULES, "needs_you", **night) == "night"
    assert refusal(RULES, "needs_you", **night, urgent=True) is None
    assert refusal(RULES, "success", **{**night, "night_allowed": True}) is None


def test_the_chime_gate_allow_list_gap_and_daily_cap():
    t = [0.0]
    gate = ChimeGate(RULES, clock=lambda: t[0])
    assert gate.check("popup") == "not_allowed"
    assert gate.check("needs_you") is None
    t[0] = 30.0
    assert gate.check("needs_you") == "rate_limited"
    t[0] = 61.0
    assert gate.check("needs_you") is None
    t[0] = 62.0
    assert gate.check("shutter") is None
    t[0] = 63.0
    assert gate.check("shutter") == "rate_limited"
    t[0] = 65.0
    assert gate.check("shutter") is None


def test_the_daily_cap_resets_after_a_day():
    t = [0.0]
    gate = ChimeGate(RULES, clock=lambda: t[0])
    for _ in range(20):
        assert gate.check("needs_you") is None
        t[0] += 61.0
    assert gate.check("needs_you") == "daily_cap"
    t[0] += 24 * 3600.0
    assert gate.check("needs_you") is None
