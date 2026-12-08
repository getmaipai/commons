"""What a bot tells the shared package, in one light module.

A bot calls these once, when its own package is imported. This module imports nothing heavy (no numpy, no requests), so a bot that fills
its seams does not load the speech engines; the shared code reads each answer on first use. Each answer is a callable, so the bot may
import its own heavy modules late.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable
from pathlib import Path
from typing import Any

pin_source: Callable[[str, str], Any] | None = None  # (asset_id, unavailable_hint) -> PinnedAsset
spec_resolver: Callable[[], Path] | None = None  # the shared spec directory
command_phrases_source: Callable[[], Iterable[str]] | None = None  # the first phrase of each fixed command
setting_keys_source: Callable[[], Any] | None = None  # the bot's setting-key module
repo_root: Path | None = None  # the bot's repository folder (audio captures are refused inside it)


def set_pin_source(source: Callable[[str, str], Any] | None) -> None:
    global pin_source
    pin_source = source


def set_spec_resolver(resolver: Callable[[], Path] | None) -> None:
    global spec_resolver
    spec_resolver = resolver


def set_command_phrases(source: Callable[[], Iterable[str]] | None) -> None:
    global command_phrases_source
    command_phrases_source = source


def set_setting_keys(source: Callable[[], Any] | None) -> None:
    global setting_keys_source
    setting_keys_source = source


def set_repo_root(path: Path | None) -> None:
    global repo_root
    repo_root = Path(path).resolve() if path is not None else None
