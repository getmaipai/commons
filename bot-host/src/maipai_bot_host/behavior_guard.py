"""The behavior guard: commons defines every bot behavior, a bot only implements it.

Run ``python -m maipai_bot_host.behavior_guard <bot code dir> --debt <file> [--seams <file>] [--capabilities <file>]``
from a bot's ``check.sh``. It finds four kinds of offender:

* ``wire <type>``: the bot sends or handles a Home message type that ``wire_types`` does not define.
* ``module <path>``: a behavior module that neither imports ``maipai_bot_host`` nor is listed in the seams file as a
  pure body seam (hardware glue). The seams file has one line each: ``<path>  # <why it is body only>``.
* ``capability <name> undeclared`` / ``capability <name> unimplemented``: the bot imports the shared module that
  implements a capability but does not declare it, or declares it without importing that module.
* ``debt``: the debt file itself is wrong (see below).

Known offenders go in the debt file, one line each: ``<offender>  # <reason>``. The first line is
``# count: N`` and N must equal the number of entries. The file may only shrink: a listed line that no longer
offends fails (delete it and lower the count), and a new offender fails (fix it; do not list it).
"""

from __future__ import annotations

import argparse
import ast
import re
import sys
from pathlib import Path

from maipai_bot_host import capabilities as _caps
from maipai_bot_host import wire_types

# The shared module whose import means "this bot implements the capability".
CAPABILITY_MODULES: dict[str, tuple[str, ...]] = {
    "state_report": ("maipai_bot_host.link.state_frame",),
    "hub_pairing": ("maipai_bot_host.link.pairing_flow",),
    "host_address": ("maipai_bot_host.host_address",),
    "lan_advert": ("maipai_bot_host.lan_advert",),
    "network_page": ("maipai_bot_host.network_page",),
    "time_page": ("maipai_bot_host.time_page", "maipai_bot_host.sntp_probe"),
    "announce_speech": ("maipai_bot_host.link.announce_speech",),
    "brain_rediscovery": ("maipai_bot_host.link.rediscovery",),
    "canned_clips": ("maipai_bot_host.speech.offline_clips",),
    "care_mood": ("maipai_bot_host.care_mood",),
    "child_gate": ("maipai_bot_host.child_gate",),
    "duplex_voice": ("maipai_bot_host.speech.duplex",),
    "hand_gestures": ("maipai_bot_host.presence.hand_feed",),
    "overheard": ("maipai_bot_host.presence.overheard_wire",),
    "speaker_evidence_feed": ("maipai_bot_host.presence.source_feed",),
    "room_talk": ("maipai_bot_host.presence.room_talk",),
    "wake_first": ("maipai_bot_host.speech.wake_first",),
    "link_watchdog": ("maipai_bot_host.link.watchdog",),
    "motors_off_held": ("maipai_bot_host.presence.handling_reaction",),
    "pulse": ("maipai_bot_host.pulse",),
    "shared_look": ("maipai_bot_host.presence.shared_look_runner",),
    "self_voice_guard": ("maipai_bot_host.speech.self_voice",),
    "wake_soft_word": ("maipai_bot_host.presence.soft_word",),
    "wake_stare": ("maipai_bot_host.presence.stare_wake_runner",),
}

_SKIP_NAMES = {"__init__.py", "__main__.py", "cli.py", "conftest.py"}
_SKIP_PARTS = {"__pycache__", "tests", "test", "dashboard", "bodies", "hal", ".venv", "node_modules", "scripts"}
_TYPE_FILE = re.compile(r"(home|link|duplex|channel|client|gateway|wire|hub)", re.I)
_TYPE_VALUE = re.compile(r"^[a-z][a-z0-9_-]*$")
_TYPE_KEYS = {"type", "kind"}


def _py_files(root: Path) -> list[Path]:
    """Behavior candidates: not package markers, tests, hardware layers or translation tables (``i18n*`` is data)."""
    return sorted(
        p
        for p in root.rglob("*.py")
        if p.name not in _SKIP_NAMES and not p.name.startswith("i18n") and not (_SKIP_PARTS & set(p.relative_to(root).parts))
    )


def _parse(path: Path) -> ast.AST | None:
    try:
        return ast.parse(path.read_text(encoding="utf-8"))
    except (SyntaxError, UnicodeDecodeError):
        return None


def _imports(tree: ast.AST) -> set[str]:
    out: set[str] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            out.update(a.name for a in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module and not node.level:
            out.add(node.module)
            out.update(f"{node.module}.{a.name}" for a in node.names)
    return out


def _is_key(node: ast.AST) -> bool:
    """``x["type"]``, ``x.get("type")`` or ``x.get("kind")``."""
    if isinstance(node, ast.Subscript) and isinstance(node.slice, ast.Constant):
        return node.slice.value in _TYPE_KEYS
    if isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute) and node.func.attr == "get" and node.args:
        a = node.args[0]
        return isinstance(a, ast.Constant) and a.value in _TYPE_KEYS
    return False


def message_types(root: Path) -> dict[str, str]:
    """Every message type literal the bot's Home-facing code uses, mapped to ``path:line`` of its first use."""
    found: dict[str, str] = {}
    for path in _py_files(root):
        text = path.read_text(encoding="utf-8", errors="replace")
        rel = path.relative_to(root).as_posix()
        if not (_TYPE_FILE.search(path.name) or "duplex" in text or "device-command" in text):
            continue
        tree = _parse(path)
        if tree is None:
            continue
        for node in ast.walk(tree):
            lits: list[tuple[str, int]] = []
            if isinstance(node, ast.Dict):
                for k, v in zip(node.keys, node.values):
                    if isinstance(k, ast.Constant) and k.value in _TYPE_KEYS and isinstance(v, ast.Constant) and isinstance(v.value, str):
                        lits.append((v.value, v.lineno))
            elif isinstance(node, ast.Compare) and _is_key(node.left):
                for c in node.comparators:
                    if isinstance(c, ast.Constant) and isinstance(c.value, str):
                        lits.append((c.value, c.lineno))
                    elif isinstance(c, (ast.Tuple, ast.Set, ast.List)):
                        lits += [(e.value, e.lineno) for e in c.elts if isinstance(e, ast.Constant) and isinstance(e.value, str)]
            for value, line in lits:
                if _TYPE_VALUE.match(value):
                    found.setdefault(value, f"{rel}:{line}")
    return found


def read_reasoned(path: Path | None) -> tuple[dict[str, str], list[str]]:
    """A file of ``<entry>  # <reason>`` lines as ``{entry: reason}`` plus the problems found."""
    entries: dict[str, str] = {}
    problems: list[str] = []
    if path is None or not path.exists():
        return entries, problems
    for n, raw in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        entry, _, why = line.partition("#")
        entry, why = " ".join(entry.split()), why.strip()
        if not why:
            problems.append(f"{path}:{n}: '{entry}' has no reason. Add '# <why>'.")
        entries[entry] = why
    return entries, problems


def declared_capabilities(root: Path, extra: Path | None) -> set[str]:
    """Capability names in any ``capabilities=`` keyword of the bot code, plus the optional one-per-line file."""
    names: set[str] = set()
    for path in sorted(root.rglob("*.py")):
        if "__pycache__" in path.parts:
            continue
        tree = _parse(path)
        # ``capabilities=NAME``: follow NAME to a module-level assignment in the same file (``NAME = frozenset({...})``).
        constants = {
            t.id: stmt.value
            for stmt in (tree.body if tree else ())
            if isinstance(stmt, ast.Assign)
            for t in stmt.targets
            if isinstance(t, ast.Name)
        }
        for node in ast.walk(tree) if tree else ():
            if isinstance(node, ast.keyword) and node.arg == "capabilities":
                value = constants.get(node.value.id, node.value) if isinstance(node.value, ast.Name) else node.value
                names.update(
                    n.value for n in ast.walk(value) if isinstance(n, ast.Constant) and isinstance(n.value, str) and n.value in _caps.KNOWN
                )
    if extra is not None and extra.exists():
        for raw in extra.read_text(encoding="utf-8").splitlines():
            word = raw.partition("#")[0].strip()
            if word:
                names.add(word)
    return names


def offenders(root: Path, seams: Path | None = None, cap_file: Path | None = None) -> dict[str, str]:
    """Every current offender as ``{key: what to do}``."""
    out: dict[str, str] = {}
    for mtype, where in message_types(root).items():
        if mtype not in wire_types.ALL:
            out[f"wire {mtype}"] = (
                f"{where}: message type '{mtype}' is not defined in commons. Add it to maipai_bot_host/wire_types.py "
                "(with its shared module), tag, then use it here."
            )
    seam_ok, _ = read_reasoned(seams)
    imported: set[str] = set()
    # Hardware layers (bodies, hal) are not behavior candidates, but what they import still counts as implemented.
    for path in sorted(root.rglob("*.py")):
        if "__pycache__" not in path.parts and (tree := _parse(path)) is not None:
            imported |= _imports(tree)
    for path in _py_files(root):
        tree = _parse(path)
        if tree is None:
            continue
        rel = path.relative_to(root).as_posix()
        imps = _imports(tree)
        imported |= imps
        if not any(i == "maipai_bot_host" or i.startswith("maipai_bot_host.") for i in imps) and rel not in seam_ok:
            out[f"module {rel}"] = (
                f"{rel}: a behavior module that imports nothing from maipai_bot_host. Move the definition into commons "
                "bot-host and keep only the body seam here, or list it in the seams file as hardware glue with the reason."
            )
    declared = declared_capabilities(root, cap_file)
    for cap, mods in CAPABILITY_MODULES.items():
        uses = any(i == m or i.startswith(m + ".") for i in imported for m in mods)
        if uses and cap not in declared:
            out[f"capability {cap} undeclared"] = (
                f"the bot uses {mods[0]} but does not declare capability '{cap}'. Add it to its BotIdentity."
            )
        elif cap in declared and not uses:
            out[f"capability {cap} unimplemented"] = (
                f"the bot declares '{cap}' but never imports {mods[0]}. Implement it or drop the declaration."
            )
    return out


def check(root: Path, debt: Path | None = None, seams: Path | None = None, cap_file: Path | None = None) -> list[str]:
    """The problems, empty when every offender is listed in the debt file and every debt line still offends."""
    current = offenders(root, seams, cap_file)
    listed, problems = read_reasoned(debt)
    _, seam_problems = read_reasoned(seams)
    problems += seam_problems
    for key, msg in sorted(current.items()):
        if key not in listed:
            problems.append(msg)
    for key in sorted(listed):
        if key not in current:
            problems.append(f"debt file: '{key}' no longer offends. Delete that line and lower the count.")
    if debt is not None and debt.exists():
        first = debt.read_text(encoding="utf-8").splitlines()[:1]
        m = re.match(r"#\s*count:\s*(\d+)\s*$", first[0]) if first else None
        if not m:
            problems.append(f"{debt}: the first line must be '# count: {len(listed)}'.")
        elif int(m.group(1)) != len(listed):
            problems.append(f"{debt}: the count says {m.group(1)} but the file lists {len(listed)}. The count only goes down; fix both.")
    return problems


def write_debt(root: Path, debt: Path, seams: Path | None = None, cap_file: Path | None = None, reason: str = "") -> int:
    """Write today's offenders as the debt file (first run only). Returns the count."""
    current = offenders(root, seams, cap_file)
    lines = [
        f"# count: {len(current)}",
        "# Known behavior offenders (python -m maipai_bot_host.behavior_guard). Only shrinks; see that module.",
    ]
    lines += [f"{key}  # {reason}" for key in sorted(current)]
    debt.parent.mkdir(parents=True, exist_ok=True)
    debt.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return len(current)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="python -m maipai_bot_host.behavior_guard")
    ap.add_argument("code_dir", type=Path)
    ap.add_argument("--debt", type=Path, default=None)
    ap.add_argument("--seams", type=Path, default=None)
    ap.add_argument(
        "--capabilities", type=Path, default=None, help="one capability name per line, for a bot with no BotIdentity in its code"
    )
    ap.add_argument("--init-debt", metavar="REASON", default=None, help="write the debt file from today's offenders (first run only)")
    args = ap.parse_args(argv)
    if args.init_debt is not None:
        n = write_debt(args.code_dir, args.debt, args.seams, args.capabilities, args.init_debt)
        print(f"behavior: wrote {n} offenders to {args.debt}")
        return 0
    problems = check(args.code_dir, args.debt, args.seams, args.capabilities)
    for p in problems:
        print(f"behavior: {p}", file=sys.stderr)
    if not problems:
        n = len(read_reasoned(args.debt)[0])
        print(f"behavior: ok ({n} known offenders in the debt file)")
    return 1 if problems else 0


if __name__ == "__main__":
    raise SystemExit(main())
