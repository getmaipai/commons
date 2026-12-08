"""Where the shared spec directory is, for shared code that reads it (the speech normalizer).

A bot knows how its own checkout, wheel and vendored snapshot are laid out, so it hands in a resolver once
(``configure``); without one, only ``MAIPAI_SPEC_DIR`` answers.
"""

from __future__ import annotations

import os
from collections.abc import Callable
from pathlib import Path

_resolver: Callable[[], Path] | None = None


def configure(resolver: Callable[[], Path] | None) -> None:
    global _resolver
    _resolver = resolver


def spec_root() -> Path:
    configured = os.environ.get("MAIPAI_SPEC_DIR")
    if configured:
        return Path(configured)
    if _resolver is None:
        raise RuntimeError("No spec directory is known. Set MAIPAI_SPEC_DIR, or have the bot's package call spec_pin.configure.")
    return Path(_resolver())
