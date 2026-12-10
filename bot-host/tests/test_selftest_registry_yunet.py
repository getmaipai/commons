"""The self-test runner (the bots' runner tests, moved), the check-list seam, the default command name, the body table mechanism, the YuNet log
names from the identity, and the rule that the modules moved with the engine slice name no bot."""

from __future__ import annotations

import logging
import re
from pathlib import Path

import pytest

from maipai_bot_host import identity, seams
from maipai_bot_host import selftest as selftest_package
from maipai_bot_host.bodies import registry
from maipai_bot_host.selftest import (
    Check,
    CheckResult,
    Status,
    format_report,
    overall_ok,
    run_selftest,
)
from maipai_bot_host.selftest import __main__ as selftest_main
from maipai_bot_host.vision import yunet

FAIL_FIX = "Retry; if it fails again, send this line to the person who set up the robot."
SKIP_FIX = "This robot cannot run this check."
SRC = Path(__file__).resolve().parents[1] / "src" / "maipai_bot_host"


# ---- the runner ----------------------------------------------------------------------------------------------------------


def _check(name: str, run, title: str = "", needs: tuple[str, ...] = ()) -> Check:
    return Check(name=name, title=title, needs=needs, run=run)


def _abc() -> list[Check]:
    return [
        _check("a", lambda: (Status.PASS, "a ok", ""), "A"),
        _check("b", lambda: (Status.FAIL, "b bad", "fix b"), "B"),
        _check("c", lambda: (Status.SKIP, "no c", "no c here"), "C"),
    ]


def test_runner_runs_in_order_and_records_seconds() -> None:
    t = [0.0]

    def clock() -> float:
        t[0] += 1.0
        return t[0]

    results = run_selftest(_abc(), clock=clock)
    assert [r.name for r in results] == ["a", "b", "c"]
    assert [r.status for r in results] == [Status.PASS, Status.FAIL, Status.SKIP]
    assert results[0].seconds == 1.0
    assert results[1].fix == "fix b"
    assert results[2].detail == "no c"


def test_only_filters_by_name() -> None:
    assert [r.name for r in run_selftest(_abc(), only={"b"})] == ["b"]


def test_only_unknown_name_raises_value_error_listing_valid() -> None:
    with pytest.raises(ValueError, match="zzz") as excinfo:
        run_selftest(_abc(), only={"zzz"})
    message = str(excinfo.value)
    assert "a" in message and "b" in message and "c" in message


def test_exception_becomes_fail_and_later_checks_still_run() -> None:
    def boom() -> tuple[Status, str, str]:
        raise RuntimeError("boom")

    results = run_selftest([_check("a", boom), _check("b", lambda: (Status.PASS, "b ok", ""))])
    assert results[0].status is Status.FAIL
    assert results[0].detail == "RuntimeError: boom"
    assert results[0].fix == FAIL_FIX
    assert results[1].status is Status.PASS


def test_run_none_is_skip() -> None:
    results = run_selftest([Check(name="a", title="A", needs=(), run=None)])
    assert results[0].status is Status.SKIP
    assert results[0].fix == ""


def test_format_report_layout_and_summary() -> None:
    results = [
        CheckResult(name="led", status=Status.PASS, detail="Showed 5 looks", fix="", seconds=1.0),
        CheckResult(name="movement", status=Status.FAIL, detail="did not move", fix="Check the power cable.", seconds=2.0),
        CheckResult(name="camera", status=Status.SKIP, detail="no camera", fix=SKIP_FIX, seconds=0.0),
    ]
    assert format_report(results).splitlines() == [
        "PASS  led        Showed 5 looks",
        "FAIL  movement   did not move",
        "    fix: Check the power cable.",
        "SKIP  camera     no camera",
        f"    fix: {SKIP_FIX}",
        "1 passed, 1 failed, 1 skipped",
    ]


def test_overall_ok() -> None:
    assert overall_ok([CheckResult(name="a", status=Status.PASS, detail=""), CheckResult(name="b", status=Status.SKIP, detail="")])
    assert not overall_ok([CheckResult(name="a", status=Status.FAIL, detail="")])


# ---- the check-list seam and the command name ----------------------------------------------------------------------------


@pytest.fixture
def clean_selftest_seam():
    saved = seams.selftest_checks_source
    try:
        yield
    finally:
        seams.selftest_checks_source = saved


def test_with_no_registration_the_check_list_is_empty(clean_selftest_seam) -> None:
    seams.set_selftest_checks(None)
    assert selftest_package.checks() == []


def test_the_bots_check_list_comes_through_the_seam_in_its_order(clean_selftest_seam) -> None:
    calls = []

    def source():
        calls.append(1)
        return iter(_abc())

    seams.set_selftest_checks(source)
    assert [c.name for c in selftest_package.checks()] == ["a", "b", "c"]
    assert [r.status for r in run_selftest(selftest_package.checks())] == [Status.PASS, Status.FAIL, Status.SKIP]
    assert len(calls) == 2  # read on every call, so a bot may build its context late


def test_the_selftest_command_is_named_after_the_bots_package(bot, capsys) -> None:
    with pytest.raises(SystemExit) as excinfo:
        selftest_main.main(["--help"])
    assert excinfo.value.code == 0
    assert f"usage: python -m {identity.current().package}.selftest" in capsys.readouterr().out


def test_a_prog_given_by_the_caller_wins(capsys) -> None:
    with pytest.raises(SystemExit):
        selftest_main.main(["--help"], prog="python -m custom.selftest")
    assert "usage: python -m custom.selftest" in capsys.readouterr().out


def test_without_an_identity_the_command_is_the_shared_packages(monkeypatch) -> None:
    monkeypatch.setattr(identity, "_current", None)
    assert selftest_main._default_prog() == "python -m maipai_bot_host.selftest"


# ---- the body table ------------------------------------------------------------------------------------------------------


@pytest.fixture
def clean_bodies():
    saved = (registry.BODIES, registry.DEFAULT_BODY)
    registry.BODIES, registry.DEFAULT_BODY = (), ""
    try:
        yield
    finally:
        registry.BODIES, registry.DEFAULT_BODY = saved


def _both_bots_rows():
    return (
        registry.BodyEntry("arm", ("arm", "arm-mini", "robot_arm")),
        registry.BodyEntry("face", ("face", "fake"), hosted=True),
    )


def test_an_unregistered_table_says_what_to_register(clean_bodies) -> None:
    with pytest.raises(RuntimeError, match="register_bodies"):
        registry.selected({})


def test_the_default_body_is_selected_for_no_word_or_an_unknown_word(clean_bodies) -> None:
    registry.register_bodies(_both_bots_rows(), default="arm")
    assert registry.selected({}).id == "arm"
    assert registry.selected({"MAIPAI_BODY": "something-else"}).id == "arm"
    assert registry.DEFAULT_BODY == "arm"


def test_a_word_selects_its_body_ignoring_case_and_spaces_and_hosted_defaults_to_false(clean_bodies) -> None:
    registry.register_bodies(_both_bots_rows(), default="arm")
    for word in ("face", "FACE", " fake "):
        entry = registry.selected({"MAIPAI_BODY": word})
        assert entry.id == "face" and entry.hosted
    assert registry.selected({"MAIPAI_BODY": "ARM-MINI"}).hosted is False


def test_the_registered_rows_come_back_as_a_tuple_and_the_last_call_wins(clean_bodies) -> None:
    rows = registry.register_bodies(_both_bots_rows(), default="face")
    assert isinstance(rows, tuple) and registry.BODIES == rows
    assert registry.selected({}).id == "face"
    registry.register_bodies(_both_bots_rows()[:1], default="arm")
    assert [e.id for e in registry.BODIES] == ["arm"]


def test_every_word_selects_one_body_only(clean_bodies) -> None:
    registry.register_bodies(_both_bots_rows(), default="arm")
    words = [w for entry in registry.BODIES for w in entry.words]
    assert len(words) == len(set(words))


def test_a_default_that_is_not_a_row_is_refused_with_the_known_ids(clean_bodies) -> None:
    with pytest.raises(ValueError, match=r"default body 'nope'.*arm, face"):
        registry.register_bodies(_both_bots_rows(), default="nope")
    assert registry.BODIES == ()  # nothing half-registered


def test_the_environment_is_read_when_no_mapping_is_given(clean_bodies, monkeypatch) -> None:
    registry.register_bodies(_both_bots_rows(), default="arm")
    monkeypatch.setenv("MAIPAI_BODY", "face")
    assert registry.selected().id == "face"
    monkeypatch.delenv("MAIPAI_BODY")
    assert registry.selected().id == "arm"


# ---- the YuNet log names -------------------------------------------------------------------------------------------------


def _failing_lazy() -> yunet.LazyFaceDetector:
    def load():
        raise OSError("model missing")

    return yunet.LazyFaceDetector(load)


def test_the_warning_for_a_missing_model_names_the_bot_from_the_identity(bot, caplog) -> None:
    detector = _failing_lazy()
    with caplog.at_level(logging.INFO, logger="maipai_bot_host.vision.yunet"):
        assert detector.detect(None) == []  # type: ignore[arg-type]
    name = identity.current().display_name
    text = caplog.records[0].getMessage()
    assert text.startswith(f"{name} face detection is OFF: the face model is not available (model missing).")
    assert "fetch-models.sh" in text
    assert caplog.records[0].levelno == logging.WARNING


def test_the_ready_and_warm_up_lines_name_the_bot(bot, caplog, monkeypatch) -> None:
    class FakeDetector:
        def __init__(self, path) -> None:
            self.last_best_score = 0.0

        def detect(self, frame):
            return []

    monkeypatch.setattr(yunet, "YuNetDetector", FakeDetector)
    detector = yunet.LazyFaceDetector(lambda: Path("model.onnx"))
    with caplog.at_level(logging.INFO, logger="maipai_bot_host.vision.yunet"):
        assert detector.warm() is True
    name = identity.current().display_name
    assert [r.getMessage() for r in caplog.records] == [f"{name} face detection is ready", f"{name} face detector warm-up finished"]


def test_a_warm_up_that_fails_says_the_first_frame_retries(bot, caplog, monkeypatch) -> None:
    class BrokenDetector:
        last_best_score = 0.0

        def __init__(self, path) -> None:
            pass

        def detect(self, frame):
            raise RuntimeError("bad frame")

    monkeypatch.setattr(yunet, "YuNetDetector", BrokenDetector)
    detector = yunet.LazyFaceDetector(lambda: Path("model.onnx"))
    with caplog.at_level(logging.INFO, logger="maipai_bot_host.vision.yunet"):
        assert detector.warm() is False
    name = identity.current().display_name
    assert caplog.records[-1].getMessage() == f"{name} face detector warm-up failed (bad frame); the first camera frame will retry"


def test_without_an_identity_the_lines_name_no_bot(monkeypatch, caplog) -> None:
    monkeypatch.setattr(identity, "_current", None)
    with caplog.at_level(logging.INFO, logger="maipai_bot_host.vision.yunet"):
        _failing_lazy().detect(None)  # type: ignore[arg-type]
    assert caplog.records[0].getMessage().startswith("Face detection is OFF: the face model is not available")


def test_importing_yunet_does_not_load_onnxruntime() -> None:
    import subprocess
    import sys

    code = "import sys, maipai_bot_host.vision.yunet; print('onnxruntime' in sys.modules)"
    done = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, cwd=str(SRC.parent))
    assert done.stdout.strip() == "False", done.stderr


# ---- the new modules name no bot -----------------------------------------------------------------------------------------

MOVED_WITH_THE_ENGINE_SLICE = (
    "expression/__init__.py",
    "expression/engine.py",
    "expression/hooks.py",
    "vision/yunet.py",
    "selftest/__init__.py",
    "selftest/__main__.py",
    "dashboard/__init__.py",
    "dashboard/__main__.py",
    "dashboard/server.py",
    "dashboard/hooks.py",
    "bodies/__init__.py",
    "bodies/registry.py",
)


@pytest.mark.parametrize("name", MOVED_WITH_THE_ENGINE_SLICE)
def test_the_moved_modules_name_no_bot_and_import_no_bot_package(name: str) -> None:
    text = (SRC / name).read_text(encoding="utf-8")
    assert not re.search(r"stackchan|reachy|xiaozhi", text, re.I), name
    assert not re.search(r"^\s*(from|import)\s+maipai_body\b", text, re.M), name


def test_importing_the_expression_engine_loads_no_motion_worker_or_renderer() -> None:
    import subprocess
    import sys

    code = (
        "import sys, maipai_bot_host.expression.engine, maipai_bot_host.dashboard.hooks, maipai_bot_host.bodies.registry;"
        "print(sorted(m for m in sys.modules if 'maipai_body' in m or m in ('onnxruntime', 'requests')))"
    )
    done = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, cwd=str(SRC.parent))
    assert done.stdout.strip() == "[]", done.stdout + done.stderr
