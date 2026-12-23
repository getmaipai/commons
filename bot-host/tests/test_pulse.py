"""The shared pulse: full on change, keepalive otherwise, last gasp, and a record that fits the spec schema."""

import json
import re
import threading
from pathlib import Path

import pytest

from maipai_bot_host import pulse as p


class Clock:
    def __init__(self) -> None:
        self.t = 1000.0

    def __call__(self) -> float:
        return self.t


class Body:
    def __init__(self) -> None:
        self.power = {"source": "battery", "decivolts": 72, "flag": "ok"}
        self.posture = "upright"
        self.activity = "awake"
        self.place = "dock"
        self.link = {"signal": "strong", "path": "home"}
        self.health = {"state": "ok"}
        self.conditions: list[str] = []

    def seams(self) -> p.Seams:
        return p.Seams(
            power=lambda: self.power,
            posture=lambda: self.posture,
            activity=lambda: self.activity,
            place=lambda: self.place,
            link=lambda: self.link,
            health=lambda: self.health,
            conditions=lambda: self.conditions,
        )


def make(body: Body | None = None, **kwargs):
    body = body or Body()
    clock = Clock()
    return (
        body,
        clock,
        p.Pulse(body.seams(), version="0.61.0", boot_reason="power_on", clock=lambda: 1_800_000_000.0 + clock.t, monotonic=clock, **kwargs),
    )


def test_first_pulse_is_full_with_version_and_boot_reason():
    _, _, pulse = make()
    first = pulse.next()
    assert first["seq"] == 0 and first["version"] == "0.61.0" and first["boot_reason"] == "power_on"
    assert first["power"] == {"source": "battery", "decivolts": 72, "flag": "ok"}
    assert first["posture"] == "upright" and first["place"] == "dock" and first["conditions"] == []
    assert first["ts"].endswith("Z")


def test_nothing_is_sent_until_the_keepalive_is_due_and_a_keepalive_is_seq_and_ts_only():
    _, clock, pulse = make()
    pulse.next()
    clock.t += p.KEEPALIVE_S - 1
    assert pulse.next() is None
    clock.t += 1
    assert set(pulse.next()) == {"seq", "ts"}
    assert pulse.next() is None


def test_a_change_sends_a_full_pulse_at_once_without_the_version():
    body, clock, pulse = make()
    pulse.next()
    clock.t += 3
    body.posture = "on_side"
    body.conditions = ["tipped"]
    record = pulse.next()
    assert record["posture"] == "on_side" and record["conditions"] == ["tipped"] and record["seq"] == 1
    assert "version" not in record and "boot_reason" not in record
    assert record["uptime_s"] == 3


def test_a_battery_that_only_drifts_is_not_a_change():
    body, clock, pulse = make()
    pulse.next()
    body.power = {"source": "battery", "decivolts": 73, "flag": "ok"}
    assert pulse.next() is None
    body.power = {"source": "battery", "decivolts": 70, "flag": "ok"}
    assert pulse.next()["power"]["decivolts"] == 70


def test_a_low_battery_slows_the_keepalive_to_sixty_seconds():
    body, clock, pulse = make()
    pulse.next()
    body.power = {"source": "battery", "decivolts": 61, "flag": "low"}
    assert pulse.next()["power"]["flag"] == "low"
    clock.t += p.KEEPALIVE_S + 1
    assert pulse.next() is None
    clock.t += p.LOW_KEEPALIVE_S
    assert set(pulse.next()) == {"seq", "ts"}


def test_a_seam_that_cannot_tell_or_raises_leaves_its_field_out():
    body = Body()
    body.posture = None
    body.place = "3.2,1.4"  # coordinates are never sent
    body.power = {"source": "sun"}

    def broken():
        raise RuntimeError("sensor gone")

    pulse = p.Pulse(p.Seams(power=lambda: body.power, posture=lambda: body.posture, place=lambda: body.place, health=broken))
    record = pulse.next()
    assert set(record) == {"seq", "ts", "uptime_s"}


def test_last_gasp_is_a_full_pulse_with_the_reason_and_refuses_an_unknown_one():
    body, _, pulse = make()
    pulse.next()
    body.power = {"source": "battery", "decivolts": 60, "flag": "critical"}
    gasp = pulse.last_gasp("critical_battery")
    assert gasp["last_gasp"] == "critical_battery" and gasp["power"]["flag"] == "critical" and gasp["seq"] == 1
    with pytest.raises(ValueError, match="Use one of"):
        pulse.last_gasp("bored")


def test_reconnected_makes_the_next_pulse_full_again_with_the_version():
    _, _, pulse = make()
    pulse.next()
    pulse.reconnected()
    record = pulse.next()
    assert record["version"] == "0.61.0" and "power" in record


def test_sender_sends_what_is_due_and_a_failed_send_is_followed_by_a_full_pulse():
    body, clock, pulse = make()
    sent: list[dict] = []
    answers = [True, False, True]

    def send(record):
        sent.append(record)
        return answers[len(sent) - 1]

    sender = p.PulseSender(pulse, send, threading.Event(), monotonic=clock)
    assert sender.tick() is True
    assert sender.tick() is None
    clock.t += p.KEEPALIVE_S
    assert sender.tick() is False  # the keepalive did not arrive
    assert sender.tick() is None  # a failed send is not tried again at once
    clock.t += p.RETRY_S
    assert sender.tick() is True
    assert set(sent[1]) == {"seq", "ts"} and "power" in sent[2] and sent[2]["version"] == "0.61.0"
    assert [r["seq"] for r in sent] == [0, 1, 2]


def test_sender_survives_a_send_that_raises_and_can_send_a_last_gasp():
    _, _, pulse = make()
    calls: list[dict] = []

    def send(record):
        calls.append(record)
        if len(calls) == 1:
            raise OSError("no route to the hub")
        return True

    sender = p.PulseSender(pulse, send, threading.Event())
    assert sender.tick() is False
    assert sender.last_gasp("shutting_down") is True
    assert calls[-1]["last_gasp"] == "shutting_down"


def test_a_hub_without_the_pulse_route_is_asked_again_only_every_ten_minutes():
    _, clock, pulse = make()
    tries: list[dict] = []

    class Response:
        status_code = 404

    class Session:
        def put(self, url, json, headers, timeout):
            tries.append(json)
            return Response()

    sender = p.PulseSender(pulse, p.poster(lambda: ("c", "https://hub.example.com"), session=Session()), threading.Event(), monotonic=clock)
    assert sender.tick() is False
    for _ in range(100):
        clock.t += 5
        assert sender.tick() is None
    clock.t += p.NO_ROUTE_RETRY_S
    assert sender.tick() is False
    assert len(tries) == 2 and "version" in tries[1]
    assert sender.last_gasp("shutting_down") is False and len(tries) == 3  # a last gasp never waits


def test_poster_puts_the_record_on_the_pulse_route_with_the_session_cookie():
    seen = {}

    class Response:
        status_code = 204

    class Session:
        def put(self, url, json, headers, timeout):
            seen.update(url=url, json=json, headers=headers)
            return Response()

    send = p.poster(lambda: ("cookie-value", "https://hub.example.com/"), session=Session())
    assert send({"seq": 1, "ts": "2026-12-23T12:00:00Z"}) is True
    assert seen["url"] == "https://hub.example.com/api/devices/me/pulse"
    assert seen["headers"] == {"Cookie": "session=cookie-value"}


def _errors(value, schema, where="pulse"):
    """The part of JSON Schema that robot-pulse.schema.json uses, so this test needs no extra package."""
    found = []
    if "enum" in schema and value not in schema["enum"]:
        found.append(f"{where}: {value!r} is not one of {schema['enum']}")
    kind = schema.get("type")
    if kind == "object" or "properties" in schema:
        if not isinstance(value, dict):
            return [f"{where}: not an object"]
        found += [f"{where}: {key} is missing" for key in schema.get("required", []) if key not in value]
        for key, item in value.items():
            if key not in schema["properties"]:
                found.append(f"{where}: {key} is not in the record")
            else:
                found += _errors(item, schema["properties"][key], f"{where}.{key}")
    elif kind == "integer":
        if (
            not isinstance(value, int)
            or isinstance(value, bool)
            or value < schema.get("minimum", value)
            or value > schema.get("maximum", value)
        ):
            found.append(f"{where}: {value!r} is not an integer in range")
    elif kind == "string":
        if not isinstance(value, str) or len(value) > schema.get("maxLength", 10**6) or len(value) < schema.get("minLength", 0):
            found.append(f"{where}: {value!r} is not a string of the right length")
        elif "pattern" in schema and not re.search(schema["pattern"], value):
            found.append(f"{where}: {value!r} does not fit {schema['pattern']}")
    elif kind == "array":
        if not isinstance(value, list) or len(value) > schema.get("maxItems", 10**6):
            return [f"{where}: not a list of the right size"]
        for index, item in enumerate(value):
            found += _errors(item, schema["items"], f"{where}[{index}]")
    return found


def test_every_record_fits_the_spec_schema():
    """The shared module and the spec record cannot drift: each built record validates against spec RobotPulse."""
    schema_file = Path(__file__).resolve().parents[2] / "spec" / "schemas" / "robot-pulse.schema.json"
    schema = json.loads(schema_file.read_text())
    body, clock, pulse = make()
    records = [pulse.next()]
    body.posture, body.place, body.health, body.conditions = (
        "on_side",
        "room-3",
        {"state": "fail", "failing": ["Motors", "power"]},
        ["tipped", "low_battery"],
    )
    body.power = {"source": "battery", "level": 12, "flag": "low"}
    records.append(pulse.next())
    clock.t += p.LOW_KEEPALIVE_S
    records.append(pulse.next())
    records.append(pulse.last_gasp("updating"))
    for record in records:
        assert _errors(record, schema) == [], record
    assert _errors({"seq": 1, "ts": "2026-12-23T12:00:00Z", "place": "3.2,1.4"}, schema) != []
    assert records[1]["health"] == {"state": "fail", "failing": ["motors", "power"]}
