"""The shared care mood rule: neglect stops at the plain face, sad only after the day limit, cleared by the first care."""

from __future__ import annotations

import json
from pathlib import Path

from maipai_bot_host import capabilities, care_mood
from maipai_bot_host.care_mood import Rule, state

SPEC = Path(__file__).resolve().parents[2] / "spec"


def test_default_rule_is_seven_days_and_never_below_plain():
    rule = Rule.from_settings(None)
    assert rule == Rule(enabled=True, sad_after_days=7, below_plain=False, care_from_talk=True)
    assert state(rule, 6, care_low=True)["level"] == "plain"
    assert state(rule, 7) == {"level": "sad", "reason": "no_care_days", "sad_after_days": 7, "days_since_care": 7}


def test_the_first_care_clears_sad():
    assert state(Rule(), 0)["level"] == "plain"
    assert state(Rule(), 0, cared_well=True) == {"level": "happy", "reason": "cared_for", "sad_after_days": 7, "days_since_care": 0}


def test_home_sets_the_days_and_may_allow_an_early_sad_face():
    rule = Rule.from_settings({"robot.mood.sad_after_days": 3, "robot.mood.neglect_below_plain": True})
    assert state(rule, 3)["reason"] == "no_care_days"
    assert state(rule, 1, care_low=True) == {"level": "sad", "reason": "care_low", "sad_after_days": 3, "days_since_care": 1}


def test_a_rule_that_is_off_is_always_plain():
    assert state(Rule.from_settings({"robot.mood.care": False}), 99, care_low=True) == {"level": "plain", "reason": "rule_off"}


def test_wrong_values_keep_the_defaults_and_unknown_days_are_plain():
    rule = Rule.from_settings({"robot.mood.sad_after_days": 0, "robot.mood.care": "yes", "robot.mood.neglect_below_plain": 1})
    assert rule == Rule()
    assert state(rule, None) == {"level": "plain", "reason": "unknown", "sad_after_days": 7}


def test_the_capability_is_known_and_the_words_match_the_spec():
    assert care_mood.CAPABILITY in capabilities.KNOWN
    keys = {entry["key"]: entry for entry in json.loads((SPEC / "settings/keys.json").read_text())}
    assert keys[care_mood.KEY_DAYS]["default"] == care_mood.DEFAULT_SAD_AFTER_DAYS
    assert keys[care_mood.KEY_DAYS]["range"] == {"min": care_mood.MIN_DAYS, "max": care_mood.MAX_DAYS}
    assert keys[care_mood.KEY_ON]["default"] is True and keys[care_mood.KEY_BELOW_PLAIN]["default"] is False
    mood = json.loads((SPEC / "schemas/robot-state.schema.json").read_text())["$defs"]["mood"]["properties"]
    assert tuple(mood["level"]["enum"]) == care_mood.LEVELS and tuple(mood["reason"]["enum"]) == care_mood.REASONS
    assert tuple(mood["last_care"]["enum"]) == care_mood.CARE_KINDS
    assert keys[care_mood.KEY_TALK]["default"] is True and keys[care_mood.KEY_TALK]["scope"] == "device"


def test_a_conversation_counts_as_care_unless_home_turns_it_off_and_the_record_says_which_care_was_last():
    assert Rule.from_settings({}).care_from_talk is True
    assert Rule.from_settings({"robot.mood.care_from_talk": False}).care_from_talk is False
    assert Rule.from_settings({"robot.mood.care_from_talk": "no"}).care_from_talk is True  # a wrong value keeps the default
    talked = state(Rule(), 0, last_care="talk")
    assert talked == {"level": "plain", "reason": "cared_for", "sad_after_days": 7, "last_care": "talk", "days_since_care": 0}
    assert state(Rule(), 9, last_care="pet") == {
        "level": "sad",
        "reason": "no_care_days",
        "sad_after_days": 7,
        "last_care": "pet",
        "days_since_care": 9,
    }
    assert "last_care" not in state(Rule(), 0, last_care="hug") and "last_care" not in state(Rule(), 0)
    assert state(Rule.from_settings({"robot.mood.care": False}), 0, last_care="talk") == {"level": "plain", "reason": "rule_off"}
