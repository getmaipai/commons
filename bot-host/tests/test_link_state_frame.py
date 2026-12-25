"""The one robot state frame: a StackChan-shaped frame is byte-for-byte what it was, and a body with no seams can hand the records in."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from maipai_bot_host import health_record, identity, power_panel, seams
from maipai_bot_host.link import state_frame

NOW = 1_800_000_000.0
GOLDEN = json.loads((Path(__file__).parent / "golden" / "state_frames.json").read_text())
POWER = {
    "plugged_idle": {"state": "plugged", "volts": 7.5, "updated_at": NOW - 5},
    "battery_speaking": {"state": "battery", "volts": 6.8, "updated_at": NOW - 5},
    "low_sleeping": {"state": "low", "volts": 6.5, "updated_at": NOW - 5},
    "no_readings_starting": None,
    "stale_power": {"state": "plugged", "volts": 7.5, "updated_at": NOW - 500},
}
HEALTH = {
    "plugged_idle": {
        "updated_at": NOW - 5,
        "temperatures": [{"name": "cpu", "celsius": 55}],
        "cpu_percent": 12,
        "checks": [{"name": "disk", "state": "ok", "message": "fine"}],
    },
    "battery_speaking": {"updated_at": NOW - 5, "temperatures": [{"name": "cpu", "celsius": 72}]},
    "low_sleeping": {"updated_at": NOW - 5, "temperatures": [{"name": "cpu", "celsius": 85}]},
    "no_readings_starting": None,
    "stale_power": None,
}


@pytest.fixture
def seamed():
    before = identity._current
    identity.configure(
        identity.BotIdentity(
            command="demo",
            api_prefix="/api/demo",
            settings_port_env="MAIPAI_DEMO_PORT",
            capabilities=frozenset({"power", "health_panel"}),
        )
    )
    seams.set_power_curve(((7.4, 240, 1.0), (7.0, 120, 0.5), (6.6, 30, 0.1)))
    yield
    seams.set_power_source(None)
    seams.set_health_source(None)
    seams.set_power_curve(None)
    identity._current = before


@pytest.mark.parametrize("name", sorted(GOLDEN))
def test_a_frame_from_the_seams_is_what_it_was(seamed, name):
    seams.set_power_source(lambda: POWER[name])
    seams.set_health_source(lambda: HEALTH[name])
    frame = state_frame.build_frame(now=NOW, **GOLDEN[name]["args"])
    assert json.dumps(frame, sort_keys=True) == json.dumps(GOLDEN[name]["frame"], sort_keys=True)


def test_a_body_with_no_seams_hands_the_records_in_and_gets_the_same_frame(seamed):
    name = "battery_speaking"
    power = power_panel.reading_from(POWER[name], NOW, seams.power_curve)
    health = health_record.record_from(HEALTH[name], power, NOW)
    frame = state_frame.build_frame(now=NOW, power=power, health=health, **GOLDEN[name]["args"])
    assert json.dumps(frame, sort_keys=True) == json.dumps(GOLDEN[name]["frame"], sort_keys=True)


def test_activity_words():
    act = state_frame.activity
    assert act(connected=False, resting=False, in_turn=False, turn_state=None) == "starting"
    assert act(connected=True, resting=True, in_turn=False, turn_state=None) == "sleeping"
    assert act(connected=True, resting=False, in_turn=False, turn_state=None, reconnecting=True) == "reconnecting"
    assert act(connected=True, resting=False, in_turn=True, turn_state="thinking") == "thinking"
    assert act(connected=True, resting=False, in_turn=True, turn_state=None, default_turn="listening") == "listening"
    assert act(connected=True, resting=False, in_turn=True, turn_state=None) == "idle"
    assert act(connected=True, resting=False, in_turn=False, turn_state="speaking") == "idle"


def test_a_body_with_no_percentage_never_sends_one_and_can_leave_the_key_out():
    power = power_panel.reading_from(
        {"state": "battery", "volts": 6.2, "updated_at": NOW - 5}, NOW, ((6.0, 7), (6.1, 12), (6.2, 30), (6.3, 50), (6.4, 60))
    )
    assert power["minutes_left"] == 30 and "battery_level" not in power and power["estimated"] is True
    frame = state_frame.build_frame(
        connected=True,
        resting=False,
        in_turn=False,
        turn_state=None,
        muted=False,
        tracking=False,
        power=power,
        health={},
        null_battery=False,
    )
    assert "battery_level" not in frame and frame["on_battery"] is True
    sent = state_frame.build_frame(
        connected=True, resting=False, in_turn=False, turn_state=None, muted=False, tracking=False, power=power, health={}
    )
    assert sent["battery_level"] is None


def test_the_program_and_daemon_versions_are_sent_only_when_known():
    base = {
        "connected": True,
        "resting": False,
        "in_turn": False,
        "turn_state": None,
        "muted": False,
        "tracking": False,
        "power": {},
        "health": {},
    }
    both = state_frame.build_frame(**base, app_version="1.2.3", daemon_version="1.7.0")
    assert both["app_version"] == "1.2.3" and both["daemon_version"] == "1.7.0"
    neither = state_frame.build_frame(**base)
    assert "app_version" not in neither and "daemon_version" not in neither


def test_capabilities_are_sent_sorted_only_when_handed_in():
    base = dict(connected=True, resting=False, in_turn=False, turn_state=None, muted=False, tracking=False, now=NOW)
    power = {"state": "plugged", "volts": 7.5, "updated_at": NOW - 5}
    without = state_frame.build_frame(power=power, health={"updated_at": NOW - 5}, **base)
    assert "capabilities" not in without
    frame = state_frame.build_frame(power=power, health={"updated_at": NOW - 5}, capabilities={"motion", "camera", "face_display"}, **base)
    assert frame["capabilities"] == ["camera", "face_display", "motion"]
    empty = state_frame.build_frame(power=power, health={"updated_at": NOW - 5}, capabilities=[], **base)
    assert empty["capabilities"] == []


def test_an_unknown_capability_name_is_refused_with_the_fix():
    base = dict(connected=True, resting=False, in_turn=False, turn_state=None, muted=False, tracking=False, now=NOW)
    with pytest.raises(ValueError, match="Unknown bot capability"):
        state_frame.build_frame(
            power={"state": "plugged", "volts": 7.5, "updated_at": NOW - 5},
            health={"updated_at": NOW - 5},
            capabilities=["warp_drive"],
            **base,
        )
