"""The hooks a bot fills in for the shared speech package."""

from __future__ import annotations

import pytest

from maipai_bot_host import model_assets, spec_pin
from maipai_bot_host.speech import delivery_mode, kws


def test_command_phrases_come_from_the_bot_and_are_read_late():
    kws.configure_command_phrases(lambda: ["stop it", "be quiet"])
    try:
        assert kws.KEYWORD_PHRASES == ("stop it", "be quiet")
        assert kws.tag_to_phrase("@be_quiet") == "be quiet"
        assert kws.tag_to_phrase("@nothing") is None
    finally:
        kws.configure_command_phrases(None)
    with pytest.raises(RuntimeError, match="command phrases"):
        kws.keyword_phrases()


def test_spec_root_prefers_the_environment_then_the_bots_resolver(monkeypatch, tmp_path):
    monkeypatch.delenv("MAIPAI_SPEC_DIR", raising=False)
    spec_pin.configure(None)
    with pytest.raises(RuntimeError, match="MAIPAI_SPEC_DIR"):
        spec_pin.spec_root()
    spec_pin.configure(lambda: tmp_path)
    try:
        assert spec_pin.spec_root() == tmp_path
        monkeypatch.setenv("MAIPAI_SPEC_DIR", str(tmp_path / "env"))
        assert spec_pin.spec_root() == tmp_path / "env"
    finally:
        spec_pin.configure(None)


def test_pinned_asset_asks_the_configured_source(monkeypatch):
    monkeypatch.setattr(model_assets, "_pin_source", lambda i, h: model_assets.PinnedAsset(i, "f", "0" * 64, h))
    assert model_assets.pinned_asset("x", unavailable_hint="why").unavailable_hint == "why"
    monkeypatch.setattr(model_assets, "_pin_source", None)
    with pytest.raises(RuntimeError, match="pin source"):
        model_assets.pinned_asset("x")


def test_delivery_keys_come_from_the_bot(monkeypatch):
    monkeypatch.setattr(delivery_mode, "_keys_source", None)
    with pytest.raises(RuntimeError, match="setting keys"):
        delivery_mode.keys.SPEECH_RTF_HIGH_KEY
    monkeypatch.setattr(delivery_mode, "_keys_source", lambda: type("K", (), {"SPEECH_RTF_HIGH_KEY": "k"}))
    assert delivery_mode.keys.SPEECH_RTF_HIGH_KEY == "k"
