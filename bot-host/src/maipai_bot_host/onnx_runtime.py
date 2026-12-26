"""The one way to load onnxruntime inside MaiPai code.

onnxruntime sends telemetry to Microsoft unless it is switched off before the import (measured on onnxruntime 1.30.0,
macOS arm64: ``disable_telemetry_events()`` alone still connected; ``ORT_DISABLE_TELEMETRY=1`` before the import sent nothing).
Every import of onnxruntime in bot-host and in the bots goes through ``load()``. A test and the drift guard fail on a direct
import. ``load()`` imports lazily: a feature that is off never calls it.
"""

from __future__ import annotations

import os
from types import ModuleType


def load() -> ModuleType:
    """Return the onnxruntime module with its telemetry switched off. Raises ImportError when it is not installed."""
    os.environ["ORT_DISABLE_TELEMETRY"] = "1"
    import onnxruntime  # the one allowed direct import

    disable = getattr(onnxruntime, "disable_telemetry_events", None)
    if disable is not None:
        disable()
    return onnxruntime
