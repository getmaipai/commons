"""The package registry: register, enabled switch, lazy load, needs."""

from __future__ import annotations

import sys

import pytest

from maipai_bot_host import packages
from maipai_bot_host.packages import PackageRegistry, PackageSpec


def _spec(name="pantry", module="json", **kw):
    return PackageSpec(name, module, f"the {name} package", **kw)


def test_register_get_names():
    reg = PackageRegistry()
    reg.register(_spec("b"))
    reg.register(_spec("a"))
    assert reg.names() == ["a", "b"]
    assert reg.get("a").name == "a"


def test_duplicate_raises():
    reg = PackageRegistry()
    reg.register(_spec())
    with pytest.raises(ValueError, match="pantry"):
        reg.register(_spec())


def test_unknown_names_the_package():
    with pytest.raises(KeyError, match="nope"):
        PackageRegistry().get("nope")


def test_enabled_defaults_false_and_config_wins():
    reg = PackageRegistry()
    reg.register(_spec())
    reg.register(_spec("on", default_enabled=True))
    assert reg.is_enabled("pantry", lambda n: None) is False
    assert reg.is_enabled("pantry", lambda n: True) is True
    assert reg.is_enabled("on", lambda n: None) is True
    assert reg.is_enabled("on", lambda n: False) is False


def test_load_off_returns_none_and_does_not_import(monkeypatch):
    reg = PackageRegistry()
    reg.register(_spec(module="maipai_fake_never_imported.pantry"))
    calls = []
    monkeypatch.setattr(packages.importlib, "import_module", lambda m: calls.append(m))
    assert reg.load("pantry", lambda n: None) is None
    assert reg.load("pantry", lambda n: False) is None
    assert calls == []


def test_load_on_imports():
    reg = PackageRegistry()
    reg.register(_spec(module="json.tool"))
    sys.modules.pop("json.tool", None)
    mod = reg.load("pantry", lambda n: True)
    assert mod is sys.modules["json.tool"]


def test_load_import_failure_names_the_package():
    reg = PackageRegistry()
    reg.register(_spec(module="maipai_fake_missing.pantry"))
    with pytest.raises(RuntimeError, match="pantry.*maipai_fake_missing"):
        reg.load("pantry", lambda n: True)


def test_needs_must_be_on():
    reg = PackageRegistry()
    reg.register(_spec("base"))
    reg.register(_spec("top", needs=("base",)))
    with pytest.raises(RuntimeError, match="needs 'base'"):
        reg.load("top", lambda n: n == "top")
    assert reg.load("top", lambda n: True) is not None


def test_needs_unregistered():
    reg = PackageRegistry()
    reg.register(_spec("top", needs=("ghost",)))
    with pytest.raises(RuntimeError, match="ghost"):
        reg.load("top", lambda n: True)


def test_module_registry_reset():
    packages.registry.register(_spec("tmp"))
    assert "tmp" in packages.registry.names()
    packages.reset_for_tests()
    assert packages.registry.names() == []
