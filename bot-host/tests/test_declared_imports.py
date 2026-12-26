"""Every third-party module the host imports (even lazily) is declared in pyproject.toml."""

from __future__ import annotations

import ast
import re
import sys
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
PACKAGE = "maipai_bot_host"

# Import name -> distribution name, where the two differ.
DIST_NAMES = {
    "sherpa_onnx": "sherpa-onnx",
    "huggingface_hub": "huggingface-hub",
    "yaml": "pyyaml",
    "PIL": "pillow",
    "cv2": "opencv-python",
    "serial": "pyserial",
    "sklearn": "scikit-learn",
}

# Provided by the installed catalog packages on the robot, not by PyPI.
PROVIDED_ELSEWHERE = {"maipai_packages"}


def _norm(name: str) -> str:
    return re.sub(r"[-_.]+", "-", name).lower()


def _requirement_name(spec: str) -> str:
    return _norm(re.split(r"[\s<>=!~;\[(]", spec.strip(), maxsplit=1)[0])


def _declared() -> set[str]:
    project = tomllib.loads((ROOT / "pyproject.toml").read_text())["project"]
    specs = list(project.get("dependencies", []))
    for group in project.get("optional-dependencies", {}).values():
        specs.extend(group)
    return {_requirement_name(s) for s in specs}


def _imported() -> dict[str, set[str]]:
    found: dict[str, set[str]] = {}
    for path in SRC.rglob("*.py"):
        for node in ast.walk(ast.parse(path.read_text(), filename=str(path))):
            names: list[str] = []
            if isinstance(node, ast.Import):
                names = [a.name.split(".")[0] for a in node.names]
            elif isinstance(node, ast.ImportFrom) and node.level == 0 and node.module:
                names = [node.module.split(".")[0]]
            for name in names:
                if name == PACKAGE or name in PROVIDED_ELSEWHERE or name in sys.stdlib_module_names:
                    continue
                found.setdefault(name, set()).add(str(path.relative_to(SRC)))
    return found


def test_every_third_party_import_is_declared():
    declared = _declared()
    missing = {
        name: sorted(files)
        for name, files in _imported().items()
        if _norm(DIST_NAMES.get(name, name)) not in declared
    }
    assert not missing, f"imported but not declared in pyproject.toml: {missing}"
