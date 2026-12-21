"""Acceptance: one list of wake methods (``spec/vocab/wake-methods.json``); a bot declares which it has; only those are shown and read."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from maipai_bot_host import capabilities, identity, seams, wake_methods

SPEC = Path(__file__).resolve().parents[2] / "spec"
IDS = ["voice_word", "physical", "soft_word", "stare"]


@pytest.fixture
def bot():
    before = identity._current
    stored: dict = {}

    def set_up(*caps, values=None):
        identity.configure(
            identity.BotIdentity(command="demo", api_prefix="/api/demo", settings_port_env="MAIPAI_DEMO_PORT", capabilities=frozenset(caps))
        )
        stored.clear()
        stored.update(values or {})
        seams.set_wake_store(lambda: dict(stored), stored.__setitem__)
        return stored

    yield set_up
    seams.set_wake_store(None, None)
    identity._current = before


def test_one_list_in_spec_with_a_label_description_capability_and_setting():
    methods = json.loads((SPEC / "vocab" / "wake-methods.json").read_text(encoding="utf-8"))["methods"]
    assert [m["id"] for m in methods] == IDS
    keys = {k["key"]: k for k in json.loads((SPEC / "settings" / "keys.json").read_text(encoding="utf-8"))}
    for method in methods:
        assert method["label"] and method["description"]
        assert method["capability"] in capabilities.KNOWN
        assert method["setting"] == f"robot.wake.{method['id']}"
        assert keys[method["setting"]]["selector"] == "boolean"
        assert keys[method["setting"]]["default"] is (method["id"] in ("voice_word", "physical", "stare"))
        assert method["sensitivity_setting"] == f"robot.wake.{method['id']}_sensitivity"
        assert keys[method["sensitivity_setting"]]["default"] == "medium"
        assert keys[method["sensitivity_setting"]]["range"]["options"] == ["low", "medium", "high"]
    assert [m["capability"] for m in methods] == ["wake_word", "wake_physical", "wake_soft_word", "wake_stare"]


def test_the_bot_host_list_matches_spec():
    methods = json.loads((SPEC / "vocab" / "wake-methods.json").read_text(encoding="utf-8"))["methods"]
    for mine, theirs in zip(wake_methods.METHODS, methods, strict=True):
        assert (mine.id, mine.label, mine.description, mine.capability, mine.default) == (
            theirs["id"],
            theirs["label"],
            theirs["description"],
            theirs["capability"],
            theirs["id"] in ("voice_word", "physical", "stare"),
        )


def test_only_declared_methods_are_read_with_their_defaults_and_stare_is_on(bot):
    bot("wake_word", "wake_stare")
    now = wake_methods.current()
    assert list(now) == ["voice_word", "stare"]
    assert (now["voice_word"].enabled, now["voice_word"].sensitivity) == (True, "medium")
    assert now["stare"].enabled is True


def test_stored_values_are_used_and_odd_ones_fall_back(bot):
    bot(
        "wake_word",
        "wake_stare",
        values={
            "robot.wake.stare": True,
            "robot.wake.stare_sensitivity": "high",
            "robot.wake.voice_word": "yes",
            "robot.wake.voice_word_sensitivity": "loud",
        },
    )
    now = wake_methods.current()
    assert (now["stare"].enabled, now["stare"].sensitivity) == (True, "high")
    assert (now["voice_word"].enabled, now["voice_word"].sensitivity) == (True, "medium")


def test_a_settings_frame_can_be_read_without_a_store(bot):
    bot("wake_physical")
    seams.set_wake_store(None, None)
    assert wake_methods.read({"robot.wake.physical": False})["physical"].enabled is False


def test_a_broken_store_keeps_the_defaults_and_never_turns_stare_on(bot):
    bot("wake_word", "wake_stare")

    def broken():
        raise OSError("gone")

    seams.set_wake_store(broken, None)
    assert wake_methods.current()["stare"].enabled is False


def test_change_writes_only_a_declared_method_with_a_good_value(bot):
    stored = bot("wake_stare")
    wake_methods.change("stare", enabled=True, sensitivity="low")
    assert stored == {"robot.wake.stare": True, "robot.wake.stare_sensitivity": "low"}
    for bad in (
        dict(method="voice_word", enabled=True),
        dict(method="nope", enabled=True),
        dict(method="stare", enabled="on"),
        dict(method="stare", sensitivity="max"),
    ):
        with pytest.raises(ValueError):
            wake_methods.change(bad.pop("method"), **bad)
    assert stored == {"robot.wake.stare": True, "robot.wake.stare_sensitivity": "low"}


def test_physical_is_named_plainly_and_each_bot_says_what_it_means(bot):
    bot("wake_physical")
    method = wake_methods.METHODS[1]
    assert (method.id, method.label) == ("physical", "Physical")
    assert "antenna" not in method.description.lower()
    assert wake_methods.describe(method) == method.description
    seams.set_wake_descriptions({"physical": "Turn or touch an antenna."})
    try:
        assert wake_methods.describe(method) == "Turn or touch an antenna."
    finally:
        seams.set_wake_descriptions(None)


def test_a_store_that_cannot_save_says_what_to_do(bot):
    bot("wake_stare")

    def broken(key, value):
        raise OSError("disk full")

    seams.set_wake_store(lambda: {}, broken)
    with pytest.raises(ValueError, match="try again"):
        wake_methods.change("stare", enabled=True)
