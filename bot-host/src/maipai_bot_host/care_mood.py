"""The care mood, the same on every bot: how a bot feels from how it has been cared for, and why.

The rule is set in Home (settings ``robot.mood.care``, ``robot.mood.sad_after_days``, ``robot.mood.neglect_below_plain``,
``robot.mood.care_from_talk``) and pushed to the bot; nothing here is a bot's own choice. This module only decides: a body counts its
own care (a pat on the head, a stroke, and a conversation when the rule says a conversation counts) and shows the face.
``state`` returns the record of ``spec`` ``RobotState.$defs.mood``, which the bot reports and Home hands to the
companion, so the companion explains the mood in its own words. Nothing here holds a spoken line.

A bot declares the ``care_mood`` capability and hands in its reading with ``seams``-free calls: ``Rule.from_settings`` on each settings
push, ``state`` whenever care or the day changes.
"""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass
from typing import Any

CAPABILITY = "care_mood"
KEY_ON = "robot.mood.care"
KEY_DAYS = "robot.mood.sad_after_days"
KEY_BELOW_PLAIN = "robot.mood.neglect_below_plain"
KEY_TALK = "robot.mood.care_from_talk"
DEFAULT_SAD_AFTER_DAYS = 7
MIN_DAYS, MAX_DAYS = 1, 60
LEVELS = ("happy", "plain", "sad")
REASONS = ("cared_for", "no_care_days", "care_low", "rule_off", "unknown")
CARE_KINDS = ("pet", "talk", "none")  # which care a body counted last


@dataclass(frozen=True)
class Rule:
    """The mood rule Home set. Defaults are the spec defaults, so a bot that never heard from Home behaves the same."""

    enabled: bool = True
    sad_after_days: int = DEFAULT_SAD_AFTER_DAYS
    below_plain: bool = False  # True: the face may drop to sad sooner, when the body says its care ran low
    care_from_talk: bool = True  # a conversation counts as care, like a pat on the head; the body keeps its own daily limit

    @classmethod
    def from_settings(cls, values: Mapping[str, Any] | None) -> Rule:
        """The rule from a settings push. A missing or wrong value keeps its default; nothing raises."""
        values = values if isinstance(values, Mapping) else {}
        on, days, below, talk = values.get(KEY_ON), values.get(KEY_DAYS), values.get(KEY_BELOW_PLAIN), values.get(KEY_TALK)
        good_days = isinstance(days, int) and not isinstance(days, bool) and MIN_DAYS <= days <= MAX_DAYS
        return cls(
            enabled=on if isinstance(on, bool) else True,
            sad_after_days=days if good_days else DEFAULT_SAD_AFTER_DAYS,
            below_plain=below if isinstance(below, bool) else False,
            care_from_talk=talk if isinstance(talk, bool) else True,
        )


def state(
    rule: Rule, days_since_care: int | None, *, cared_well: bool = False, care_low: bool = False, last_care: str | None = None
) -> dict[str, Any]:
    """The mood record for what the body counted.

    ``days_since_care``: whole days since the last care, None when the body does not know. ``cared_well``: the body's own sign of a
    well cared for bot (it shows happy). ``care_low``: the body's own sign that care ran low; it only counts when the rule allows a
    face below plain before the day limit. ``last_care``: which care the body counted last (``CARE_KINDS``); it goes into the
    record so the companion can say why, and a word outside the list is left out.
    """
    if not rule.enabled:
        return {"level": "plain", "reason": "rule_off"}
    known = isinstance(days_since_care, int) and not isinstance(days_since_care, bool) and days_since_care >= 0
    record: dict[str, Any] = {"sad_after_days": rule.sad_after_days}
    if last_care in CARE_KINDS:
        record["last_care"] = last_care
    if known:
        record["days_since_care"] = days_since_care
    if known and days_since_care >= rule.sad_after_days:
        return {"level": "sad", "reason": "no_care_days", **record}
    if rule.below_plain and care_low:
        return {"level": "sad", "reason": "care_low", **record}
    if cared_well:
        return {"level": "happy", "reason": "cared_for", **record}
    return {"level": "plain", "reason": "cared_for" if known and days_since_care == 0 else "unknown", **record}
