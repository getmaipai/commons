# ruff: noqa: E501
"""The Voice page's list rows and test sentence (a fake synthesizer, a fake robot link and a fake downloader, no network)."""

from __future__ import annotations

import base64
import hashlib
import io
import tarfile
import threading
from pathlib import Path
from types import SimpleNamespace

import pytest

from maipai_bot_host import reply_variants
from maipai_bot_host.brain_setup import catalog
from maipai_bot_host.brain_setup.voice_install import VoiceInstaller
from maipai_bot_host.voice_picker import MAX_TEXT, TEST_GAP_S, VoicePicker

DEFAULT = "en_US-ljspeech-medium"


def _archive(stem: str, *, with_espeak: bool = True, skip: str = "") -> bytes:
    top = f"vits-piper-{stem}-int8/"
    files = {
        top + f"{stem}.onnx": b"model",
        top + f"{stem}.onnx.json": b"{}",
        top + "tokens.txt": b"_ 0\n",
        top + "MODEL_CARD": b"* License: CC0\n",
    }
    if with_espeak:
        files[top + "espeak-ng-data/voices"] = b"v"
    out = io.BytesIO()
    with tarfile.open(fileobj=out, mode="w:bz2") as tar:
        for name, data in files.items():
            if skip and name.endswith(skip):
                continue
            info = tarfile.TarInfo(name)
            info.size = len(data)
            tar.addfile(info, io.BytesIO(data))
    return out.getvalue()


def _item(stem: str, data: bytes, license: str = "CC0") -> catalog.Item:
    return catalog.Item(
        stem,
        "Piper voice " + stem,
        "https://example.invalid/" + stem,
        hashlib.sha256(data).hexdigest(),
        len(data),
        "archive",
        "tts-voices",
        license,
        "example.invalid",
    )


class _Net:
    """A downloader that serves the given bytes and counts its calls."""

    def __init__(self, data: bytes) -> None:
        self.data, self.calls = data, 0
        self.gate: threading.Event | None = None

    def __call__(self, url, dest, progress, stop):
        self.calls += 1
        if self.gate is not None:
            self.gate.wait(5)
            if stop.is_set():
                from maipai_bot_host.brain_setup.installer import Stopped

                raise Stopped()
        dest.write_bytes(self.data)
        progress(len(self.data))


def _folder(tmp_path: Path) -> Path:
    folder = tmp_path / "tts"
    (folder / "espeak-ng-data").mkdir(parents=True)
    (folder / f"{DEFAULT}.onnx").write_bytes(b"x")
    (folder / "tokens.txt").write_text("_ 0\n")
    return folder


def _installer(folder: Path, data: bytes, stem="en_US-joe-medium", disk=10**12):
    net = _Net(data)
    item = _item(stem, data)
    return VoiceInstaller(lambda: folder, downloader=net, free_disk=lambda _f: disk, voices={stem: item}), net


# ---- the list rows -------------------------------------------------------------------------------------------------------
def _picker(folder, *, link=None, clock=None, data=None, tts_url=None):
    installer, net = _installer(folder, data or _archive("en_US-joe-medium"))
    llm = SimpleNamespace(tts_url=tts_url, tts_model=str(folder / f"{DEFAULT}.onnx"), tts_voices_dir=None, tts_voices=[])
    return VoicePicker(llm=lambda: llm, voice_link=lambda: link, installer=installer, clock=clock or (lambda: 100.0)), net


def test_nothing_downloads_until_a_click(tmp_path) -> None:
    folder = _folder(tmp_path)
    installer, net = _installer(folder, _archive("en_US-joe-medium"))
    picker = VoicePicker(
        llm=lambda: SimpleNamespace(tts_url=None, tts_model=str(folder / f"{DEFAULT}.onnx"), tts_voices_dir=None),
        voice_link=lambda: None,
        installer=installer,
    )
    for _ in range(3):
        picker.view()
    assert net.calls == 0 and installer.state()["state"] == "idle"


def test_the_list_has_installed_in_use_and_downloadable_rows(tmp_path) -> None:
    folder = _folder(tmp_path)
    picker, _ = _picker(folder)
    view = picker.view()
    assert view["kind"] == "built_in" and view["default"] == DEFAULT
    by_id = {r["id"]: r for r in view["voices"]}
    assert by_id[DEFAULT]["installed"] is True and by_id[DEFAULT]["name"] == "LJ Speech" and by_id[DEFAULT]["license"] == "Public domain"
    assert by_id[DEFAULT]["language"] == "English (US)" and by_id[DEFAULT]["quality"] == "medium"
    assert set(catalog.VOICES) <= set(by_id) and all(
        not by_id[s]["installed"] and by_id[s]["size_bytes"] > 0 and by_id[s]["license"] for s in catalog.VOICES
    )
    assert [r["installed"] for r in view["voices"]] == sorted(
        (r["installed"] for r in view["voices"]), reverse=True
    )  # installed rows first
    picker.installer.start("en_US-joe-medium", wait=True)
    joe = {r["id"]: r for r in picker.view()["voices"]}["en_US-joe-medium"]
    assert joe["installed"] is True and joe["license"].startswith("CC0")


def test_a_speech_server_lists_its_own_voices_and_offers_no_download(tmp_path) -> None:
    folder = _folder(tmp_path)
    picker, _ = _picker(folder, tts_url="http://127.0.0.1:9")
    import maipai_bot_host.speech.voice_list as vl

    vl._cache["http://127.0.0.1:9"] = (10**12, ({"id": "nova", "name": "Nova", "description": "American English, female"},))
    view = picker.view()
    vl._cache.clear()
    assert view["kind"] == "server" and [r["id"] for r in view["voices"]] == ["nova"] and view["voices"][0]["installed"] is True


# ---- the test sentence ---------------------------------------------------------------------------------------------------
class _Link:
    def __init__(self, why="", device="aa:01"):
        self.why, self.device, self.said, self.wavs = why, device, [], []

    def reaction_state(self, unit=None):
        return (None if self.why == "not_connected" else (unit or self.device)), self.why

    def say_text(self, text, device=None, voice=None):
        self.said.append((text, device, voice))
        return True

    def voice_sample_wav(self, text, voice, unit, seconds):
        self.wavs.append((text, voice, unit, seconds))
        return b"RIFFfake"


def test_the_test_says_a_pooled_sentence_with_the_chosen_voice_on_the_robot(tmp_path) -> None:
    folder = _folder(tmp_path)
    link = _Link()
    picker, net = _picker(folder, link=link)
    status, out = picker.test({"voice": DEFAULT})
    assert status == 200 and out["ok"] and out["playing"] and out["text"] in reply_variants.variants("voice_test")
    assert link.said == [(out["text"], "aa:01", DEFAULT)] and net.calls == 0


def test_the_sample_sentence_has_four_or_five_variants() -> None:
    assert 4 <= len(reply_variants.variants("voice_test")) <= 8


def test_the_test_is_limited_to_one_every_three_seconds(tmp_path) -> None:
    folder = _folder(tmp_path)
    now = [100.0]
    picker, _ = _picker(folder, link=_Link(), clock=lambda: now[0])
    assert picker.test({})[0] == 200
    now[0] += TEST_GAP_S - 1
    status, out = picker.test({})
    assert status == 429 and out["code"] == "rate" and 0 < out["retry_after"] <= TEST_GAP_S
    now[0] += 1.5
    assert picker.test({})[0] == 200


def test_text_is_capped_and_an_unknown_voice_refused(tmp_path) -> None:
    folder = _folder(tmp_path)
    link = _Link()
    now = [0.0]
    picker, _ = _picker(folder, link=link, clock=lambda: now[0])
    assert picker.test({"text": "x" * (MAX_TEXT + 1)})[1]["code"] == "long"
    now[0] += 10
    assert picker.test({"text": "x" * MAX_TEXT})[0] == 200
    now[0] += 10
    status, out = picker.test({"voice": "en_US-joe-medium"})  # not installed yet
    assert status == 400 and out["code"] == "voice_unknown" and link.said[-1][0] == "x" * MAX_TEXT


@pytest.mark.parametrize("why", ["muted", "busy"])
def test_the_test_is_refused_while_muted_or_speaking(tmp_path, why) -> None:
    link = _Link(why)
    picker, _ = _picker(_folder(tmp_path), link=link)
    status, out = picker.test({"voice": DEFAULT})
    assert status == 409 and out["code"] == why and out["error"].endswith(".") and not link.said and "preview" not in out


def test_an_offline_robot_gets_a_wav_for_the_browser(tmp_path) -> None:
    link = _Link("not_connected")
    picker, _ = _picker(_folder(tmp_path), link=link)
    status, out = picker.test({"voice": DEFAULT, "text": "Hello."})
    assert status == 409 and out["error"] == "The robot is not connected. Connect it, then try again."
    assert base64.b64decode(out["preview"]["wav_b64"]) == b"RIFFfake" and link.wavs == [("Hello.", DEFAULT, None, 5.0)] and not link.said


def test_no_link_at_all_is_not_connected_with_no_preview(tmp_path) -> None:
    picker, _ = _picker(_folder(tmp_path), link=None)
    status, out = picker.test({})
    assert status == 409 and out["code"] == "not_connected" and "preview" not in out


def test_every_picker_sentence_is_translated_in_all_thirteen_languages() -> None:
    from maipai_bot_host import i18n, i18n_tier1
    from maipai_bot_host.brain_setup.voice_install import MESSAGES as install_messages
    from maipai_bot_host.voice_picker import MESSAGES as picker_messages

    sentences = set(install_messages.values()) | set(picker_messages.values())
    assert len(sentences) > 10
    for code in i18n.SUPPORTED:
        for text in sentences:
            assert text in i18n.CATALOG[code], (code, text)
    for code in i18n_tier1.CODES:
        drafted = i18n_tier1.load(code)
        for text in sentences:
            assert drafted.get(text), (code, text)
            assert "\u2014" not in drafted[text]
    for text in sentences:
        assert "\u2014" not in text


def test_a_kokoro_or_kitten_engine_lists_its_own_voices_and_offers_no_piper_download(tmp_path) -> None:
    folder = _folder(tmp_path)
    installer, net = _installer(folder, _archive("en_US-joe-medium"))
    llm = SimpleNamespace(tts_url=None, tts_engine="kokoro", tts_model=str(folder / f"{DEFAULT}.onnx"), tts_voices_dir=None, tts_voices=[])
    picker = VoicePicker(llm=lambda: llm, voice_link=lambda: None, installer=installer)
    view = picker.view()
    assert view["kind"] == "server" and any(r["id"] == "af_heart" for r in view["voices"]) and all(r["installed"] for r in view["voices"])
    assert picker.voices_folder() is None and net.calls == 0
