"""The shared power section: one record (``spec`` ``RobotState.$defs.power``), one seam and one panel, shown only to a bot with ``power``."""

from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

import pytest

from maipai_bot_host import capabilities, home_page, identity, power_panel, seams

SCHEMA = Path(__file__).resolve().parents[2] / "spec" / "schemas" / "robot-state.schema.json"
NOW = 1_800_000_000.0


@pytest.fixture
def source():
    """Set the bot's power source for one test and put everything back after it."""
    before = identity._current

    def set_up(reading, *, declared: bool = True):
        identity.configure(
            identity.BotIdentity(
                command="demo",
                api_prefix="/api/demo",
                settings_port_env="MAIPAI_DEMO_PORT",
                capabilities=frozenset({"power"} if declared else set()),
            )
        )
        seams.set_power_source(reading if reading is None or callable(reading) else lambda: reading)

    yield set_up
    seams.set_power_source(None)
    identity._current = before


def test_power_is_a_known_capability():
    assert "power" in capabilities.KNOWN


def test_a_measured_reading_becomes_the_record(source):
    source({"state": "battery", "volts": 6.5, "battery_level": 0.62, "updated_at": NOW - 5})
    assert power_panel.reading(now=NOW) == {
        "state": "battery",
        "volts": 6.5,
        "battery_level": 0.62,
        "updated_at": "2027-01-15T07:59:55Z",
    }


def test_nothing_is_made_up_when_it_is_not_measured(source):
    source({"state": "plugged"})
    assert power_panel.reading(now=NOW) == {"state": "plugged"}


@pytest.mark.parametrize("bad", [None, {}, {"state": "charging"}, "plugged"])
def test_a_missing_or_odd_answer_is_unknown(source, bad):
    source(bad)
    assert power_panel.reading(now=NOW) == {"state": "unknown"}


def test_no_source_and_a_failing_source_are_unknown(source):
    source(None)
    assert power_panel.reading(now=NOW) == {"state": "unknown"}

    def broken():
        raise OSError("no file")

    source(broken)
    assert power_panel.reading(now=NOW) == {"state": "unknown"}


@pytest.mark.parametrize("value", [-1, 1.5, float("nan"), "62", True])
def test_a_level_outside_zero_to_one_is_dropped(source, value):
    source({"state": "battery", "battery_level": value, "volts": value})
    record = power_panel.reading(now=NOW)
    assert "battery_level" not in record
    assert record["state"] == "battery"


@pytest.mark.parametrize("when", [NOW - 121, "2020-01-01T00:00:00Z"])
def test_an_old_reading_is_unknown_and_keeps_its_time(source, when):
    source({"state": "plugged", "volts": 7.3, "updated_at": when})
    record = power_panel.reading(now=NOW)
    assert record["state"] == "unknown"
    assert set(record) == {"state", "updated_at"}


def test_the_record_matches_the_spec_shape(source):
    schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
    shape = schema["$defs"]["power"]
    assert schema["properties"]["power"] == {"$ref": "#/$defs/power"}
    source({"state": "low", "volts": 6.1, "battery_level": 0.05, "updated_at": NOW})
    record = power_panel.reading(now=NOW)
    assert set(record) == {"state", "volts", "battery_level", "updated_at"}
    assert set(record) <= set(shape["properties"])
    assert set(shape["required"]) == {"state"}
    assert tuple(shape["properties"]["state"]["enum"]) == power_panel.STATES


def test_the_panel_is_drawn_only_for_a_bot_with_power(source):
    source({"state": "plugged"}, declared=False)
    assert power_panel.panel() == ""
    assert "/api/power" not in home_page.page("<svg></svg>")
    source({"state": "plugged"})
    page = home_page.page("<svg></svg>")
    assert 'id="power"' in page and "/api/power" in page
    assert page.index('id="power"') < page.index("</main>")
    assert "innerHTML" not in page


def shown(record: dict) -> dict:
    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    script = power_panel.panel().split("<script>", 1)[1].split("</script>", 1)[0]
    source_js = (
        "const byId={};global.document={getElementById:id=>byId[id]||(byId[id]={textContent:'',hidden:true,className:''})};"
        f"global.setInterval=()=>0;global.fetch=async()=>({{ok:true,json:async()=>({json.dumps(record)})}});\n{script}\n"
        "setImmediate(()=>setImmediate(()=>process.stdout.write(JSON.stringify(byId))));"
    )
    out = subprocess.run([node, "-e", source_js], capture_output=True, text=True, timeout=30, check=True).stdout
    return json.loads(out)


@pytest.mark.parametrize(
    ("state", "words"),
    [("plugged", "Plugged in"), ("battery", "On battery"), ("low", "Battery low"), ("unknown", "Power unknown")],
)
def test_the_panel_says_the_state_in_plain_words(source, state, words):
    source({"state": state})
    seen = shown({"state": state})
    assert seen["power-state"]["textContent"] == words
    assert seen["power"]["hidden"] is False


def test_a_percentage_is_shown_only_when_measured(source):
    source({"state": "battery"})
    assert "%" not in shown({"state": "battery"})["power-level"]["textContent"]
    assert shown({"state": "battery", "battery_level": 0.62})["power-level"]["textContent"] == "62%"
