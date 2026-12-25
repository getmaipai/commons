import json
from pathlib import Path

import pytest

from maipai_bot_host.link import role_ports

ROUTES = json.loads((Path(__file__).resolve().parents[2] / "spec/vocab/robot-network.json").read_text())["routes"]


@pytest.mark.parametrize(
    "method,path,role",
    [
        ("GET", "/api/voice/duplex", "voice"),
        ("POST", "/api/music/identify", "voice"),
        ("POST", "/api/stt/transcribe", "voice"),
        ("GET", "/api/stt/stream", "voice"),
        ("POST", "/api/tts", "voice"),
        ("POST", "/api/turn", "control"),
        ("PUT", "/api/devices/me/checkin", "control"),
        ("GET", "/api/devices/me/assets/clip-bundle", "control"),
        ("POST", "/api/devices/me/vision", "vision"),
        ("POST", "/api/devices/me/survey/abc/frame", "vision"),
    ],
)
def test_route_roles(method, path, role):
    assert role_ports.role_for(method, path, ROUTES) == role


def test_stock_lan_keeps_single_base(tmp_path):
    ports = role_ports.HubPorts("http://192.0.2.20:8787", ROUTES, state_path=tmp_path / "ports.json")
    assert ports.base_for("voice") == "http://192.0.2.20:8787"


def test_reads_ports_map_and_sets_origin(tmp_path):
    class Reply:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            pass

        def read(self):
            return b'{"ports":{"voice":62912,"vision":62913,"avatar":62914}}'

    ports = role_ports.HubPorts("http://home.example.com:62910", ROUTES, opener=lambda *a, **k: Reply(), state_path=tmp_path / "ports.json")
    target = ports.base_for("voice")
    assert target == "http://home.example.com:62912"
    from urllib.request import Request

    request = Request(target + "/api/voice/duplex", headers={"Origin": target})
    from urllib.parse import urlsplit

    assert request.get_header("Origin") == f"{urlsplit(request.full_url).scheme}://{request.host}"


def test_refusal_refreshes_and_retries(tmp_path):
    calls = []

    def opener(request, **kwargs):
        calls.append(request.full_url)
        if len(calls) == 1:
            raise ConnectionError("refused")

        class Reply:
            def __enter__(self):
                return self

            def __exit__(self, *args):
                pass

            def read(self):
                return b'{"ports":{"voice":62912}}'

        return Reply()

    ports = role_ports.HubPorts("http://home.example.com:62910", ROUTES, opener=opener, state_path=tmp_path / "ports.json")
    # Prime an expired/incorrect lease, then the failed request refreshes from the control port.
    ports.ports = {"voice": 62911}
    ports.open_role("GET", "/api/voice/duplex", timeout=1)
    assert calls == [
        "http://home.example.com:62911/api/voice/duplex",
        "http://home.example.com:62910/api/devices/me/hub-endpoints",
        "http://home.example.com:62912/api/voice/duplex",
    ]


def test_refresh_carries_the_credentials_the_gateway_needs(tmp_path):
    seen = []

    class Reply:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            pass

        def read(self):
            return b'{"ports":{"voice":62912}}'

    def opener(request, **kwargs):
        seen.append(dict(request.header_items()))
        return Reply()

    ports = role_ports.HubPorts(
        "http://home.example.com:62910",
        ROUTES,
        opener=opener,
        state_path=tmp_path / "ports.json",
        auth_headers=lambda: {"Cookie": "session=abc"},
    )
    assert ports.base_for("voice") == "http://home.example.com:62912"
    assert seen[0]["Cookie"] == "session=abc"
    assert seen[0]["Origin"] == "http://home.example.com:62910"


def test_refresh_without_a_credential_source_sends_none(tmp_path):
    seen = []

    class Reply:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            pass

        def read(self):
            return b'{"ports":{"voice":62912}}'

    ports = role_ports.HubPorts(
        "http://home.example.com:62910",
        ROUTES,
        opener=lambda r, **k: seen.append(dict(r.header_items())) or Reply(),
        state_path=tmp_path / "p.json",
    )
    ports.base_for("voice")
    assert "Cookie" not in seen[0]
