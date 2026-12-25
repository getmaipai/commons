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


# ---- the two bots' exact identities and seams, for the tests of the shared host services ----------------------------
import pytest  # noqa: E402

from maipai_bot_host import identity, seams  # noqa: E402

_SEAM_NAMES = (
    "network_facts",
    "time_read",
    "time_save_source",
    "time_save_zone",
    "data_dir_fn",
    "sensor_settle_s",
    "service_env_extra",
    "service_env_pass",
    "health_pair_wording",
)


def _stackchan_identity() -> identity.BotIdentity:
    return identity.BotIdentity(
        command="stackchan",
        api_prefix="/api/stackchan",
        settings_port_env="MAIPAI_STACKCHAN_SETTINGS_PORT",
        settings_port_default=8051,
        product_name="StackChan",
        repo="getmaipai/stackchan",
        dist_name="maipai-bot",
    )


def _reachy_identity() -> identity.BotIdentity:
    return identity.BotIdentity(
        command="reachy-mini",
        api_prefix="/api/reachy-mini",
        settings_port_env="MAIPAI_REACHY_MINI_SETTINGS_PORT",
        settings_port_default=8051,
        product_name="Reachy",
        repo="getmaipai/reachy-mini",
        service_task="MaiPai Reachy Mini",
    )


@pytest.fixture(params=["stackchan", "reachy"])
def bot(request):
    """Each of the two bots in turn: its exact identity and seams are configured for the test, then put back."""
    saved_identity = identity._current
    saved_seams = {name: getattr(seams, name) for name in _SEAM_NAMES}
    try:
        if request.param == "stackchan":
            identity.configure(_stackchan_identity())
            seams.set_service_env(
                {"MAIPAI_HUB_HOST": "1"},
                ["MAIPAI_XIAOZHI_PORT", "MAIPAI_STACKCHAN_AVATAR_PORT", "MAIPAI_STACKCHAN_SETTINGS_PORT", "MAIPAI_VISION_PORT"],
            )
            seams.set_health_pair_wording(True)
            seams.set_data_dir(None)  # MAIPAI_BOT_DATA_DIR, else ~/.local/share/maipai-bot
        else:
            identity.configure(_reachy_identity())
            seams.set_service_env({}, [])
            seams.set_health_pair_wording(False)
            seams.set_data_dir(lambda: Path(os.environ.get("MAIPAI_BOT_DATA_DIR") or (Path.home() / ".local/share/maipai-bot")))
        yield request.param
    finally:
        identity._current = saved_identity
        for name, value in saved_seams.items():
            setattr(seams, name, value)


@pytest.fixture
def stackchan(bot):
    if bot != "stackchan":
        pytest.skip("StackChan's wording only")


@pytest.fixture
def reachy(bot):
    if bot != "reachy":
        pytest.skip("Reachy's wording only")
