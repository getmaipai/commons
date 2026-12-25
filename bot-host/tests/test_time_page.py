"""The shared Time page (docs/plans/time-page-shared.md): the view allowlist, the source rule before the seam, the Test answers, one probe at a time, admin-only
routes and the capability checked first. Addresses in fixtures are 192.0.2.x and example.com."""

from __future__ import annotations

import json
import threading
from typing import Any

import pytest

from maipai_bot_host import capabilities, i18n_time, identity, seams, sntp_probe, time_page
from maipai_bot_host.settings_backend import BackendDeps, SettingsBackendBase

RAW: dict[str, Any] = {
    "source": "time.example.com",
    "state": "synced",
    "line": "Last synced 2 minutes ago, 4 ms off",
    "supported": True,
    "age_s": 120,
    "offset_ms": 4,
    "secret": "nope",
    "zone": {"id": "UTC", "zones": [{"id": "UTC", "label": "UTC"}, {"id": "Etc/GMT+5", "label": "UTC-5"}]},
}


def backend() -> SettingsBackendBase:
    return SettingsBackendBase(BackendDeps(health=lambda: {}), host_address="192.0.2.10:8051")


def api(path: str) -> str:
    return identity.current().api_prefix + path


@pytest.fixture
def supported(bot, monkeypatch):
    monkeypatch.setattr(identity, "declared_capabilities", lambda: frozenset({time_page.CAPABILITY}))
    saved = (seams.time_read, seams.time_save_source, seams.time_save_zone)
    yield
    seams.time_read, seams.time_save_source, seams.time_save_zone = saved


def test_the_capability_is_known_and_has_a_guard_module():
    assert time_page.CAPABILITY in capabilities.KNOWN
    from maipai_bot_host import behavior_guard

    assert behavior_guard.CAPABILITY_MODULES[time_page.CAPABILITY] == ("maipai_bot_host.time_page", "maipai_bot_host.sntp_probe")


def test_the_view_keeps_only_allowed_fields_and_the_servers_come_from_commons(supported):
    seams.set_time_facts(lambda unit: RAW, None, None)
    view = time_page.view("robot-1")
    assert set(view) == {"source", "state", "line", "supported", "servers", "zone"}
    assert view["servers"][0] == {"address": "pool.ntp.org", "title": "NTP Pool"}
    assert "nope" not in json.dumps(view) and "age_s" not in view and "offset_ms" not in view
    assert view["zone"]["id"] == "UTC"


def test_an_unknown_state_is_not_passed_on_and_a_key_in_the_line_is_masked(supported):
    seams.set_time_facts(lambda unit: dict(RAW, state="<script>", line="joined with tskey-auth-abc"), None, None)
    view = time_page.view("robot-1")
    assert view["state"] == "unknown" and "tskey" not in json.dumps(view).lower()


def test_a_seam_that_raises_gives_one_plain_line(supported):
    def boom(unit: str) -> dict:
        raise RuntimeError("secret detail")

    seams.set_time_facts(boom, None, None)
    view = time_page.view("robot-1")
    assert view["supported"] is False and "secret detail" not in json.dumps(view) and "try again" in view["line"].lower()


def test_no_seam_means_no_controls(supported):
    seams.set_time_facts(None, None, None)
    assert time_page.view("")["supported"] is False


def test_a_bad_source_is_refused_before_the_bot_sees_it(supported):
    sent: list = []
    seams.set_time_facts(lambda unit: RAW, lambda unit, source: sent.append(source) or {"pushed": True}, None)
    for bad in ("", "a b", "x" * 64, "999.1.1.1", 7):
        status, reply = time_page.save_source({"source": bad})
        assert status == 400 and reply["error"], bad
    assert sent == []
    assert time_page.save_source({"source": "host", "unit": "robot-1", "lang": "en"})[0] == 200 and sent == ["host"]


def test_other_keys_are_refused_and_the_reply_is_allowlisted(supported):
    seams.set_time_facts(
        lambda unit: RAW,
        lambda unit, source: {"pushed": True, "message": "tskey-auth-abc saved", "secret": "x"},
        lambda u, z: {"pushed": True},
    )
    assert time_page.save_source({"source": "host", "key": "tskey-auth-abc"})[0] == 400
    status, reply = time_page.save_source({"source": "host"})
    assert status == 200 and set(reply) == {"ok", "pushed", "message"} and "tskey" not in json.dumps(reply)
    assert time_page.save_zone({"zone": "UTC", "extra": 1})[0] == 400
    assert time_page.save_zone({"zone": "UTC"})[0] == 200


def test_the_unit_is_cut_and_the_seam_may_refuse_it(supported):
    seen: list = []

    def save(unit: str, source: str) -> dict:
        seen.append(unit)
        raise time_page.Refused("That robot is not paired with this computer.")

    seams.set_time_facts(lambda unit: RAW, save, None)
    status, reply = time_page.save_source({"source": "host", "unit": "u" * 500})
    assert status == 400 and "not paired" in reply["error"] and len(seen[0]) <= 80


def test_a_save_that_fails_says_what_to_do_and_hides_the_cause(supported):
    def boom(unit: str, source: str) -> dict:
        raise RuntimeError("secret detail")

    seams.set_time_facts(lambda unit: RAW, boom, None)
    status, reply = time_page.save_source({"source": "host"})
    assert status == 502 and "secret detail" not in reply["error"] and "try again" in reply["error"].lower()


def test_without_a_save_function_the_change_is_refused_plainly(supported):
    seams.set_time_facts(lambda unit: RAW, None, None)
    assert time_page.save_source({"source": "host"})[0] == 404


def test_the_test_button_answers_in_plain_words(monkeypatch):
    monkeypatch.setattr(sntp_probe, "probe", lambda server, **kw: {"ok": True, "offset_ms": -12, "server": server})
    status, reply = time_page.run_test({"source": "time.example.com"})
    assert status == 200 and reply["offset_ms"] == -12 and "12 ms ahead of time.example.com" in reply["message"] and "reply" not in reply
    monkeypatch.setattr(sntp_probe, "probe", lambda server, **kw: {"ok": True, "offset_ms": 0, "server": server})
    assert "matches" in time_page.run_test({"source": "time.example.com"})[1]["message"]
    for error, text in (("no_answer", "No answer"), ("not_found", "not found"), ("bad_reply", "not the time")):
        monkeypatch.setattr(sntp_probe, "probe", lambda server, error=error, **kw: {"ok": False, "error": error, "server": server})
        assert text in time_page.run_test({"source": "time.example.com"})[1]["message"]


def test_the_test_of_this_computer_contacts_nothing(monkeypatch):
    monkeypatch.setattr(sntp_probe, "probe", lambda *a, **k: pytest.fail("host must not be probed"))
    assert "Nothing outside your home" in time_page.run_test({"source": "HOST"})[1]["message"]


def test_the_test_answers_in_spanish(monkeypatch):
    monkeypatch.setattr(sntp_probe, "probe", lambda server, **kw: {"ok": True, "offset_ms": 5, "server": server})
    assert "atrasado" in time_page.run_test({"source": "time.example.com", "lang": "es"})[1]["message"]


def test_a_bad_name_never_reaches_the_network(monkeypatch):
    monkeypatch.setattr(sntp_probe, "probe", lambda *a, **k: pytest.fail("a bad name must not be probed"))
    status, reply = time_page.run_test({"source": "not a name"})
    assert status == 400 and "server name" in reply["error"]


def test_only_one_probe_runs_at_a_time(monkeypatch):
    started, release = threading.Event(), threading.Event()

    def slow(server: str, **kw: Any) -> dict:
        started.set()
        release.wait(5)
        return {"ok": True, "offset_ms": 1, "server": server}

    monkeypatch.setattr(sntp_probe, "probe", slow)
    first: list = []
    t = threading.Thread(target=lambda: first.append(time_page.run_test({"source": "time.example.com"})))
    t.start()
    assert started.wait(5)
    status, reply = time_page.run_test({"source": "time.example.com"})
    assert status == 429 and "already running" in reply["error"]
    release.set()
    t.join(5)
    assert first[0][0] == 200


def test_the_picked_robot_reaches_the_seam_from_the_query(supported):
    asked: list = []
    seams.set_time_facts(lambda unit: asked.append(unit) or RAW, None, None)
    backend().route_get(api("/time"), "en", True, "unit=robot-1")
    assert asked == ["robot-1"]


def test_the_routes_answer_an_admin_and_refuse_everyone_else(supported, monkeypatch):
    monkeypatch.setattr(sntp_probe, "probe", lambda server, **kw: {"ok": True, "offset_ms": 1, "server": server})
    seams.set_time_facts(lambda unit: RAW, lambda unit, source: {"pushed": True}, lambda unit, zone: {"pushed": True})
    b = backend()
    status, _, body = b.route_get(api("/time"), "en", True, "unit=robot-1")
    assert status == 200 and json.loads(body)["source"] == "time.example.com"
    assert b.route_get(api("/time"), "en", False)[0] == 403
    for path, body_in in (("/time", {"source": "host"}), ("/time/zone", {"zone": "UTC"}), ("/time/test", {"source": "time.example.com"})):
        assert b.route_post(api(path), body_in, False)[0] == 403, path
        assert b.route_post(api(path), body_in, True)[0] == 200, path
    assert b.route_post(api("/time/zone"), {"zone": "UTC", "extra": 1}, True)[0] == 400
    assert b.route_post(api("/time"), {"source": "host", "extra": 1}, True)[0] == 400


def test_every_post_accepts_the_body_the_page_really_sends(supported, monkeypatch):
    # the kit's api() merges {lang} into every POST and the page adds {unit}: the three routes must take exactly that
    monkeypatch.setattr(sntp_probe, "probe", lambda server, **kw: {"ok": True, "offset_ms": 1, "server": server})
    seams.set_time_facts(lambda unit: RAW, lambda unit, source: {"pushed": True}, lambda unit, zone: {"pushed": True})
    b = backend()
    for path, field in (("/time", {"source": "host"}), ("/time/zone", {"zone": "UTC"}), ("/time/test", {"source": "time.example.com"})):
        status, reply = b.route_post(api(path), {"lang": "en", "unit": "robot-1", **field}, True)
        assert status == 200, (path, reply)
    from maipai_bot_host import settings_ui

    js = settings_ui.shared("time")[0].JS
    assert "timeBody({source:src})" in js and "timeBody({zone:e.target.value})" in js and "api('__API__/time/test',{source:t})" in js


def test_the_system_row_shows_a_short_value_for_the_clock(supported):
    from maipai_bot_host import settings_ui

    js = settings_ui.shared("time")[0].JS
    assert "x:['tm']" in js and "tm.this_computer" in js


def test_a_bot_that_does_not_declare_the_capability_has_no_route_and_no_import(bot, monkeypatch):
    import sys

    monkeypatch.setattr(identity, "declared_capabilities", lambda: frozenset())
    monkeypatch.delitem(sys.modules, "maipai_bot_host.time_page", raising=False)
    assert backend().route_get(api("/time"), "en", True) is None
    assert backend().route_post(api("/time/test"), {"source": "host"}, True) is None
    assert "maipai_bot_host.time_page" not in sys.modules


def test_the_page_module_is_shared_names_no_bot_and_carries_both_disclosures():
    from maipai_bot_host import settings_ui

    (module,) = settings_ui.shared("time")
    assert "__API__/time" in module.JS
    low = module.JS.lower()
    assert "stackchan" not in low and "reachy" not in low and "tskey" not in low
    assert "tm.privacy_public" in module.JS and "tm.privacy_default" in module.JS
    for words in (i18n_time.EN, i18n_time.ES):
        assert words["tm.privacy_public"] and words["tm.privacy_default"]


def test_a_zone_the_robot_does_not_offer_never_reaches_the_bot(supported):
    sent: list = []
    seams.set_time_facts(lambda unit: RAW, None, lambda unit, zone: sent.append(zone) or {"pushed": True})
    for bad in ("../../etc/passwd", "$(reboot)", "Mars/Base", "utc ", "", 7):
        status, reply = time_page.save_zone({"zone": bad, "unit": "robot-1"})
        assert status == 400 and reply["error"], bad
    assert sent == []
    assert time_page.save_zone({"zone": "Etc/GMT+5", "unit": "robot-1", "lang": "en"})[0] == 200 and sent == ["Etc/GMT+5"]


def test_a_failing_socket_gives_the_plain_no_answer_result(monkeypatch):
    monkeypatch.setattr(sntp_probe, "_resolve", lambda host, port, wait: (2, ("192.0.2.9", 123)))

    def boom(*a, **k):
        raise OSError("too many open files")

    monkeypatch.setattr(sntp_probe.socket, "socket", boom)
    assert sntp_probe.probe("time.example.com") == {"ok": False, "error": "no_answer", "server": "time.example.com"}


def test_a_new_test_is_refused_while_the_last_lookup_still_hangs(monkeypatch):
    release = threading.Event()
    hung = threading.Thread(target=lambda: release.wait(5), daemon=True)
    hung.start()
    monkeypatch.setattr(sntp_probe, "_resolver", hung)
    monkeypatch.setattr(sntp_probe, "probe", lambda *a, **k: pytest.fail("a hung lookup must block a new probe"))
    status, reply = time_page.run_test({"source": "time.example.com"})
    assert status == 429 and "still checking" in reply["error"]
    release.set()
    hung.join(5)
    assert sntp_probe.resolver_busy() is False
