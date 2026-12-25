"""A small body reports only what it measured: the power record and the health record from its own numbers (no seams, no percentage)."""

from __future__ import annotations

from maipai_bot_host import health_record, power_panel

NOW = 1_800_000_000.0
CURVE = ((6.0, 7), (6.1, 12), (6.2, 30), (6.3, 50), (6.4, 60))
LIMITS = {"temp_warn_c": 75.0, "temp_failed_c": 85.0, "warn_volts": 6.1, "urgent_volts": 6.0}


def power(volts, state="battery", at=NOW - 5):
    raw = {"state": state, "volts": volts, "updated_at": at, "warn_volts": 6.1, "urgent_volts": 6.0}
    return power_panel.reading_from(raw, NOW, CURVE, stale_s=60.0)


def test_power_on_battery_has_a_guessed_time_left_and_no_percentage():
    p = power(6.2)
    assert p["state"] == "battery" and p["volts"] == 6.2 and p["warn_volts"] == 6.1 and p["urgent_volts"] == 6.0
    assert p["minutes_left"] == 30 and p["estimated"] is True and "minutes_left_is_floor" not in p
    assert p["updated_at"].endswith("Z") and "battery_level" not in p


def test_time_left_follows_the_one_discharge_run():
    left = {v: power(v)["minutes_left"] for v in (6.6, 6.4, 6.3, 6.25, 6.2, 6.1, 6.0, 5.8)}
    assert left == {6.6: 60, 6.4: 60, 6.3: 50, 6.25: 40, 6.2: 30, 6.1: 12, 6.0: 7, 5.8: 7}
    assert power(6.5)["minutes_left_is_floor"] is True


def test_plugged_has_no_time_left_and_a_stale_reading_is_unknown():
    plugged = power(7.3, "plugged")
    assert "minutes_left" not in plugged and "estimated" not in plugged
    assert power(6.2, at=NOW - 120)["state"] == "unknown"


def _health(p, system, motors=()):
    raw = health_record.measurements_raw(p, system, motors, NOW, **LIMITS)
    return health_record.record_from(raw, p, NOW, power_measured=False, temp_warn_c=75.0, temp_failed_c=85.0)


def test_health_reports_only_what_was_measured():
    h = _health(power(6.0, "low"), {"cpu_temp": 81.0, "disk": 50.0})
    assert h["state"] == "failed"  # 6.0 volts needs power now
    assert h["temperatures"] == [{"name": "processor", "celsius": 81.0, "state": "warn"}]
    assert h["disk_percent"] == 50.0 and "cpu_percent" not in h and "memory_percent" not in h and "fan" not in h
    names = {c["name"]: c for c in h["checks"]}
    assert names["power"]["state"] == "failed" and names["power"]["advice"]
    assert names["motors"]["state"] == "ok" and "memory" not in names


def test_a_stuck_motor_fails_the_record_and_an_unreadable_voltage_is_unknown_not_ok():
    h = _health(None, {}, motors=["right_antenna"])
    assert h["power"] == {"state": "unknown"} and h["temperatures"] == []
    assert h["state"] == "failed" and "right antenna" in [c for c in h["checks"] if c["name"] == "motors"][0]["message"]
    assert _health(None, {})["state"] == "unknown"  # nothing says the robot is fine while its voltage cannot be read
    assert _health(power(7.3, "plugged"), {"cpu_temp": 50.0})["state"] == "ok"
