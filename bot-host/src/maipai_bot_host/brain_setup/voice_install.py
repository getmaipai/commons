# ruff: noqa: E501
# Placement: host dashboard (brain_setup: extra built-in voices, downloaded on demand)
"""Download one extra built-in voice into the voices folder, only when a person presses Download.

The voices are the pinned packages of ``catalog.VOICES``. The download uses the installer's own downloader (so it shows the same progress and obeys the same
Stop), the file is checked for size and SHA-256 before anything is unpacked, and only the voice's own files are kept: ``<stem>.onnx``,
``<stem>.onnx.json``, ``<stem>.tokens.txt`` and ``<stem>.MODEL_CARD`` (the eSpeak data is shared with the voices already there). The downloader is injected, so
tests never touch the network.
"""

from __future__ import annotations

import os
import shutil
import tarfile
import threading
from collections.abc import Callable
from pathlib import Path
from typing import Any

from maipai_bot_host.brain_setup import catalog
from maipai_bot_host.brain_setup.installer import (
    Downloader,
    Stopped,
    _sha256_file,
    free_disk_bytes,
    http_download,
)

PARTIAL = ".voice-partial"
EXTRACTED_MB = 25  # room for the unpacked voice on top of the download


# Every message is one fixed sentence, so the page can translate it by its English text.
MESSAGES = {
    "unknown": "That voice is not on the list. Pick one from the list, then press Download.",
    "busy": "A voice is already downloading. Wait for it, or press Stop.",
    "no_speech": "This computer has no speech set up to add voices to. Install MaiPai Mini AI first, then add a voice.",
    "no_folder": "The voices folder is missing. Install MaiPai Mini AI again, then add a voice.",
    "installed": "That voice is already installed. Nothing was downloaded.",
    "disk": "There is not enough free disk space for this voice. Free some space, then try again.",
    "downloading": "Downloading the voice.",
    "unpacking": "Unpacking the voice.",
    "ready": "The voice is installed. Select it to use it.",
    "stopped": "Download stopped. The partly downloaded file was removed.",
    "checksum": "The voice did not match its pinned checksum, so it was thrown away and nothing was installed. Press Download to try again.",
    "network": "The download stopped. Check your connection, then press Download to try again.",
    "package": "The voice package is incomplete, so nothing was installed. Press Download to try again.",
    "unsafe": "The download holds a file outside its folder, so it was not unpacked.",
}


class VoiceError(Exception):
    """A voice download that failed; ``code`` is a key of ``MESSAGES``."""

    def __init__(self, code: str) -> None:
        super().__init__(MESSAGES[code])
        self.code = code


class VoiceInstaller:
    def __init__(
        self,
        folder: Callable[[], Path | None],
        *,
        downloader: Downloader = http_download,
        free_disk: Callable[[Path], int] = free_disk_bytes,
        voices: dict[str, catalog.Item] | None = None,
    ) -> None:
        self._folder, self._download, self._free_disk = folder, downloader, free_disk
        self._voices = catalog.VOICES if voices is None else voices
        self._stop = threading.Event()
        self._thread: threading.Thread | None = None
        self._state: dict[str, Any] = {"state": "idle", "voice": "", "percent": 0, "message": ""}

    @staticmethod
    def _refuse(code: str) -> dict[str, Any]:
        return {"ok": False, "code": code, "error": MESSAGES[code]}

    def state(self) -> dict[str, Any]:
        return dict(self._state)

    def running(self) -> bool:
        return self._thread is not None and self._thread.is_alive()

    def stop(self) -> None:
        self._stop.set()

    def installed(self, voice_id: str) -> bool:
        folder = self._folder()
        return bool(folder) and (Path(folder) / f"{voice_id}.onnx").is_file() and (Path(folder) / f"{voice_id}.tokens.txt").is_file()

    def start(self, voice_id: str, *, wait: bool = False) -> dict[str, Any]:
        """Begin one download. Never starts by itself; answers {"ok": False, "error": plain words} when it cannot."""
        item = self._voices.get(voice_id)
        if item is None:
            return self._refuse("unknown")
        if self.running():
            return self._refuse("busy")
        folder = self._folder()
        if not folder:
            return self._refuse("no_speech")
        folder = Path(folder)
        if not folder.is_dir():
            return self._refuse("no_folder")
        if self.installed(voice_id):
            return self._refuse("installed")
        if self._free_disk(folder) < int(item.size * catalog.DISK_MARGIN) + EXTRACTED_MB * 1_000_000:
            return self._refuse("disk")
        self._stop.clear()
        self._set(item, "downloading", 0, "downloading")
        self._thread = threading.Thread(target=self._run, args=(item, folder), name="voice-download", daemon=True)
        self._thread.start()
        if wait:
            self._thread.join()
        return {"ok": True}

    def _set(self, item: catalog.Item, state: str, percent: int, code: str) -> None:
        self._state = {"state": state, "voice": item.id, "percent": percent, "code": code, "message": MESSAGES[code]}

    def _run(self, item: catalog.Item, folder: Path) -> None:
        work = folder / PARTIAL
        try:
            shutil.rmtree(work, ignore_errors=True)
            work.mkdir(parents=True)
            part = work / "voice.part"

            def progress(done: int) -> None:
                self._set(item, "downloading", min(99, int(100 * done / item.size)), "downloading")

            self._download(item.url, part, progress, self._stop)
            if self._stop.is_set():
                raise Stopped()
            size = part.stat().st_size if part.exists() else -1
            if size != item.size or _sha256_file(part) != item.sha256:
                raise VoiceError("checksum")
            self._set(item, "unpacking", 100, "unpacking")
            self._unpack(part, item, folder, work)
            self._set(item, "ready", 100, "ready")
        except Stopped:
            self._set(item, "stopped", 0, "stopped")
        except Exception as error:
            self._set(item, "failed", 0, error.code if isinstance(error, VoiceError) else "network")
        finally:
            shutil.rmtree(work, ignore_errors=True)

    def _unpack(self, archive: Path, item: catalog.Item, folder: Path, work: Path) -> None:
        stem, top = item.id, f"vits-piper-{item.id}-int8/"
        wanted = {top + name.format(stem=stem): name.format(stem=stem) for name in catalog.VOICE_FILE_MEMBERS}
        need_espeak = not (folder / "espeak-ng-data").is_dir()
        out = work / "out"
        out.mkdir()
        found: set[str] = set()
        with tarfile.open(archive) as tar:
            for member in tar.getmembers():
                if member.name in wanted and member.isfile():
                    source = tar.extractfile(member)
                    if source is None:
                        continue
                    with source, (out / wanted[member.name]).open("wb") as handle:
                        shutil.copyfileobj(source, handle)
                    found.add(wanted[member.name])
                elif need_espeak and member.name.startswith(top + "espeak-ng-data") and (member.isfile() or member.isdir()):
                    if not (out / member.name).resolve().is_relative_to(out.resolve()):
                        raise VoiceError("unsafe")
                    tar.extract(member, out, filter="data")
        if {name.format(stem=stem) for name in catalog.VOICE_FILE_MEMBERS} - found:
            raise VoiceError("package")
        if need_espeak and (out / top / "espeak-ng-data").is_dir():
            os.replace(out / top / "espeak-ng-data", folder / "espeak-ng-data")
        os.replace(out / "tokens.txt", folder / f"{stem}.tokens.txt")
        os.replace(out / f"{stem}.onnx.json", folder / f"{stem}.onnx.json")
        os.replace(out / "MODEL_CARD", folder / f"{stem}.MODEL_CARD")
        os.replace(out / f"{stem}.onnx", folder / f"{stem}.onnx")  # last: a voice is offered only when its model is in place
