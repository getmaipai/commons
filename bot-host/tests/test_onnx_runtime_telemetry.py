"""onnxruntime must never phone home: the variable is set on package import, and every import goes through the seam."""

from __future__ import annotations

import os
import subprocess
import sys
from pathlib import Path

import pytest

from maipai_bot_host import drift_guard

PKG = Path(__file__).resolve().parents[1] / "src" / "maipai_bot_host"
SEAM = "onnx_runtime.py"


@pytest.mark.parametrize("parent_value", [None, "0", ""])
def test_importing_the_package_switches_ort_telemetry_off(parent_value):
    env = {k: v for k, v in os.environ.items() if k != "ORT_DISABLE_TELEMETRY"}
    if parent_value is not None:
        env["ORT_DISABLE_TELEMETRY"] = parent_value
    code = "import os, maipai_bot_host; print(os.environ.get('ORT_DISABLE_TELEMETRY'))"
    out = subprocess.run([sys.executable, "-c", code], env=env, capture_output=True, text=True, check=True)
    assert out.stdout.strip() == "1"


def test_the_seam_returns_onnxruntime_with_telemetry_off():
    pytest.importorskip("onnxruntime")
    env = {k: v for k, v in os.environ.items() if k != "ORT_DISABLE_TELEMETRY"}
    code = "import os; from maipai_bot_host import onnx_runtime as r; m = r.load(); print(m.__name__, os.environ['ORT_DISABLE_TELEMETRY'])"
    out = subprocess.run([sys.executable, "-c", code], env=env, capture_output=True, text=True, check=True)
    assert out.stdout.split() == ["onnxruntime", "1"]


def test_no_file_but_the_seam_imports_onnxruntime_directly():
    bad = [
        p.relative_to(PKG).as_posix()
        for p in PKG.rglob("*.py")
        if p.name != SEAM and drift_guard.imports_onnxruntime(p.read_text(encoding="utf-8"))
    ]
    assert bad == [], f"import onnxruntime through maipai_bot_host.onnx_runtime.load(): {bad}"


def test_the_scan_sees_imports_and_ignores_comments():
    assert drift_guard.imports_onnxruntime("import onnxruntime as ort\n")
    assert drift_guard.imports_onnxruntime("def f():\n    from onnxruntime import InferenceSession\n")
    assert drift_guard.imports_onnxruntime("import onnxruntime.capi\n")
    assert not drift_guard.imports_onnxruntime("# import onnxruntime\nx = 'import onnxruntime'\n")


def test_the_drift_guard_fails_a_bot_file_that_imports_onnxruntime(tmp_path):
    (tmp_path / "ears.py").write_text("import onnxruntime as ort\n")
    (tmp_path / "face.py").write_text("x = 1\n")
    out = drift_guard.check(tmp_path)
    assert len(out) == 1 and out[0].startswith("ears.py") and "onnx_runtime.load" in out[0]
    allow = tmp_path / "allow.txt"
    allow.write_text("ears.py  # runs inside a vendored loader\n")
    assert drift_guard.check(tmp_path, allow) == []
