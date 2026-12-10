# ruff: noqa: E501
# Placement: host dashboard (Personalize > Voice: the voice list, extra voice downloads and the test sentence)
"""What the Voice page needs from the host: which voices there are, a download for each one that is not installed, and a test sentence.

The list is the built-in engine's own (``speech.piper_voices`` scans the voices folder; ``tts_voices_dir`` under [llm] names it, else the folder of
``tts_model``) plus the pinned downloads of ``brain_setup.catalog.VOICES`` that are not installed yet. With a speech server the list is the server's own and
there is nothing to download. Picking a voice is a setting the page saves itself; this module never writes it.

The test sentence goes to the robot through the voice link when the host has one (``say_text``), or,
when it has none or the robot is not connected, comes back as a short WAV for the browser when the link can make one. It is rate limited, capped in length, and refused while the robot talks or is muted.
Nothing downloads unless ``download`` is called.
"""

from __future__ import annotations

import base64
import threading
import time
from collections.abc import Callable
from pathlib import Path
from typing import Any

from maipai_bot_host import reply_variants
from maipai_bot_host.brain_setup import catalog
from maipai_bot_host.brain_setup.voice_install import MESSAGES as INSTALL_MESSAGES
from maipai_bot_host.brain_setup.voice_install import VoiceInstaller
from maipai_bot_host.speech import piper_voices

TEST_GAP_S = 3.0
MAX_TEXT = 120
MAX_PREVIEW_S = 5.0
MESSAGES = {
    "rate": "Wait a few seconds before testing the voice again.",
    "long": "The test sentence is too long. Use at most 120 characters.",
    "voice_unknown": "That voice is not installed. Download it first, then test it.",
    "not_connected": "The robot is not connected. Connect it, then try again.",
    "muted": "The robot is muted or in full quiet, so it cannot play a sample. Unmute it, then try again.",
    "busy": "The robot is talking right now. Wait until it finishes, then try again.",
    "no_speech": "This computer has no built-in speech to test. Set up MaiPai Mini AI or your own speech server first.",
}
_KNOWN_LICENSES = {"en_US-ljspeech-medium": "Public domain"}


def _card_license(folder: Path, stem: str) -> str:
    """The License line of the voice's model card ("" when there is none or it is only a link)."""
    for path in (folder / f"{stem}.MODEL_CARD", folder / "MODEL_CARD"):
        try:
            for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
                if line.lstrip("* ").lower().startswith("license:"):
                    text = line.split(":", 1)[1].strip()
                    return "" if text.startswith("http") else text[:80]
        except OSError:
            continue
    return ""


class VoicePicker:
    def __init__(
        self,
        *,
        llm: Callable[[], Any | None],
        voice_link: Callable[[], Any],
        installer: VoiceInstaller | None = None,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self._llm, self._link, self._clock = llm, voice_link, clock
        self.installer = installer or VoiceInstaller(self.voices_folder)
        self._lock = threading.Lock()
        self._last_test = float("-inf")

    # -- what is installed --------------------------------------------------------------------------------------------------
    def voices_folder(self) -> Path | None:
        llm = self._llm()
        if (
            llm is None
            or getattr(llm, "tts_url", None)
            or getattr(llm, "tts_engine", "piper") != "piper"
            or not getattr(llm, "tts_model", None)
        ):
            return None
        return piper_voices.voices_dir_for(llm)

    def view(self) -> dict[str, Any]:
        """The Voice page's list: ``kind`` is "built_in" (installed voices plus the downloads), "server" (the speech server's own list, or the fixed list of the Kokoro or Kitten engine, with nothing to download here) or "none"."""
        llm = self._llm()
        if llm is None:
            return {"kind": "none", "voices": [], "default": "", "download": self.installer.state()}
        if getattr(llm, "tts_url", None) or getattr(llm, "tts_engine", "piper") in ("kokoro", "kitten"):
            from maipai_bot_host.speech.voice_list import (
                voices_for,  # a speech server's own list, or the fixed list of the Kokoro or Kitten engine
            )

            rows = [{"id": v["id"], "name": v["name"], "description": v["description"], "installed": True} for v in voices_for(llm)]
            return {"kind": "server", "voices": rows, "default": "", "download": self.installer.state()}
        folder = self.voices_folder()
        if folder is None:
            return {"kind": "none", "voices": [], "default": "", "download": self.installer.state()}
        default = Path(llm.tts_model).stem
        rows: list[dict[str, Any]] = []
        have: set[str] = set()
        for v in piper_voices.scan(folder):
            language, quality = piper_voices.language_and_quality(v.id)
            item = catalog.VOICES.get(v.id)
            license_ = (item.license if item else "") or _card_license(folder, v.id) or _KNOWN_LICENSES.get(v.id, "")
            try:
                size = v.model.stat().st_size
            except OSError:
                size = 0
            rows.append(
                {
                    "id": v.id,
                    "name": v.name,
                    "description": v.description,
                    "language": language,
                    "quality": quality,
                    "size_bytes": size,
                    "license": license_,
                    "installed": True,
                }
            )
            have.add(v.id)
        if default not in have:  # the default voice is always listed, even when its package cannot be scanned (no tokens beside it)
            name, desc = piper_voices.describe(default)
            language, quality = piper_voices.language_and_quality(default)
            rows.append(
                {
                    "id": default,
                    "name": name,
                    "description": desc,
                    "language": language,
                    "quality": quality,
                    "size_bytes": 0,
                    "license": _KNOWN_LICENSES.get(default, ""),
                    "installed": True,
                }
            )
            have.add(default)
        for voice_id, item in catalog.VOICES.items():
            if voice_id in have:
                continue
            name, desc = piper_voices.describe(voice_id)
            language, quality = piper_voices.language_and_quality(voice_id)
            rows.append(
                {
                    "id": voice_id,
                    "name": name,
                    "description": desc,
                    "language": language,
                    "quality": quality,
                    "size_bytes": item.size,
                    "license": item.license,
                    "installed": False,
                }
            )
        rows.sort(key=lambda r: (not r["installed"], r["name"].lower(), r["id"]))
        return {"kind": "built_in", "voices": rows, "default": default, "download": self.installer.state()}

    # -- downloads -----------------------------------------------------------------------------------------------------------
    def download(self, voice_id: Any) -> tuple[int, dict[str, Any]]:
        result = self.installer.start(voice_id if isinstance(voice_id, str) else "")
        return (200 if result.get("ok") else 400), result

    def stop(self) -> dict[str, Any]:
        self.installer.stop()
        return {"ok": True}

    # -- the test sentence ---------------------------------------------------------------------------------------------------
    def test(self, body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        """POST <api prefix>/voice/test ``{voice?, text?, unit?}``: say a short sentence with this voice on the robot, or return a WAV for the browser."""
        with self._lock:
            now = self._clock()
            if now - self._last_test < TEST_GAP_S:
                return 429, self._refuse("rate", retry_after=round(TEST_GAP_S - (now - self._last_test), 1))
            self._last_test = now
        text = body.get("text")
        if text is None or (isinstance(text, str) and not text.strip()):
            text = reply_variants.pick("voice_test")
        if not isinstance(text, str) or len(text.strip()) > MAX_TEXT:
            return 400, self._refuse("long")
        text = text.strip()
        voice = body.get("voice")
        if voice is not None and not isinstance(voice, str):
            return 400, self._refuse("voice_unknown")
        view = self.view()
        if view["kind"] == "none":
            return 400, self._refuse("no_speech")
        if voice and view["kind"] == "built_in" and not any(r["id"] == voice and r["installed"] for r in view["voices"]):
            return 400, self._refuse("voice_unknown")
        link = self._link()
        state = getattr(link, "reaction_state", None)
        unit = body.get("unit") if isinstance(body.get("unit"), str) and body.get("unit") else None
        device, why = state(unit) if state is not None else (unit, "not_connected")
        if why == "not_connected":
            out = self._refuse("not_connected")
            wav = self._preview(link, text, voice, device or unit)
            if wav is not None:
                out["preview"] = {"wav_b64": base64.b64encode(wav).decode("ascii"), "text": text}
            return 409, out
        if why:
            return 409, self._refuse(why)
        say = getattr(link, "say_text", None)
        if say is None or not say(text, device, voice):
            return 409, self._refuse("busy")
        return 200, {"ok": True, "playing": True, "text": text, "seconds": round(max(2.0, min(8.0, len(text) / 12.0)), 1)}

    def _preview(self, link: Any, text: str, voice: str | None, unit: str | None) -> bytes | None:
        make = getattr(link, "voice_sample_wav", None)
        if make is None:
            return None
        try:
            return make(text, voice or "", unit, MAX_PREVIEW_S)
        except Exception:
            return None

    @staticmethod
    def _refuse(code: str, **extra: Any) -> dict[str, Any]:
        return {"ok": False, "code": code, "error": MESSAGES[code], **extra}


__all__ = ["INSTALL_MESSAGES", "MESSAGES", "VoicePicker"]
