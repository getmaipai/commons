"""The hooks a bot fills in for the shared speech package."""

from __future__ import annotations

import pytest

from maipai_bot_host import model_assets, seams, spec_pin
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
    monkeypatch.setattr(seams, "pin_source", lambda i, h: model_assets.PinnedAsset(i, "f", "0" * 64, h))
    assert model_assets.pinned_asset("x", unavailable_hint="why").unavailable_hint == "why"
    monkeypatch.setattr(seams, "pin_source", None)
    with pytest.raises(RuntimeError, match="pin source"):
        model_assets.pinned_asset("x")


def test_delivery_keys_come_from_the_bot(monkeypatch):
    monkeypatch.setattr(seams, "setting_keys_source", None)
    with pytest.raises(RuntimeError, match="setting keys"):
        delivery_mode.keys.SPEECH_RTF_HIGH_KEY
    monkeypatch.setattr(seams, "setting_keys_source", lambda: type("K", (), {"SPEECH_RTF_HIGH_KEY": "k"}))
    assert delivery_mode.keys.SPEECH_RTF_HIGH_KEY == "k"


def test_filling_the_seams_loads_no_heavy_module():
    import subprocess
    import sys

    code = (
        "import sys, maipai_bot_host.seams as s; s.set_repo_root(None); assert 'numpy' not in sys.modules and 'requests' not in sys.modules"
    )
    assert subprocess.run([sys.executable, "-c", code], check=False).returncode == 0


def test_turn_client_reexports_the_shared_turn_event():
    from maipai_bot_host.brain.events import TurnEvent
    from maipai_bot_host.speech import turn_client

    assert turn_client.TurnEvent is TurnEvent


def test_stt_stream_calls_optional_hold_callback(monkeypatch):
    import json

    from maipai_bot_host.speech.stt_stream import SttStreamClient

    class Socket:
        def __init__(self):
            self.messages = iter([json.dumps({"t": "hold"}), json.dumps({"t": "final", "v": "done"})])

        def recv(self, timeout=None):
            return next(self.messages)

    socket = Socket()
    seen = []
    client = SttStreamClient("http://example", "cookie")
    monkeypatch.setattr(client, "_await_ready", lambda _ws: None)
    monkeypatch.setattr(client, "_recv_nonblocking", lambda _ws: json.loads(next(socket.messages)))
    result = client._run_over(socket, type("Capture", (), {"poll_blocks": lambda self: []})(), on_hold=lambda: seen.append("hold"))
    assert result.text == "done"
    assert seen == ["hold"]
