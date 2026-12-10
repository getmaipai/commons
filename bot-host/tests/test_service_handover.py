"""The "Keep the host running" handover (decision 28): success, and every failure leaves the person with a running host."""

from __future__ import annotations

import json

import pytest

from maipai_bot_host.service_handover import handover

pytestmark = pytest.mark.usefixtures("bot")


class Rig:
    def __init__(self, *, gone=True, install_ok=True, healthy_after=0):
        self.calls: list[str] = []
        self.gone, self.install_ok, self.healthy_after = gone, install_ok, healthy_after
        self.now = 0.0
        self.polls = 0

    def run(self) -> dict:
        def wait_gone():
            self.calls.append("wait")
            return self.gone

        def install():
            self.calls.append("install")
            return self.install_ok

        def healthy():
            self.polls += 1
            return self.healthy_after is not None and self.polls > self.healthy_after

        def sleep(seconds):
            self.now += seconds

        return handover(
            wait_gone=wait_gone,
            install=install,
            healthy=healthy,
            uninstall=lambda: self.calls.append("uninstall"),
            start_by_hand=lambda: self.calls.append("by hand"),
            clock=lambda: self.now,
            sleep=sleep,
        )


def test_a_healthy_service_ends_the_handover_with_nothing_started_by_hand():
    rig = Rig(healthy_after=2)
    result = rig.run()
    assert result["ok"] and rig.calls == ["wait", "install"]


def test_a_service_that_never_gets_healthy_is_removed_and_the_host_is_started_by_hand():
    rig = Rig(healthy_after=None)
    result = rig.run()
    assert not result["ok"] and "removed" in result["message"] and rig.calls == ["wait", "install", "uninstall", "by hand"]
    assert rig.now >= 60


def test_an_install_that_fails_starts_the_host_by_hand_and_touches_nothing_else():
    rig = Rig(install_ok=False)
    result = rig.run()
    assert not result["ok"] and rig.calls == ["wait", "install", "by hand"] and "old way" in result["message"]


def test_a_host_that_will_not_stop_changes_nothing():
    rig = Rig(gone=False)
    result = rig.run()
    assert not result["ok"] and rig.calls == ["wait"], "no install, no second copy"


def test_the_status_page_shows_the_button_only_when_it_can_work():
    from maipai_bot_host.health import render_page

    doc = {"state": "ok", "summary": "Everything is running.", "uptime_s": 5, "parts": [], "units": [], "advice": []}
    assert b"Keep the host running" not in render_page(doc)
    shown = render_page({**doc, "service": {"can_install": True}})
    assert b"Keep the host running" in shown and b"administrator rights" in shown
    assert b'http-equiv="refresh"' not in shown, "the page must not refresh over the message"
    assert json.loads('{"a":1}')


def test_a_host_started_by_hand_keeps_its_ports_and_home_when_it_hands_over(bot, monkeypatch):
    from maipai_bot_host import identity, service_cmd

    port_env = identity.current().settings_port_env
    monkeypatch.setenv(port_env, "18998")
    monkeypatch.setenv("HOME", "/home/example")
    monkeypatch.setenv("MAIPAI_BOT_DATA_DIR", "/tmp/example-data")
    monkeypatch.delenv("MAIPAI_VISION_PORT", raising=False)
    monkeypatch.delenv("MAIPAI_XIAOZHI_PORT", raising=False)
    if bot == "stackchan":
        monkeypatch.setenv("MAIPAI_XIAOZHI_PORT", "18999")
    env = service_cmd.service_env()
    assert env[port_env] == "18998" and env["HOME"] == "/home/example" and env["MAIPAI_BOT_DATA_DIR"] == "/tmp/example-data"
    assert "MAIPAI_VISION_PORT" not in env  # only what the host had is carried over
    if bot == "stackchan":
        assert env["MAIPAI_XIAOZHI_PORT"] == "18999" and env["MAIPAI_STACKCHAN_SETTINGS_PORT"] == "18998" and env["MAIPAI_HUB_HOST"] == "1"
    else:
        assert "MAIPAI_XIAOZHI_PORT" not in env and "MAIPAI_HUB_HOST" not in env


def test_the_service_label_can_be_overridden_for_a_throwaway_test_label_and_defaults_to_the_real_one(bot):
    import subprocess
    import sys

    from maipai_bot_host import identity

    label = identity.current().service_label
    code = (
        "from maipai_bot_host import identity; import conftest as c; "
        f"identity.configure(c._{'stackchan' if bot == 'stackchan' else 'reachy'}_identity()); import maipai_bot_host.service_cmd as s; print(s.LABEL)"
    )
    base = {"PATH": "/usr/bin:/bin", "PYTHONPATH": "src:tests"}
    plain = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, env=base)
    assert plain.stdout.strip() == label == f"com.maipai.{identity.current().command}"
    custom = subprocess.run(
        [sys.executable, "-c", code], capture_output=True, text=True, env={**base, "MAIPAI_SERVICE_LABEL": f"{label}.testing"}
    )
    assert custom.stdout.strip() == f"{label}.testing"


def test_a_host_that_is_gone_after_the_wait_runs_out_is_started_by_hand_when_no_service_answers():
    calls: list[str] = []
    result = handover(
        wait_gone=lambda: False,
        install=lambda: calls.append("install") or True,
        healthy=lambda: False,
        uninstall=lambda: calls.append("uninstall"),
        start_by_hand=lambda: calls.append("by hand"),
        host_alive=lambda: False,
    )
    assert not result["ok"] and calls == ["by hand"] and "old way" in result["message"]


def test_a_host_that_is_gone_but_whose_service_answers_is_left_alone():
    calls: list[str] = []
    result = handover(
        wait_gone=lambda: False,
        install=lambda: calls.append("install") or True,
        healthy=lambda: True,
        uninstall=lambda: calls.append("uninstall"),
        start_by_hand=lambda: calls.append("by hand"),
        host_alive=lambda: False,
    )
    assert calls == [] and result["ok"]


def test_a_host_that_hangs_in_shutdown_is_ended_with_sigkill_after_the_wait():
    import signal

    from maipai_bot_host.service_handover import wait_for_exit

    alive = {"yes": True}
    sent: list[int] = []

    def kill(pid, sig):
        if sig == 0:
            if not alive["yes"]:
                raise ProcessLookupError
            return
        sent.append(sig)
        if sig == signal.SIGKILL:
            alive["yes"] = False

    now = {"t": 0.0}

    def sleep(seconds):
        now["t"] += seconds

    assert wait_for_exit(42, kill=kill, sleep=sleep, clock=lambda: now["t"], term_wait_s=60, kill_wait_s=5)
    assert sent == [signal.SIGKILL] and now["t"] >= 60


def test_a_host_that_stops_by_itself_is_never_sent_sigkill():
    from maipai_bot_host.service_handover import wait_for_exit

    polls = {"n": 0}
    sent: list[int] = []

    def kill(pid, sig):
        if sig != 0:
            sent.append(sig)
            return
        polls["n"] += 1
        if polls["n"] > 3:
            raise ProcessLookupError

    assert wait_for_exit(42, kill=kill, sleep=lambda s: None, clock=lambda: 0.0, term_wait_s=60, kill_wait_s=5)
    assert sent == []
