"""Test wiring for the shared speech package: a bot would configure these once in its own package."""

from __future__ import annotations

import json
import os
from pathlib import Path

from maipai_bot_host import model_assets

_SPEC = Path(__file__).resolve().parents[2] / "spec"
os.environ.setdefault("MAIPAI_SPEC_DIR", str(_SPEC))


def _pin(asset_id: str, hint: str) -> model_assets.PinnedAsset:
    for entry in json.loads((_SPEC / "assets" / "robot-assets.json").read_text(encoding="utf-8")):
        if entry["id"] == asset_id:
            return model_assets.PinnedAsset(entry["id"], entry["file"], entry["sha256"], hint)
    raise KeyError(asset_id)


model_assets.configure_pin_source(_pin)
