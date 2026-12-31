import json
from pathlib import Path

from maipai_bot_host.link import role_ports

SPEC = Path(__file__).resolve().parents[2] / "spec/vocab/robot-network.json"


def test_packaged_table_matches_spec():
    assert role_ports.TABLE.read_bytes() == SPEC.read_bytes(), "copy spec/vocab/robot-network.json over link/data/robot-network.json"


def test_urgent_routes_are_in_the_table():
    assert any(route["path"].startswith("/api/urgent/cues") for route in role_ports.ROUTES)


def test_hub_ports_needs_no_table_from_the_body(tmp_path):
    ports = role_ports.HubPorts("http://192.0.2.20:8787", state_path=tmp_path / "p.json")
    assert ports.routes == json.loads(SPEC.read_text())["routes"]
