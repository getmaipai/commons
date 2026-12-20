"""The host services read the bot's name, command, repo and service labels from the identity and seams. These tests put each bot's exact
text in by configuring its identity (conftest ``bot``): every message is what that bot printed before the services moved here."""

from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path
from types import SimpleNamespace

import pytest

from maipai_bot_host import health, host_release, host_update, identity, seams, service_cmd, service_handover
from maipai_bot_host.supervisor import Supervisor

SRC = Path(__file__).resolve().parents[1] / "src" / "maipai_bot_host"
MOVED = [
    "host_release.py",
    "host_update.py",
    "service_cmd.py",
    "service_handover.py",
    "qr.py",
    "brain_page.py",
    "voice_picker.py",
    "logging_setup.py",
    "health.py",
    "run_loop.py",
    "measure/budget.py",
    "measure/stats.py",
    "measure/__init__.py",
    "presence/thermal.py",
]

EXACT = {
    "stackchan": {
        "command": "stackchan",
        "label": "com.maipai.stackchan",
        "unit": "stackchan.service",
        "task": "MaiPai StackChan",
        "description": "Description=MaiPai StackChan host",
        "repo": "getmaipai/stackchan",
        "agent": "stackchan-host-update",
        "port_env": "MAIPAI_STACKCHAN_SETTINGS_PORT",
        "api": "/api/stackchan",
        "dist": "maipai-bot",
        "log": "stackchan.log",
        "no_robot_text": "  No robot is paired yet. Run `stackchan pair`, or open the settings page.",
        "no_robot_page": "<li>No robot is paired yet.</li>",
    },
    "reachy": {
        "command": "reachy-mini",
        "label": "com.maipai.reachy-mini",
        "unit": "reachy-mini.service",
        "task": "MaiPai Reachy Mini",
        "description": "Description=MaiPai Reachy Mini host",
        "repo": "getmaipai/reachy-mini",
        "agent": "reachy-mini-host-update",
        "port_env": "MAIPAI_REACHY_MINI_SETTINGS_PORT",
        "api": "/api/reachy-mini",
        "dist": "maipai-reachy-mini",
        "log": "reachy-mini.log",
        "no_robot_text": "  No robot is connected yet. Check that it is on, or open the settings page.",
        "no_robot_page": "<li>No robot is connected yet.</li>",
    },
}


def _fake_run(log, returncode=0, stdout=""):
    def run(command, **kwargs):
        log.append(command)
        return SimpleNamespace(returncode=returncode, stdout=stdout, stderr="")

    return run


# ---- the identity fields -----------------------------------------------------------------------------------------------------------------


def test_the_identity_defaults_come_from_the_command_and_display_name():
    plain = identity.BotIdentity(command="bot", api_prefix="/api/bot", settings_port_env="BOT_PORT")
    assert (plain.repo, plain.package) == ("", "maipai_body")
    assert plain.service_label == "com.maipai.bot" and plain.service_unit == "bot.service"
    assert plain.service_task == "MaiPai bot" and plain.dist_name == "maipai-bot"
    named = identity.BotIdentity(command="bot", api_prefix="/api/bot", settings_port_env="BOT_PORT", product_name="Bot")
    assert named.service_task == "MaiPai Bot"


def test_the_identity_fields_can_be_set():
    ident = identity.BotIdentity(
        command="bot",
        api_prefix="/api/bot",
        settings_port_env="BOT_PORT",
        repo="acme/bot",
        service_label="org.acme.bot",
        service_unit="acme-bot.service",
        service_task="Acme Bot",
        dist_name="acme-bot-host",
        package="acme_body",
    )
    assert (ident.repo, ident.service_label, ident.service_unit, ident.service_task, ident.dist_name, ident.package) == (
        "acme/bot",
        "org.acme.bot",
        "acme-bot.service",
        "Acme Bot",
        "acme-bot-host",
        "acme_body",
    )


def test_each_bots_declared_identity_gives_the_exact_names(bot):
    want, now = EXACT[bot], identity.current()
    assert (now.command, now.service_label, now.service_unit, now.service_task) == (
        want["command"],
        want["label"],
        want["unit"],
        want["task"],
    )
    assert (now.repo, now.dist_name, now.settings_port_env, now.api_prefix) == (want["repo"], want["dist"], want["port_env"], want["api"])


# ---- service_cmd -------------------------------------------------------------------------------------------------------------------------


def test_service_names_labels_and_log_path(bot, tmp_path, monkeypatch):
    want = EXACT[bot]
    monkeypatch.setenv("MAIPAI_BOT_DATA_DIR", str(tmp_path))
    monkeypatch.delenv("MAIPAI_SERVICE_LABEL", raising=False)
    assert (service_cmd.label(), service_cmd.unit(), service_cmd.task()) == (want["label"], want["unit"], want["task"])
    assert (service_cmd.LABEL, service_cmd.UNIT, service_cmd.TASK) == (want["label"], want["unit"], want["task"])
    assert service_cmd.log_path() == tmp_path / "logs" / want["log"]
    monkeypatch.setenv("MAIPAI_SERVICE_LABEL", "com.maipai.testing")
    assert service_cmd.label() == "com.maipai.testing"
    with pytest.raises(AttributeError):
        service_cmd.NOPE  # noqa: B018


def test_the_systemd_unit_names_the_product(bot):
    assert EXACT[bot]["description"] in service_cmd.render_systemd(["/x/run", "run"], {})


def test_the_data_dir_comes_from_the_bots_function_first(bot, tmp_path, monkeypatch):
    monkeypatch.setenv("MAIPAI_BOT_DATA_DIR", str(tmp_path / "env"))
    assert service_cmd._data_dir() == tmp_path / "env"
    monkeypatch.setattr(seams, "data_dir_fn", lambda: tmp_path / "bot")
    assert service_cmd._data_dir() == tmp_path / "bot"
    monkeypatch.setattr(seams, "data_dir_fn", None)
    monkeypatch.delenv("MAIPAI_BOT_DATA_DIR")
    assert service_cmd._data_dir() == Path.home() / ".local/share/maipai-bot"


def test_the_service_messages_name_the_command(bot, tmp_path, monkeypatch):
    cmd = EXACT[bot]["command"]
    monkeypatch.setenv("MAIPAI_BOT_DATA_DIR", str(tmp_path / "data"))
    said: list[str] = []
    other = service_cmd.Service(system="other", home=tmp_path, say=said.append)
    assert other.install() == 1
    assert said[-1] == f"This computer type is not supported by `{cmd} service` yet. Run `{cmd} run` by hand."
    gone = service_cmd.Service(system="linux", home=tmp_path, run=_fake_run([], stdout="inactive"), command=["/x", "run"], say=said.append)
    assert gone.status() == 1 and said[-1] == f"The service is not installed. Run `{cmd} service install`."
    gone.file().parent.mkdir(parents=True)
    gone.file().write_text("x")
    assert gone.status() == 1
    assert said[-1] == f"The service is installed but not running. Run `{cmd} service start`, then `{cmd} service logs`."
    broken = service_cmd.Service(
        system="linux", home=tmp_path / "b", run=_fake_run([], returncode=1), command=["/x", "run"], say=said.append
    )
    assert broken.start() == 1 and said[-1] == f"It did not start. Run `{cmd} service install` first, then `{cmd} service status`."
    assert broken.stop() == 0 and said[-1] == "It was already stopped. It will start again at your next login."
    ok = service_cmd.Service(
        system="linux", home=tmp_path / "c", run=_fake_run([], stdout="active"), command=["/x", "run"], say=said.append
    )
    assert ok.install() == 0
    assert (
        said[-1].startswith("Installed. The host restarts itself if it stops. Service file: ")
        and f"`journalctl --user -u {cmd}`." in said[-1]
    )


def test_the_original_program_is_the_command_of_this_install(bot, tmp_path, monkeypatch):
    monkeypatch.setattr(sys, "executable", str(tmp_path / "bin" / "python"))
    monkeypatch.setattr("shutil.which", lambda name: None)
    assert service_cmd.original_program() == [str(tmp_path / "bin" / "python"), "-m", "maipai_body.cli", "run"]
    (tmp_path / "bin").mkdir()
    (tmp_path / "bin" / EXACT[bot]["command"]).write_text("")
    assert service_cmd.original_program() == [str(tmp_path / "bin" / EXACT[bot]["command"]), "run"]


def test_the_package_name_of_the_identity_is_used_for_the_module_form(tmp_path, monkeypatch):
    base = identity.BotIdentity(command="x", api_prefix="/api/x", settings_port_env="X_PORT", package="acme_body")
    monkeypatch.setattr(identity, "_current", base)
    monkeypatch.setattr(sys, "executable", str(tmp_path / "python"))
    monkeypatch.setattr("shutil.which", lambda name: None)
    assert service_cmd.original_program() == [str(tmp_path / "python"), "-m", "acme_body.cli", "run"]


def test_a_service_env_has_the_bots_fixed_variables_and_the_ports_the_host_had(bot, monkeypatch):
    for name in ("MAIPAI_HUB_HOST", "MAIPAI_XIAOZHI_PORT", "MAIPAI_STACKCHAN_AVATAR_PORT", "MAIPAI_VISION_PORT", "MAIPAI_BODY"):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setenv(EXACT[bot]["port_env"], "18998")
    env = service_cmd.service_env()
    assert env[EXACT[bot]["port_env"]] == "18998"
    assert ("MAIPAI_HUB_HOST" in env) == (bot == "stackchan") and env.get("MAIPAI_HUB_HOST", "1") == "1"


def test_the_windows_task_file_carries_the_fixed_variables(bot, tmp_path, monkeypatch):
    monkeypatch.setenv("MAIPAI_BOT_DATA_DIR", str(tmp_path / "data"))
    service = service_cmd.Service(system="windows", home=tmp_path, run=_fake_run([]), command=["C:/x.exe", "run"], say=lambda _t: None)
    assert service.install() == 0
    text = service.file().read_text(encoding="utf-8")
    expected = (
        f"@echo off\nset MAIPAI_LOG_FILE={service_cmd.log_path()}\n"
        + ("set MAIPAI_HUB_HOST=1\n" if bot == "stackchan" else "")
        + "C:/x.exe run\n"
    )
    assert text == expected


# ---- service_handover and host_update ----------------------------------------------------------------------------------------------------


def _handover(**over):
    base = dict(
        wait_gone=lambda: True,
        install=lambda: True,
        healthy=lambda: False,
        uninstall=lambda: None,
        start_by_hand=lambda: None,
        clock=iter(range(0, 999, 40)).__next__,
        sleep=lambda s: None,
    )
    base.update(over)
    return service_handover.handover(**base)


def test_the_handover_messages_name_the_command(bot):
    cmd = EXACT[bot]["command"]
    assert _handover(wait_gone=lambda: False, host_alive=lambda: False)["message"] == (
        f"The running host stopped late and no service was running, so the host was started the old way. Nothing else changed. Run `{cmd} service install` to try again."
    )
    assert (
        _handover(wait_gone=lambda: False)["message"]
        == f"The running host did not stop, so nothing was changed. Run `{cmd} service install` yourself after stopping it."
    )
    assert _handover(install=lambda: False)["message"] == (
        f"The service could not be installed, so the host was started the old way. Nothing else changed. Run `{cmd} service install` to see why."
    )
    assert _handover()["message"].endswith(f"the host was started the old way. Run `{cmd} service logs` to see why.")


def test_the_handover_helper_runs_the_bots_cli_module(bot, monkeypatch):
    started, timers = [], []
    monkeypatch.setattr(subprocess, "Popen", lambda cmd, **kw: started.append(cmd))
    monkeypatch.setattr(service_handover.threading, "Timer", lambda delay, fn: SimpleNamespace(start=lambda: timers.append((delay, fn))))
    out = service_handover.start_handover(stop_self=lambda: None)
    assert out["ok"] and started[0][1:3] == ["-m", "maipai_body.cli"] and started[0][3:5] == ["service", "handover"] and timers[0][0] == 1.5


def test_update_messages_name_the_command(bot, tmp_path):
    cmd = EXACT[bot]["command"]
    said: list[str] = []
    assert host_update.run_update(str(tmp_path / "nope"), say=said.append) == 1
    assert "is not a release folder" in said[-1]
    updater = host_update.HostUpdater(
        tmp_path / "versions", make_env=lambda f, s: None, stop=lambda: False, activate=lambda f: True, healthy=lambda: True
    )
    result = updater.update("src")
    assert not result.ok and result.message == (
        f"The host could not be stopped, so the update did not start. Nothing changed. Run `{cmd} service stop`, read why it failed, then run the update again."
    )


def test_the_update_install_check_names_the_bots_package_and_command(bot, tmp_path, monkeypatch):
    seen: list[list[str]] = []

    def fake_run(cmd, **kwargs):
        seen.append([str(c) for c in cmd])
        (tmp_path / "bin").mkdir(exist_ok=True)
        return SimpleNamespace(returncode=0, stdout="", stderr="")

    monkeypatch.setattr(subprocess, "run", fake_run)
    with pytest.raises(RuntimeError, match="the installed package did not import"):
        host_update.make_env(tmp_path, "/some/wheel", say=lambda _t: None)  # no bin/<command> file: not installed
    assert seen[-1][-2:] == ["-c", "import maipai_body"]
    (tmp_path / "bin" / EXACT[bot]["command"]).write_text("")
    host_update.make_env(tmp_path, "/some/wheel", say=lambda _t: None)


def test_the_installed_version_is_asked_for_by_the_distribution_name(bot, tmp_path, monkeypatch):
    seen: list[list[str]] = []
    monkeypatch.setattr(
        subprocess, "run", lambda cmd, **kw: seen.append([str(c) for c in cmd]) or SimpleNamespace(returncode=0, stdout="9.9\n", stderr="")
    )
    assert host_update.installed_version(tmp_path) == "9.9"
    assert f"m.version('{EXACT[bot]['dist']}')" in seen[0][-1]


def test_the_update_key_is_read_through_the_bots_config_service(bot):
    from maipai_bot_host import services

    saved = dict(services._services)
    try:
        services.configure({})
        with pytest.raises(ValueError, match="did not register its settings reader"):
            host_update.configured_host_key()
        services.configure({"load_config": lambda: SimpleNamespace(update=SimpleNamespace(host_key="  RWQabc \n"))})
        assert host_update.configured_host_key() == "RWQabc"
    finally:
        services.configure(saved)


# ---- host_release ------------------------------------------------------------------------------------------------------------------------


def test_the_release_source_and_user_agent_come_from_the_identity(bot, monkeypatch):
    want = EXACT[bot]
    assert host_release.repo() == host_release.REPO == want["repo"]
    assert host_release.release_base() == f"https://github.com/{want['repo']}/releases/latest/download"
    sent: dict = {}

    class _Response:
        def __enter__(self):
            return self

        def __exit__(self, *a):
            return False

        def read(self, n):
            return b"ok"

    class _Opener:
        def open(self, request, timeout):
            sent["agent"] = request.get_header("User-agent")
            sent["url"] = request.full_url
            return _Response()

    monkeypatch.setattr(host_release.urllib.request, "build_opener", lambda *a: _Opener())
    assert host_release.http_get(host_release.release_base() + "/SHA256SUMS", 100) == b"ok"
    assert sent == {"agent": want["agent"], "url": f"https://github.com/{want['repo']}/releases/latest/download/SHA256SUMS"}


def test_a_bot_with_no_repo_gets_a_plain_refusal(monkeypatch):
    monkeypatch.setattr(
        identity, "_current", identity.BotIdentity(command="x", api_prefix="/api/x", settings_port_env="X", product_name="Xbot")
    )
    with pytest.raises(host_release.ReleaseRefused, match="No release source is set for Xbot.*BotIdentity.repo"):
        host_release.release_base()
    with pytest.raises(host_release.ReleaseRefused):
        host_release.github_fetcher()("SHA256SUMS", 10)


# ---- health ------------------------------------------------------------------------------------------------------------------------------


def _doc(**over):
    return health.build_health(Supervisor(), connected=[], paired={}, started=0.0, now=10, **over)


def test_health_with_no_robot_says_each_bots_own_line(bot):
    doc = _doc()
    assert health.render_text(doc).splitlines()[-1] == EXACT[bot]["no_robot_text"]
    assert EXACT[bot]["no_robot_page"] in health.render_page(doc).decode()


def test_health_reads_the_version_from_the_distribution_name(bot, monkeypatch):
    seen = []
    import importlib.metadata as md

    monkeypatch.setattr(md, "version", lambda name: seen.append(name) or "7.7.7")
    assert _doc()["version"] == "7.7.7" and seen == [EXACT[bot]["dist"]]
    monkeypatch.setattr(md, "version", lambda name: (_ for _ in ()).throw(md.PackageNotFoundError(name)))
    assert _doc()["version"] == "unknown"


def test_the_keep_running_button_posts_to_the_bots_api(bot):
    doc = {**_doc(), "service": {"can_install": True}}
    page = health.render_page(doc).decode()
    assert f"fetch('{EXACT[bot]['api']}/service/keep-running'" in page and "Keep the host running" in page


def test_fetch_health_asks_the_bots_port_and_path(bot, monkeypatch):
    asked = []

    class _Response:
        def __enter__(self):
            return self

        def __exit__(self, *a):
            return False

        def read(self):
            return b'{"state": "ok"}'

    monkeypatch.delenv(EXACT[bot]["port_env"], raising=False)
    monkeypatch.setattr(health.urllib.request, "urlopen", lambda url, timeout: asked.append(url) or _Response())
    assert health.fetch_health() == {"state": "ok"}
    monkeypatch.setenv(EXACT[bot]["port_env"], "9123")
    health.fetch_health()
    assert asked == [f"http://127.0.0.1:8051{EXACT[bot]['api']}/health", f"http://127.0.0.1:9123{EXACT[bot]['api']}/health"]


def _away_doc(now_offset=60, **over):
    store = {"unit-a": {"at": 1000.0, "away_s": 720}}
    return health.build_health(
        Supervisor(),
        connected=["unit-a"],
        paired={"unit-a": {}},
        started=0.0,
        names={"unit-a": "Kitchen"},
        away=store,
        now=1000.0 + now_offset,
        **over,
    )


def test_without_the_away_argument_the_unit_rows_are_unchanged(bot):
    doc = health.build_health(Supervisor(), connected=["unit-a"], paired={"unit-a": {}}, started=0.0, now=10)
    assert "away_message" not in doc["units"][0]
    assert "lost the host" not in health.render_text(doc) and "lost the host" not in health.render_page(doc).decode()


def test_an_away_note_shows_in_plain_words_and_a_day_later_is_no_longer_news(bot):
    doc = _away_doc()
    assert doc["units"][0]["away_message"] == "Kitchen lost the host for 12 minutes."
    assert "Kitchen lost the host for 12 minutes." in health.render_text(doc) and "lost the host" in health.render_page(doc).decode()
    assert _away_doc(now_offset=90000)["units"][0]["away_message"] == ""
    store = {"unit-a": {"at": 1000.0, "away_s": 30}}
    one = health.build_health(Supervisor(), connected=["unit-a"], paired={"unit-a": {}}, started=0.0, away=store, now=1010.0)
    assert one["units"][0]["away_message"] == "unit-a lost the host for 1 minute."
    empty = health.build_health(Supervisor(), connected=["unit-a"], paired={"unit-a": {}}, started=0.0, away={}, now=1010.0)
    assert empty["units"][0]["away_message"] == ""


# ---- logging -----------------------------------------------------------------------------------------------------------------------------


def test_hosted_logging_raises_the_shared_and_the_bots_own_package_to_info(bot, monkeypatch):
    import logging

    from maipai_bot_host.logging_setup import configure_logging

    monkeypatch.delenv("MAIPAI_LOG_FILE", raising=False)
    names = ("maipai_bot_host", "maipai_body", "maipai_packages")
    before = {n: logging.getLogger(n).level for n in names}
    try:
        for n in names:
            logging.getLogger(n).setLevel(logging.NOTSET)
        configure_logging(False, root=logging.Logger("probe-a"))
        assert all(logging.getLogger(n).level == logging.NOTSET for n in names)
        monkeypatch.setenv("MAIPAI_HUB_HOST", "1")
        configure_logging(None, root=logging.Logger("probe-b"))  # None reads MAIPAI_HUB_HOST
        assert all(logging.getLogger(n).level == logging.INFO for n in names)
    finally:
        for n, level in before.items():
            logging.getLogger(n).setLevel(level)


# ---- run loop ----------------------------------------------------------------------------------------------------------------------------


def test_the_run_loop_reads_the_sensor_settle_time_from_the_seam(monkeypatch):
    import threading

    from maipai_bot_host import run_loop

    assert seams.sensor_settle_s == 30.0  # the default; a bot that needs another value sets it
    stub = object.__new__(run_loop.ConversationLoop)
    stub._motion_clock = lambda: 100.0
    stub._vision_watch = None
    stub._voice = None
    stub._lock = threading.Lock()
    stub._state = SimpleNamespace()
    stub._start_face_search = lambda: None
    stub.note_set_down()
    assert stub._sensors_settle_until == 130.0
    monkeypatch.setattr(seams, "sensor_settle_s", 12.5)
    stub.note_set_down()
    assert stub._sensors_settle_until == 112.5


def test_the_seam_setters_hold_what_they_are_given(monkeypatch):
    monkeypatch.setattr(seams, "sensor_settle_s", 30.0)
    seams.set_sensor_settle_s(8)
    assert seams.sensor_settle_s == 8.0
    for name in ("data_dir_fn", "sensor_settle_s", "service_env_extra", "service_env_pass", "health_pair_wording"):
        monkeypatch.setattr(seams, name, getattr(seams, name))
    seams.set_service_env({"A": "1"}, ["B", "C"])
    assert seams.service_env_extra == {"A": "1"} and seams.service_env_pass == ("B", "C")
    seams.set_health_pair_wording(True)
    assert seams.health_pair_wording is True
    seams.set_data_dir(lambda: Path("/x"))
    assert seams.data_dir_fn() == Path("/x")


def _hold_loop(monkeypatch, *, enabled=True, funnel="idle", muted=False, held=False):
    import threading

    from maipai_bot_host import run_loop
    from maipai_bot_host.presence.funnel import FunnelState

    class Expression:
        def __init__(self):
            self.cues = []
            self.rendered = True

        def handle(self, cue, context):
            self.cues.append((cue, context))
            from maipai_bot_host.expression.suppression import suppression_reason

            suppressed = suppression_reason("nod", context)
            return SimpleNamespace(rendered=self.rendered and suppressed is None)

    loop = object.__new__(run_loop.ConversationLoop)
    loop._nod_on_hold = enabled
    loop._hold_nods = 0
    loop._last_hold_nod_at = float("-inf")
    loop._lock = threading.Lock()
    loop._state = run_loop.RunLoopState(funnel=FunnelState(funnel), muted=muted)
    loop._report = SimpleNamespace(holding=held)
    loop._thermal_state = SimpleNamespace(idle_still=False, gestures_suspended=False)
    loop._safety_alarm = False
    loop._power = SimpleNamespace(low_power=False)
    loop._heat = SimpleNamespace(motion_stopped=False)
    loop._cue_seq = 0
    loop._expression = Expression()
    clock = [100.0]
    monkeypatch.setattr(run_loop.time, "monotonic", lambda: clock[0])
    return loop, clock


def test_one_hold_renders_one_nod(monkeypatch):
    loop, _ = _hold_loop(monkeypatch)
    loop._on_hold()
    assert len(loop._expression.cues) == 1


def test_two_holds_two_seconds_apart_render_one_nod(monkeypatch):
    loop, clock = _hold_loop(monkeypatch)
    loop._on_hold()
    clock[0] += 2
    loop._on_hold()
    assert len(loop._expression.cues) == 1


def test_fourth_hold_in_one_utterance_renders_no_nod(monkeypatch):
    loop, clock = _hold_loop(monkeypatch)
    for _ in range(3):
        loop._on_hold()
        clock[0] += 4
    loop._on_hold()
    assert len(loop._expression.cues) == 3


def test_hold_one_second_after_heard_cue_still_nods(monkeypatch):
    loop, clock = _hold_loop(monkeypatch)
    clock[0] += 1
    loop._on_hold()
    assert len(loop._expression.cues) == 1


@pytest.mark.parametrize("muted,held", [(True, False), (False, True)])
def test_suppressed_hold_does_not_nod_or_consume_budget(monkeypatch, muted, held):
    loop, clock = _hold_loop(monkeypatch, muted=muted, held=held)
    loop._expression.rendered = False
    loop._on_hold()
    assert loop._hold_nods == 0
    assert loop._expression.cues[-1][1].muted is muted
    assert loop._expression.cues[-1][1].held is held
    loop._state.muted = False
    loop._report.holding = False
    clock[0] += 4
    loop._expression.rendered = True
    loop._on_hold()
    assert loop._hold_nods == 1


def test_hold_nods_are_disabled_by_default(monkeypatch):
    loop, _ = _hold_loop(monkeypatch, enabled=False)
    loop._on_hold()
    assert loop._expression.cues == []


def test_hold_does_not_nod_while_speaking(monkeypatch):
    loop, _ = _hold_loop(monkeypatch, funnel="speaking")
    loop._on_hold()
    assert loop._expression.cues == []


# ---- the rules for shared code -----------------------------------------------------------------------------------------------------------


@pytest.mark.parametrize("name", MOVED)
def test_the_moved_files_name_no_bot_and_import_no_body(name):
    text = (SRC / name).read_text(encoding="utf-8")
    assert not re.search(r"stackchan|reachy", text, re.IGNORECASE), f"{name} names a bot; read it from the identity"
    assert not re.search(r"^\s*(from|import)\s+maipai_body\b", text, re.MULTILINE), f"{name} imports maipai_body"
    assert "maipai_body" not in text, f"{name} names the bot's package; read it from identity.current().package"


def test_importing_the_moved_modules_loads_no_bot_package():
    import importlib

    for name in (
        "run_loop",
        "health",
        "host_update",
        "service_cmd",
        "service_handover",
        "logging_setup",
        "voice_picker",
        "qr",
        "brain_page",
        "host_release",
        "presence.thermal",
        "measure.budget",
    ):
        importlib.import_module(f"maipai_bot_host.{name}")
    assert not [m for m in sys.modules if m.split(".")[0] == "maipai_body"]
