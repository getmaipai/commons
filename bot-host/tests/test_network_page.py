"""The shared Network page (docs/plans/network-page-shared.md): one document built from the health document plus a bot's seam, an allowlist on
what leaves it, admin-only routes, and a Tailscale key masked. Addresses in fixtures are 192.0.2.x, 100.64.0.x and example.com."""

from __future__ import annotations

import json
from typing import Any

import pytest

from maipai_bot_host import capabilities, identity, network_page, seams
from maipai_bot_host.settings_backend import BackendDeps, SettingsBackendBase

DOC: dict[str, Any] = {
    "state": "degraded",
    "summary": "Working, with 1 thing to watch: Home is slow to answer.",
    "advice": ["Check that the home computer is on, then try again."],
    "checks": [
        {"name": "Home", "state": "warn", "message": "Home is slow to answer.", "advice": "Check that the home computer is on."},
        {"name": "Mic", "state": "ok", "message": "The microphone works."},
        {"name": "Cam", "state": "failed", "message": "The camera did not answer.", "advice": "Unplug the camera and plug it in again."},
    ],
    "units": [
        {"unit": "robot-1", "name": "Bruno", "connected": True, "message": "Bruno: connected."},
        {"unit": "robot-2", "name": "", "connected": False, "message": "robot-2: not connected yet."},
    ],
}


@pytest.fixture
def supported(bot, monkeypatch):
    monkeypatch.setattr(identity, "declared_capabilities", lambda: frozenset({network_page.CAPABILITY}))
    saved = seams.network_facts
    yield
    seams.network_facts = saved


def backend() -> SettingsBackendBase:
    return SettingsBackendBase(BackendDeps(health=lambda: DOC), host_address="192.0.2.10:8051")


def api(path: str) -> str:
    return identity.current().api_prefix + path


def test_the_capability_is_known_and_has_a_guard_module():
    assert network_page.CAPABILITY in capabilities.KNOWN
    from maipai_bot_host import behavior_guard

    assert behavior_guard.CAPABILITY_MODULES[network_page.CAPABILITY] == ("maipai_bot_host.network_page",)


def test_the_view_comes_from_the_health_document(supported):
    seams.set_network_facts(None)
    view = network_page.view(DOC)
    assert view["summary"] == DOC["summary"] and view["fix"] == DOC["advice"][0]
    assert [c["state"] for c in view["checks"]] == ["warn", "ok", "fail"]  # failed becomes fail
    assert view["checks"][2]["line"] == "The camera did not answer."
    assert view["robots"] == [{"name": "Bruno", "id": "robot-1", "online": True}, {"name": "robot-2", "id": "robot-2", "online": False}]
    assert view["away"] is None and view["address"] == ""


def test_a_seam_adds_steps_robots_and_the_away_card_and_only_allowed_fields_leave(supported):
    seams.set_network_facts(
        lambda: {
            "checks": [{"state": "ok", "line": "The route to Home answers.", "secret": "x"}],
            "address": "192.0.2.10",
            "away": {
                "phase": "on",
                "line": "On your private network.",
                "address": "100.64.0.1",
                "can_toggle": True,
                "can_setup": False,
                "key": "tskey-abc",
            },
            "token": "nope",
        }
    )
    view = network_page.view(DOC)
    assert set(view) == {"checks", "summary", "fix", "robots", "address", "away"}
    assert view["checks"][-1] == {"state": "ok", "line": "The route to Home answers."}
    assert view["away"] == {
        "phase": "on",
        "line": "On your private network.",
        "address": "100.64.0.1",
    }
    assert "tskey" not in json.dumps(view) and "nope" not in json.dumps(view)


def test_an_address_that_is_not_an_address_is_dropped(supported):
    seams.set_network_facts(lambda: {"address": "not an address", "away": {"phase": "on", "line": "x", "address": "999.1.1.1"}})
    view = network_page.view(DOC)
    assert view["address"] == "" and view["away"]["address"] == ""


def test_a_seam_that_raises_gives_a_plain_sentence_and_no_extra_steps(supported):
    def boom():
        raise RuntimeError("secret detail 100.64.0.9")

    seams.set_network_facts(boom)
    view = network_page.view(DOC)
    assert "secret detail" not in json.dumps(view)
    assert view["checks"][-1]["state"] == "warn" and "try again" in view["checks"][-1]["line"].lower()


def test_a_key_shaped_value_is_masked_in_every_free_text_field(supported):
    seams.set_network_facts(
        lambda: {
            "checks": [{"state": "ok", "line": "joined with tskey-auth-abc123"}],
            "away": {"phase": "on", "line": "key tskey-auth-xyz was used", "address": "100.64.0.1"},
        }
    )
    doc = dict(DOC, summary="oops TSKEY-auth-q", advice=["use tskey-auth-z now"])
    assert "tskey" not in json.dumps(network_page.view(doc)).lower()


def test_a_robot_keeps_its_id_so_two_units_can_be_told_apart(supported):
    view = network_page.view(
        {"checks": [], "units": [{"unit": "robot-1", "name": "Rover", "connected": True}], "summary": "", "advice": []}
    )
    assert view["robots"] == [{"name": "Rover", "id": "robot-1", "online": True}]


def test_the_routes_answer_an_admin_and_refuse_everyone_else(supported):
    b = backend()
    status, _, body = b.route_get(api("/network"), "en", True)
    assert status == 200 and json.loads(body)["summary"] == DOC["summary"]
    status, _, body = b.route_get(api("/network"), "en", False)
    assert status == 403 and "admin" in json.loads(body)["error"].lower() or status == 403
    assert b.route_post(api("/network/check"), {}, False)[0] == 403
    assert b.route_post(api("/network/check"), {}, True)[0] == 200


def test_a_bot_that_does_not_declare_the_capability_has_no_route(bot, monkeypatch):
    monkeypatch.setattr(identity, "declared_capabilities", lambda: frozenset())
    assert backend().route_get(api("/network"), "en", True) is None
    assert backend().route_post(api("/network/check"), {}, True) is None


def test_the_page_module_is_shared_and_names_no_bot():
    from maipai_bot_host import settings_ui

    (module,) = settings_ui.shared("network")
    assert "__API__/network" in module.JS
    low = module.JS.lower()
    assert "stackchan" not in low and "reachy" not in low and "tskey" not in low


def test_the_rows_go_on_the_bots_network_page_or_on_its_system_page():
    from maipai_bot_host import settings_ui

    js = settings_ui.shared("network")[0].JS
    assert "const NETP=FRONT.network?'network':'system'" in js
    assert "page:'network'" not in js and "DETAIL['network/" not in js and "nav('network'" not in js
    assert "DETAIL[NETP+'/check']" in js and "detailHead(T('nw.check'),NETP)" in js
