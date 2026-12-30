"""Acceptance: one health record (``spec`` ``RobotState.$defs.health``), its facts, its panel, and the battery estimate from voltage."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from maipai_bot_host import health_record, home_page, identity, power_panel, seams

SCHEMA = Path(__file__).resolve().parents[2] / "spec" / "schemas" / "robot-state.schema.json"
NOW = 1_800_000_000.0
# (volts, minutes left, rough level): what a bot with only a voltage reading hands in, highest voltage first
CURVE = ((6.4, 60, 0.75), (6.3, 50, 0.6), (6.2, 30, 0.4), (6.1, 10, 0.1))


@pytest.fixture
def bot():
    before, robot_health = identity._current, seams.robot_health

    def set_up(health=None, power=None, caps=("health_panel", "power"), curve=None):
        identity.configure(
            identity.BotIdentity(command="demo", api_prefix="/api/demo", settings_port_env="MAIPAI_DEMO_PORT", capabilities=frozenset(caps))
        )
        seams.set_health_source(None if health is None else lambda: health)
        seams.set_power_source(None if power is None else lambda: power)
        seams.set_power_curve(curve)

    yield set_up
    seams.set_health_source(None)
    seams.set_power_source(None)
    seams.set_power_curve(None)
    seams.set_robot_health(robot_health)
    identity._current = before


def test_nothing_measured_is_an_empty_record_and_never_ok(bot):
    bot()
    record = health_record.record(now=NOW)
    assert record == {"state": "unknown", "power": {"state": "unknown"}, "temperatures": [], "checks": []}


def test_measured_values_are_kept_and_unmeasured_ones_are_left_out(bot):
    bot(
        health={
            "updated_at": NOW - 5,
            "temperatures": [{"name": "processor", "celsius": 51.0}],
            "fan": {"state": "ok", "rpm": 2400},
            "memory_percent": 41,
            "checks": [{"name": "Camera", "state": "ok", "message": "The camera answers.", "advice": ""}],
        }
    )
    record = health_record.record(now=NOW)
    assert record["temperatures"] == [{"name": "processor", "celsius": 51.0, "state": "ok"}]
    assert record["fan"] == {"state": "ok", "rpm": 2400.0}
    assert record["memory_percent"] == 41.0
    assert "cpu_percent" not in record and "disk_percent" not in record
    assert record["state"] == "ok"


@pytest.mark.parametrize(("celsius", "state"), [(69.9, "ok"), (70, "warn"), (80, "failed")])
def test_temperature_uses_the_shared_thresholds(bot, celsius, state):
    bot(health={"temperatures": [{"name": "processor", "celsius": celsius}]})
    record = health_record.record(now=NOW)
    assert record["temperatures"][0]["state"] == state
    assert record["state"] == state


def test_an_unrecognized_part_state_is_unknown_and_the_worst_state_wins(bot):
    bot(health={"checks": [{"name": "Speaker", "state": "fine", "message": "?"}, {"name": "Camera", "state": "ok", "message": "Ok."}]})
    record = health_record.record(now=NOW)
    assert [c["state"] for c in record["checks"]] == ["unknown", "ok"]
    assert record["state"] == "unknown"
    bot(
        health={
            "checks": [{"name": "Speaker", "state": "unknown", "message": "?"}, {"name": "Camera", "state": "failed", "message": "No."}]
        }
    )
    assert health_record.record(now=NOW)["state"] == "failed"


def test_the_bots_existing_robot_health_checks_are_part_of_the_record(bot):
    bot()
    seams.set_robot_health(
        lambda: ([{"name": "Disk space", "state": "warn", "message": "The disk is 90% full.", "advice": "Free space."}], [])
    )
    record = health_record.record(now=NOW)
    assert record["checks"][0]["name"] == "Disk space"
    assert record["state"] == "warn"


def test_an_old_record_keeps_no_values_and_turns_every_check_unknown(bot):
    bot(health={"updated_at": NOW - 600, "cpu_percent": 3, "checks": [{"name": "Camera", "state": "ok", "message": "Ok."}]})
    record = health_record.record(now=NOW)
    assert "cpu_percent" not in record
    assert record["checks"][0]["state"] == "unknown"
    assert record["state"] == "unknown"


def test_a_broken_source_is_unknown(bot):
    bot()

    def broken():
        raise OSError("gone")

    seams.set_health_source(broken)
    assert health_record.record(now=NOW)["state"] == "unknown"


@pytest.mark.parametrize(
    ("volts", "minutes", "level"), [(6.6, 60, 0.75), (6.4, 60, 0.75), (6.3, 50, 0.6), (6.25, 40, 0.5), (6.1, 10, 0.1), (5.9, 10, 0.1)]
)
def test_a_voltage_only_bot_gets_a_rough_marked_estimate(bot, volts, minutes, level):
    bot(power={"state": "battery", "volts": volts}, curve=CURVE)
    power = power_panel.reading(now=NOW)
    assert power["minutes_left"] == minutes
    assert power["battery_level"] == pytest.approx(level)
    assert power["estimated"] is True
    assert power.get("minutes_left_is_floor", False) is (volts > 6.4)


def test_no_estimate_while_plugged_in_or_without_a_curve_or_over_a_measured_level(bot):
    for power, curve in (({"state": "plugged", "volts": 7.3}, CURVE), ({"state": "battery", "volts": 6.3}, None)):
        bot(power=power, curve=curve)
        assert not {"minutes_left", "battery_level", "estimated"} & set(power_panel.reading(now=NOW))
    bot(power={"state": "battery", "volts": 6.3, "battery_level": 0.9}, curve=CURVE)
    assert power_panel.reading(now=NOW)["battery_level"] == 0.9
    assert "estimated" not in power_panel.reading(now=NOW)


def test_the_record_matches_the_spec_shape(bot):
    schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
    shape = schema["$defs"]["health"]
    assert schema["properties"]["health"] == {"$ref": "#/$defs/health"}
    bot(
        health={
            "updated_at": NOW,
            "fan": {"state": "ok", "percent": 30},
            "cpu_percent": 1,
            "memory_percent": 2,
            "disk_percent": 3,
            "motor_temperatures": [{"name": "left wheel", "celsius": 44.0, "hot_threshold_c": 75.0}],
        },
        power={"state": "battery", "volts": 6.5, "updated_at": NOW},
        curve=CURVE,
        caps=("health_panel", "power", "motor_temperature"),
    )
    record = health_record.record(now=NOW)
    assert set(record) == set(shape["properties"])
    assert set(record["power"]) <= set(schema["$defs"]["power"]["properties"])
    assert shape["$defs"] if "$defs" in shape else True


def test_facts_are_data_a_companion_can_phrase_never_sentences_of_ours(bot):
    bot(
        health={
            "temperatures": [{"name": "processor", "celsius": 72}],
            "checks": [{"name": "Camera", "state": "failed", "message": "No picture.", "advice": "Restart."}],
        },
        power={"state": "battery", "volts": 6.2},
        curve=CURVE,
    )
    facts = health_record.facts(health_record.record(now=NOW))
    by_topic = {f["topic"]: f for f in facts}
    assert by_topic["power"] == {"topic": "power", "state": "battery", "battery_percent": 40, "minutes_left": 30, "estimate": True}
    assert by_topic["temperature"] == {"topic": "temperature", "name": "processor", "celsius": 72.0, "state": "warn"}
    assert by_topic["part"] == {"topic": "part", "name": "Camera", "state": "failed", "reason": "No picture.", "advice": "Restart."}
    assert by_topic["overall"] == {"topic": "overall", "state": "failed"}
    assert by_topic["fan"] == {"topic": "fan", "state": "unknown"}


def test_the_panel_follows_the_health_panel_capability(bot):
    bot(caps=())
    assert health_record.panel() == ""
    assert "/api/resources" not in home_page.page("<svg></svg>")
    bot()
    page = home_page.page("<svg></svg>")
    assert 'id="resources"' in page and "/api/resources" in page
    assert "innerHTML" not in page


@pytest.mark.parametrize("health", [None, {"updated_at": NOW - 600}])
def test_a_silent_or_old_health_reader_is_never_hidden_behind_good_power(bot, health):
    bot(health={}, power={"state": "plugged"})
    seams.set_health_source(lambda: health)
    assert health_record.record(now=NOW)["state"] == "unknown"


def test_a_failing_robot_check_reader_shows_as_an_unknown_part(bot):
    bot(power={"state": "plugged"})

    def broken():
        raise OSError("no link")

    seams.set_robot_health(broken)
    record = health_record.record(now=NOW)
    assert record["state"] == "unknown"
    assert record["checks"][0]["state"] == "unknown" and record["checks"][0]["advice"]


def test_facts_carry_fan_speed_and_usage(bot):
    bot(health={"fan": {"state": "ok", "rpm": 2400}, "cpu_percent": 12, "disk_percent": 80})
    facts = health_record.facts(health_record.record(now=NOW))
    assert {"topic": "fan", "state": "ok", "rpm": 2400.0} in facts
    assert {"topic": "cpu", "percent": 12.0} in facts and {"topic": "disk", "percent": 80.0} in facts


def test_the_bodys_low_battery_voltages_pass_through_power_and_the_record(bot):
    bot(power={"state": "battery", "volts": 6.3, "warn_volts": 6.1, "urgent_volts": 6.0})
    for power in (power_panel.reading(now=NOW), health_record.record(now=NOW)["power"]):
        assert (power["warn_volts"], power["urgent_volts"]) == (6.1, 6.0)
    bot(power={"state": "battery", "warn_volts": -1, "urgent_volts": "6"})
    assert not {"warn_volts", "urgent_volts"} & set(power_panel.reading(now=NOW))
    shape = json.loads(SCHEMA.read_text(encoding="utf-8"))["$defs"]["power"]["properties"]
    assert shape["warn_volts"]["minimum"] == shape["urgent_volts"]["minimum"] == 0


def test_a_failing_power_reader_is_logged_not_swallowed(bot, monkeypatch, caplog):
    bot(health=None, power={"state": "battery"})

    def boom(now=None):
        raise RuntimeError("reader broke")

    monkeypatch.setattr(power_panel, "reading", boom)
    with caplog.at_level("WARNING"):
        record = health_record.record()
    assert record["power"] == {"state": "unknown"}
    assert "power" in caplog.text.lower()


def test_h10_hot_motor_temperature_is_recorded_and_shown_only_with_capability(bot):
    bot(
        health={"updated_at": NOW, "motor_temperatures": [{"name": "left wheel", "celsius": 81.0, "hot_threshold_c": 75.0}]},
        caps=("health_panel", "motor_temperature"),
    )
    record = health_record.record(now=NOW)
    assert record["motor_temperatures"] == [{"name": "left wheel", "celsius": 81.0, "hot_threshold_c": 75.0, "hot": True}]
    panel = health_record.panel()
    assert "motor_temperatures" in panel and "motor temperature" in panel.lower()

    bot(
        health={"updated_at": NOW, "motor_temperatures": [{"name": "left wheel", "celsius": 81.0, "hot_threshold_c": 75.0}]},
        caps=("health_panel",),
    )
    assert "motor_temperatures" not in health_record.record(now=NOW)
