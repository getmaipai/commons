"""Where the shared spec directory is, for shared code that reads it (the speech normalizer).

A bot knows how its own checkout, wheel and vendored snapshot are laid out, so it hands in a resolver once
(``configure``); without one, only ``MAIPAI_SPEC_DIR`` answers.
"""

from __future__ import annotations

import os
from collections.abc import Callable
from pathlib import Path

from maipai_bot_host import seams


def configure(resolver: Callable[[], Path] | None) -> None:
    seams.set_spec_resolver(resolver)


def spec_root() -> Path:
    configured = os.environ.get("MAIPAI_SPEC_DIR")
    if configured:
        return Path(configured)
    if seams.spec_resolver is None:
        raise RuntimeError("No spec directory is known. Set MAIPAI_SPEC_DIR, or have the bot's package call spec_pin.configure.")
    return Path(seams.spec_resolver())
