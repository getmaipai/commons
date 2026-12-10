"""The contract for a bot's optional feature packages: a name, a module path, and one switch in the bot's config.

A bot registers one `PackageSpec` per package it carries (`maipai_packages/<name>` in its own source) and asks the registry to load it.
A package that is off is never imported. This module imports nothing heavy and names no bot; the bot supplies the config lookup.
"""

from __future__ import annotations

import importlib
from collections.abc import Callable
from dataclasses import dataclass
from types import ModuleType

ConfigLookup = Callable[[str], "bool | None"]  # (package name) -> True / False from the bot's config, None = not set


@dataclass(frozen=True)
class PackageSpec:
    name: str  # the package folder name, for example "pantry"
    module: str  # the dotted import path, ending in the name
    summary: str  # one line: what the package adds
    default_enabled: bool = False  # used when the bot's config does not say
    needs: tuple[str, ...] = ()  # names of other packages that must be on too


class PackageRegistry:
    def __init__(self) -> None:
        self._specs: dict[str, PackageSpec] = {}

    def register(self, spec: PackageSpec) -> PackageSpec:
        if spec.name in self._specs:
            raise ValueError(f"Package '{spec.name}' is already registered. Register each package once, from the bot's own package.")
        self._specs[spec.name] = spec
        return spec

    def names(self) -> list[str]:
        return sorted(self._specs)

    def get(self, name: str) -> PackageSpec:
        try:
            return self._specs[name]
        except KeyError:
            raise KeyError(f"Unknown package '{name}'. Registered packages: {', '.join(self.names()) or 'none'}.") from None

    def is_enabled(self, name: str, config_lookup: ConfigLookup) -> bool:
        """True when the bot's config switches the package on, or says nothing and the spec defaults to on. Needs are not checked here."""
        spec = self.get(name)
        value = config_lookup(name)
        return spec.default_enabled if value is None else bool(value)

    def load(self, name: str, config_lookup: ConfigLookup) -> ModuleType | None:
        """Import the package module when it is enabled; return None (and import nothing) when it is off."""
        spec = self.get(name)
        if not self.is_enabled(name, config_lookup):
            return None
        for need in spec.needs:
            if need not in self._specs:
                raise RuntimeError(f"Package '{name}' needs '{need}', which is not registered. Register '{need}' or remove it from needs.")
            if not self.is_enabled(need, config_lookup):
                raise RuntimeError(
                    f"Package '{name}' needs '{need}', which is off. Enable '{need}' or disable '{name}' in the bot's config."
                )
        try:
            return importlib.import_module(spec.module)
        except ImportError as exc:
            raise RuntimeError(
                f"Package '{name}' is enabled but its module '{spec.module}' could not be imported: {exc}. "
                f"Install what it needs or disable '{name}' in the bot's config."
            ) from exc

    def reset_for_tests(self) -> None:
        self._specs.clear()


registry = PackageRegistry()


def reset_for_tests() -> None:
    registry.reset_for_tests()
