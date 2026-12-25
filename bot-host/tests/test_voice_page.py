"""The shared Voice frame (settings_ui/p_voice.py): the voice list and the wake word maker both bots drew. Names no bot, parses, and every POST it makes is accepted by
the shared routes with the body the page really sends (the kit's api() adds ``lang`` to every POST; the picker adds ``unit``)."""

from __future__ import annotations

import re
import shutil
import subprocess
from types import SimpleNamespace

import pytest

from maipai_bot_host import identity, settings_ui
from maipai_bot_host.settings_backend import BackendDeps, SettingsBackendBase

MODULE = settings_ui.shared("voice")[0]


class Picker:
    def __init__(self, llm):
        self.calls = []

    def view(self):
        return {"kind": "builtin", "voices": [], "default": "amy"}

    def test(self, body):
        self.calls.append(("test", dict(body)))
        return 200, {"ok": True, "seconds": 3}

    def stop(self):
        return {"ok": True}

    def download(self, voice_id):
        self.calls.append(("download", voice_id))
        return 200, {"ok": True, "id": voice_id}


def backend(tmp_path):
    return SettingsBackendBase(BackendDeps(voice_picker_factory=Picker, health=lambda: {}), host_address="192.0.2.10:8051")


def api(path: str) -> str:
    return identity.current().api_prefix + path


def test_the_module_names_no_bot_and_has_no_hard_coded_address():
    low = MODULE.JS.lower() + MODULE.CSS.lower()
    assert "stackchan" not in low and "reachy" not in low and "/api/" not in low
    assert "__API__/voices" in MODULE.JS and "__API__/wakeword" in MODULE.JS and "UNIT" not in MODULE.JS


def test_the_script_parses():
    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    prelude = "const DEPS={},XLOAD={},DETAIL={};"
    result = subprocess.run(
        [node, "--check", "/dev/stdin"], input=prelude + MODULE.JS.replace("__API__", "/api/x"), capture_output=True, text=True
    )
    assert result.returncode == 0, result.stderr


def test_the_page_offers_the_two_calls_a_bot_uses():
    assert "async function voiceList(o)" in MODULE.JS and "function wakeMakerView(page)" in MODULE.JS
    assert "Object.assign({voice:voiceId},o.body||{})" in MODULE.JS


def test_a_list_without_a_chooser_has_no_radios_and_one_with_has_them():
    assert "o.choose?h('input',{type:'radio'" in MODULE.JS and "role:o.choose?'radiogroup':null" in MODULE.JS


def test_every_post_the_page_makes_is_taken_with_the_body_it_really_sends(bot, tmp_path):
    posts = re.findall(r"api\('__API__/([a-z/]+?)(?:'|'\+)", MODULE.JS)
    assert {"voice/test", "voices/download", "wakeword/clip"} <= set(posts) or {"voice/test", "voices/download"} <= set(posts)
    b = backend(tmp_path)
    b.wakeword = SimpleNamespace(
        store=SimpleNamespace(add_clip=lambda word, kind, wav: 1, clear=lambda word: None),
        state=lambda word: {"word": word},
        train=lambda word: {"trained": word},
        install=lambda word: True,
    )
    base = {"lang": "en"}  # the kit's api() merges this into every POST
    assert b.route_post(api("/voice/test"), {**base, "voice": "amy", "unit": "robot-1"}, True)[0] == 200
    assert b.voice_picker.calls[-1][1]["voice"] == "amy"
    assert b.route_post(api("/voices/download"), {**base, "id": "amy"}, True)[0] == 200 and b.voice_picker.calls[-1] == ("download", "amy")
    assert b.route_post(api("/wakeword/clip"), {**base, "word": "hey", "kind": "positive", "wav_b64": "AAAA"}, True)[0] == 200
    for action in ("train", "install", "clear"):
        assert b.route_post(api(f"/wakeword/{action}"), {**base, "word": "hey"}, True)[0] == 200, action
    assert b.route_post(api("/voice/test"), {**base, "voice": "amy"}, False)[0] == 403


def test_the_wake_word_maker_keeps_at_most_six_rows_and_one_fold():
    js = MODULE.JS
    block = js[js.index("function wakeMakerView(page)") :]
    assert block.count("moreFold(") == 1
    main = block[block.index("add(v,grp(null,") : block.index("moreFold(")]
    assert 1 <= len(re.findall(r"\b(?:slRow|sgRow|swRow|rowEl)\(", main)) <= 6


def test_every_word_the_frame_asks_for_exists_in_every_language():
    from maipai_bot_host import i18n

    asked = set(re.findall(r"\bT\('([a-z0-9_]+\.[a-z0-9_.]+)'\)", MODULE.JS))
    assert asked
    for code in i18n.SUPPORTED:
        for key in asked:
            assert f"settings.ui.{key}" in i18n.CATALOG[code], (code, key)
