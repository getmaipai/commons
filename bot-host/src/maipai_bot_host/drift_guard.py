"""The drift guard: a bot may not carry its own copy of a shared module.

Run ``python -m maipai_bot_host.drift_guard <bot package dir> [--allow <file>]`` from a bot's ``check.sh``.
It fails when the bot defines a module whose path inside its package equals the path of a module in this
package (each program's own ``cli.py`` at the top of its package aside), or whose name has the role of a
shared dashboard or settings module (``dashboard*``, ``settings_ui*``, ``shell_style*``, ``home_page*``,
``brain_page*``, ``settings_server*``).
A bot module that has a real reason to stay goes in the allow file, one line each:
``<path inside the package>  # <why it stays>``. A line without a reason is refused, and so is a line
naming a module the bot no longer has, so the list can only shrink.
It also fails when a bot file imports onnxruntime directly (onnxruntime sends telemetry to Microsoft unless it is switched
off before the import; ``maipai_bot_host.onnx_runtime.load()`` does that). A file that must import it anyway goes in the
same allow file with a reason.
"""

from __future__ import annotations

import argparse
import ast
import re
import sys
from pathlib import Path

_ROLE = re.compile(r"^(dashboard|settings_ui|shell_style|home_page|brain_page|settings_server)(_|\.py$|/)")
_SKIP = {"__init__.py", "__main__.py"}
# A program's own command line is never a copy of another's: each bot has its command in ``cli.py`` at the top of its
# package, and this package has its own there too (the shared host modes). Only that one top-level path is exempt.
_OWN_ENTRY = {"cli.py"}


def shared_paths() -> set[str]:
    """Every ``.py`` path (relative, with forward slashes) of this package, minus the package markers."""
    root = Path(__file__).resolve().parent
    return {p.relative_to(root).as_posix() for p in root.rglob("*.py") if p.name not in _SKIP and "__pycache__" not in p.parts}


def bot_paths(package_dir: Path) -> set[str]:
    return {
        p.relative_to(package_dir).as_posix() for p in package_dir.rglob("*.py") if p.name not in _SKIP and "__pycache__" not in p.parts
    }


def imports_onnxruntime(source: str) -> bool:
    """True when the code imports onnxruntime directly. Comments and strings do not count."""
    try:
        tree = ast.parse(source)
    except SyntaxError:
        return False
    for node in ast.walk(tree):
        if isinstance(node, ast.Import) and any(a.name.split(".")[0] == "onnxruntime" for a in node.names):
            return True
        if isinstance(node, ast.ImportFrom) and node.level == 0 and (node.module or "").split(".")[0] == "onnxruntime":
            return True
    return False


def read_allow(path: Path | None) -> tuple[dict[str, str], list[str]]:
    """The allow file as ``{module path: reason}`` plus the problems found in it."""
    allowed: dict[str, str] = {}
    problems: list[str] = []
    if path is None or not path.exists():
        return allowed, problems
    for n, raw in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        mod, _, why = line.partition("#")
        mod, why = mod.strip(), why.strip()
        if not why:
            problems.append(f"{path}:{n}: '{mod}' has no reason. Add '# <why this module stays in the bot>' or delete the module.")
        allowed[mod] = why
    return allowed, problems


def check(package_dir: Path, allow_file: Path | None = None) -> list[str]:
    """The list of problems, empty when the bot carries no copy of a shared module."""
    allowed, problems = read_allow(allow_file)
    shared = shared_paths()
    mine = bot_paths(package_dir)
    for mod in sorted(mine):
        if mod not in allowed and imports_onnxruntime((package_dir / mod).read_text(encoding="utf-8", errors="replace")):
            problems.append(
                f"{mod}: imports onnxruntime directly, which sends telemetry to Microsoft. Use "
                "maipai_bot_host.onnx_runtime.load() instead, or list the file in the allow file with the reason it must stay."
            )
        if mod in allowed:
            continue
        if mod in shared and mod not in _OWN_ENTRY:
            problems.append(
                f"{mod}: the shared package already has maipai_bot_host/{mod}. Delete the bot copy and use the shared one, "
                "or move the fix into commons bot-host and delete it here."
            )
        elif _ROLE.match(Path(mod).name) or _ROLE.match(mod):
            problems.append(
                f"{mod}: this has the role of a shared dashboard or settings module. Fix it once in commons bot-host through a seam "
                "(docs/dev/dashboard-navigation.md), or list it in the allow file with the reason it must stay."
            )
    for mod in sorted(allowed):
        if mod not in mine:
            problems.append(f"allow file: '{mod}' is no longer in the bot. Delete that line.")
    return problems


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="python -m maipai_bot_host.drift_guard")
    ap.add_argument("package_dir", type=Path)
    ap.add_argument("--allow", type=Path, default=None)
    args = ap.parse_args(argv)
    problems = check(args.package_dir, args.allow)
    for p in problems:
        print(f"drift: {p}", file=sys.stderr)
    if not problems:
        print("drift: ok")
    return 1 if problems else 0


if __name__ == "__main__":
    raise SystemExit(main())
