"""Checks that a bot's feature package follows the package contract (see `packages.py`).

A bot calls `assert_contract(specs, source_root)` from one test. The package is imported in a fresh interpreter so the checks
see a cold import and leave the test process alone. The source is read with `ast`, never executed.
"""

from __future__ import annotations

import ast
import json
import re
import subprocess
import sys
from pathlib import Path

from maipai_bot_host.packages import PackageSpec

BOT_BODY_PREFIX = "maipai_body"
HOME_PACKAGES = ("maipai_home", "maipai_hub", "loki_doki")  # the Home product's packages; a robot package never imports them
_BANNED_WORDS = re.compile("|".join(("stack" + "chan", "rea" + "chy")), re.IGNORECASE)  # built in parts: shared source names no bot
_TIMEOUT_S = 60

_PROBE = r"""
import json, socket, sys, threading
sys.path.insert(0, sys.argv[1])
module = sys.argv[2]
out = {}
import maipai_bot_host
out["host_imports_it"] = any(k == module or k.startswith(module + ".") for k in sys.modules)
opened = []
real_init = socket.socket.__init__
def spy(self, *a, **k):
    opened.append(1)
    real_init(self, *a, **k)
socket.socket.__init__ = spy
before = threading.active_count()
try:
    import importlib
    mod = importlib.import_module(module)
except BaseException as exc:
    out["import_error"] = type(exc).__name__ + ": " + str(exc)
else:
    out["threads"] = threading.active_count() - before
    out["sockets"] = len(opened)
    names = getattr(mod, "__all__", None)
    out["missing"] = [n for n in (names or []) if not hasattr(mod, n)]
print("PROBE:" + json.dumps(out))
"""


def _package_dir(spec: PackageSpec, source_root: Path) -> Path:
    return Path(source_root).joinpath(*spec.module.split("."))


def _banned_import(module: str) -> str | None:
    top = module.split(".")[0]
    if top.startswith(BOT_BODY_PREFIX):
        return "the bot's own body package"
    if top in HOME_PACKAGES:
        return "a Home package"
    return None


def _identifiers(tree: ast.AST):
    """Yield (line, identifier) for every name a program writes in code; strings and comments are not included."""
    for node in ast.walk(tree):
        if isinstance(node, ast.Name):
            yield node.lineno, node.id
        elif isinstance(node, ast.Attribute):
            yield node.lineno, node.attr
        elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            yield node.lineno, node.name
        elif isinstance(node, ast.arg):
            yield node.lineno, node.arg
        elif isinstance(node, ast.keyword) and node.arg:
            yield node.value.lineno, node.arg
        elif isinstance(node, ast.alias):
            yield getattr(node, "lineno", 0), node.name
            if node.asname:
                yield getattr(node, "lineno", 0), node.asname
        elif isinstance(node, ast.ImportFrom) and node.module:
            yield node.lineno, node.module


def _scan_source(spec: PackageSpec, folder: Path) -> list[str]:
    problems: list[str] = []
    for path in sorted(folder.rglob("*.py")):
        rel = path.relative_to(folder)
        try:
            tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
        except SyntaxError as exc:
            problems.append(f"{spec.name}: {rel} does not parse ({exc.msg}, line {exc.lineno}). Fix the syntax error.")
            continue
        for node in ast.walk(tree):
            modules: list[str] = []
            if isinstance(node, ast.Import):
                modules = [a.name for a in node.names]
            elif isinstance(node, ast.ImportFrom) and node.level == 0 and node.module:
                modules = [node.module]
            for module in modules:
                kind = _banned_import(module)
                if kind:
                    problems.append(
                        f"{spec.name}: {rel}:{node.lineno} imports {module}, {kind}. Take what it needs through arguments or seams."
                    )
        seen: set[tuple[int, str]] = set()
        for line, ident in _identifiers(tree):
            if _BANNED_WORDS.search(ident) and (line, ident) not in seen:
                seen.add((line, ident))
                problems.append(f"{spec.name}: {rel}:{line} uses the identifier '{ident}', which names a bot. Use a neutral name.")
    return problems


def _static_init_checks(spec: PackageSpec, init: Path) -> list[str]:
    problems: list[str] = []
    try:
        tree = ast.parse(init.read_text(encoding="utf-8"), filename=str(init))
    except SyntaxError as exc:
        return [f"{spec.name}: __init__.py does not parse ({exc.msg}, line {exc.lineno}). Fix the syntax error."]
    doc = ast.get_docstring(tree, clean=False)
    if not doc or not (doc.splitlines() or [""])[0].strip():
        problems.append(f"{spec.name}: __init__.py needs a docstring whose first line says what the package adds.")
    has_all = any(
        (isinstance(n, ast.Assign) and any(isinstance(t, ast.Name) and t.id == "__all__" for t in n.targets))
        or (isinstance(n, (ast.AnnAssign, ast.AugAssign)) and isinstance(n.target, ast.Name) and n.target.id == "__all__")
        for n in tree.body
    )
    if not has_all:
        problems.append(f"{spec.name}: __init__.py must define __all__ listing its public names.")
    return problems


def _probe(spec: PackageSpec, source_root: Path) -> list[str]:
    try:
        run = subprocess.run(
            [sys.executable, "-c", _PROBE, str(Path(source_root).resolve()), spec.module],
            capture_output=True,
            text=True,
            timeout=_TIMEOUT_S,
            check=False,
        )
    except subprocess.TimeoutExpired:
        return [f"{spec.name}: importing it took over {_TIMEOUT_S} seconds. An import must do no work; move it into a function."]
    line = next((ln for ln in run.stdout.splitlines() if ln.startswith("PROBE:")), None)
    if line is None:
        tail = (run.stderr.strip().splitlines() or ["no output"])[-1]
        return [f"{spec.name}: the import check could not run ({tail})."]
    data = json.loads(line[len("PROBE:") :])
    problems: list[str] = []
    if data.get("host_imports_it"):
        problems.append(f"{spec.name}: 'import maipai_bot_host' imports it. A package loads only through the registry, when enabled.")
    if "import_error" in data:
        problems.append(f"{spec.name}: import failed with {data['import_error']}. Fix the import.")
        return problems
    if data.get("threads", 0) > 0:
        problems.append(f"{spec.name}: importing it started {data['threads']} thread(s). Start threads in a function the bot calls.")
    if data.get("sockets", 0) > 0:
        problems.append(f"{spec.name}: importing it opened {data['sockets']} socket(s). Open connections in a function the bot calls.")
    for name in data.get("missing", []):
        problems.append(f"{spec.name}: __all__ lists '{name}', which the package does not define. Define it or remove it from __all__.")
    return problems


def check_package(spec: PackageSpec, *, source_root: Path) -> list[str]:
    """Return the problems found in one package; an empty list means it follows the contract."""
    folder = _package_dir(spec, source_root)
    problems: list[str] = []
    if folder.name != spec.name:
        problems.append(f"{spec.name}: the folder is '{folder.name}' but the name is '{spec.name}'. Rename one so they match.")
    if spec.module.split(".")[-1] != spec.name:
        problems.append(f"{spec.name}: the module path '{spec.module}' must end with '{spec.name}'.")
    init = folder / "__init__.py"
    if not init.is_file():
        problems.append(f"{spec.name}: {init} does not exist. The package needs an __init__.py under the source root.")
        return problems
    problems += _static_init_checks(spec, init)
    problems += _scan_source(spec, folder)
    problems += _probe(spec, source_root)
    return problems


def assert_contract(specs: list[PackageSpec] | tuple[PackageSpec, ...], source_root: Path) -> None:
    """Raise AssertionError listing every problem in every package. A bot calls this from one test."""
    problems: list[str] = []
    for spec in specs:
        problems += check_package(spec, source_root=source_root)
    if problems:
        raise AssertionError("Package contract problems:\n- " + "\n- ".join(problems))
