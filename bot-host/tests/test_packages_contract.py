"""The contract checker, run against small fake packages written into tmp_path."""

from __future__ import annotations

import textwrap
from pathlib import Path

import pytest

from maipai_bot_host.packages import PackageSpec
from maipai_bot_host.packages_contract import assert_contract, check_package

GOOD_INIT = '"""Adds a fake thing.\n\nMore words."""\n\nfrom .core import thing\n\n__all__ = ["thing"]\n'


def _make(root: Path, name: str, init: str = GOOD_INIT, extra: dict[str, str] | None = None, top: str = "fakepk") -> PackageSpec:
    pkg = root / top / name
    pkg.mkdir(parents=True)
    (root / top / "__init__.py").write_text("", encoding="utf-8")
    (pkg / "__init__.py").write_text(init, encoding="utf-8")
    (pkg / "core.py").write_text("def thing():\n    return 1\n", encoding="utf-8")
    for fname, body in (extra or {}).items():
        (pkg / fname).write_text(textwrap.dedent(body), encoding="utf-8")
    return PackageSpec(name, f"{top}.{name}", "fake")


def _problems(tmp_path, name, **kw):
    spec = _make(tmp_path, name, **kw)
    return check_package(spec, source_root=tmp_path)


def test_good_package_passes(tmp_path):
    spec = _make(tmp_path, "good")
    assert check_package(spec, source_root=tmp_path) == []
    assert_contract([spec], tmp_path)


def test_module_path_must_end_with_name(tmp_path):
    spec = _make(tmp_path, "good")
    bad = PackageSpec("other", spec.module, "fake")
    assert any("must end with 'other'" in p for p in check_package(bad, source_root=tmp_path))


def test_missing_docstring(tmp_path):
    problems = _problems(tmp_path, "nodoc", init='from .core import thing\n__all__ = ["thing"]\n')
    assert any("docstring" in p for p in problems)


def test_empty_first_line_docstring(tmp_path):
    problems = _problems(tmp_path, "blank", init='"""\nBody only."""\nfrom .core import thing\n__all__ = ["thing"]\n')
    assert any("docstring" in p for p in problems)


def test_missing_all(tmp_path):
    problems = _problems(tmp_path, "noall", init='"""Doc."""\nfrom .core import thing\n')
    assert any("__all__" in p for p in problems)


def test_all_name_missing(tmp_path):
    problems = _problems(tmp_path, "ghostname", init='"""Doc."""\n__all__ = ["ghost"]\n')
    assert any("'ghost'" in p for p in problems)


def test_thread_at_import(tmp_path):
    init = '"""Doc."""\nimport threading\nthreading.Thread(target=lambda: __import__("time").sleep(2), daemon=True).start()\n__all__ = []\n'
    assert any("thread" in p for p in _problems(tmp_path, "thr", init=init))


def test_socket_at_import(tmp_path):
    init = '"""Doc."""\nimport socket\n_s = socket.socket()\n_s.close()\n__all__ = []\n'
    assert any("socket" in p for p in _problems(tmp_path, "sock", init=init))


@pytest.mark.parametrize("line", ["import maipai_body_x.core", "from maipai_body_x import y", "from maipai_home import z"])
def test_forbidden_imports(tmp_path, line):
    problems = _problems(tmp_path, "imp", extra={"more.py": line + "\n"})
    assert any("imports" in p and "more.py" in p for p in problems)


@pytest.mark.parametrize("src", ["def stackchan_go():\n    pass\n", "ReachyThing = 1\n", "from os import path as stackchan_path\n"])
def test_bot_words_in_identifiers(tmp_path, src):
    problems = _problems(tmp_path, "words", extra={"more.py": src})
    assert any("names a bot" in p for p in problems)


def test_bot_words_in_strings_and_comments_are_allowed(tmp_path):
    src = '# Works on StackChan too\nNOTE = "reachy"\n'
    assert _problems(tmp_path, "okwords", extra={"more.py": src}) == []


def test_import_failure_reported(tmp_path):
    problems = _problems(tmp_path, "broken", init='"""Doc."""\nimport no_such_module_xyz\n__all__ = []\n')
    assert any("import failed" in p for p in problems)


def test_host_importing_the_package_is_a_problem(tmp_path):
    # A host whose own __init__ pulls the package in, shadowing the real host on the probe's path.
    spec = _make(tmp_path, "good", top="maipai_bot_host")
    (tmp_path / "maipai_bot_host" / "__init__.py").write_text("from . import good\n", encoding="utf-8")
    assert any("'import maipai_bot_host' imports it" in p for p in check_package(spec, source_root=tmp_path))


def test_host_leaves_a_clean_package_alone(tmp_path):
    spec = _make(tmp_path, "good")
    assert not any("'import maipai_bot_host'" in p for p in check_package(spec, source_root=tmp_path))


def test_assert_contract_lists_all_problems(tmp_path):
    a = _make(tmp_path, "a", init="from .core import thing\n")
    b = _make(tmp_path, "b", init='"""Doc."""\n__all__ = ["ghost"]\n')
    with pytest.raises(AssertionError) as err:
        assert_contract([a, b], tmp_path)
    text = str(err.value)
    assert "a: __init__.py needs a docstring" in text
    assert "b: __all__ lists 'ghost'" in text
