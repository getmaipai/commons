"""Install, stop and remove the minimal local stack. The downloader is injected, so tests never touch the network.

State is one small dict the settings page polls: ``{"state": "idle|downloading|unpacking|testing|ready|failed|stopped", ...}`` with
plain words in ``message``. Every file is checked for size and SHA-256 before it is used; a file that does not match is deleted.
"""

from __future__ import annotations

import hashlib
import json
import logging
import os
import shutil
import subprocess
import sys
import tarfile
import threading
import time
from collections import deque
from collections.abc import Callable
from pathlib import Path
from typing import Any, Protocol

from maipai_bot_host.brain_setup import catalog, updates

logger = logging.getLogger(__name__)


class Stopped(Exception):
    """The person pressed Stop."""


class ChecksumFailed(RuntimeError):
    """A downloaded file did not match its pinned size or SHA-256 and was thrown away."""


class UpdateFailed(Exception):
    """An update that stopped before anything was switched, or that was put back. ``code`` lets the page say it in the person's language."""

    def __init__(self, message: str, code: str, percent: int = 0) -> None:
        super().__init__(message)
        self.code, self.percent = code, percent


class Downloader(Protocol):
    def __call__(self, url: str, dest: Path, progress: Callable[[int], None], stop: threading.Event) -> None: ...


def http_download(url: str, dest: Path, progress: Callable[[int], None], stop: threading.Event) -> None:
    """Stream one address into ``dest`` (the real downloader). A part left by a stopped run is continued with a Range request; ``progress`` gets the bytes the file holds."""
    import requests

    have = dest.stat().st_size if dest.is_file() else 0
    for attempt in (0, 1):
        headers = {"Range": f"bytes={have}-"} if have else {}
        with requests.get(url, stream=True, timeout=30, allow_redirects=True, headers=headers) as response:
            if have and response.status_code == 416 and attempt == 0:  # the part is not a prefix of this file: start over
                dest.unlink(missing_ok=True)
                have = 0
                continue
            response.raise_for_status()
            resumed = bool(have) and response.status_code == 206
            done = have if resumed else 0
            with dest.open("ab" if resumed else "wb") as handle:
                progress(done)
                for chunk in response.iter_content(1 << 20):
                    if stop.is_set():
                        raise Stopped()
                    handle.write(chunk)
                    done += len(chunk)
                    progress(done)
            return


class _Meter:
    """Download speed over the last few seconds, and the seconds left at that speed. Both are None until there is a second of data to measure."""

    WINDOW_S, MIN_SPAN_S = 10.0, 1.0

    def __init__(self, clock: Callable[[], float]) -> None:
        self._clock = clock
        self._samples: deque[tuple[float, int]] = deque()

    def sample(self, done: int, total: int) -> tuple[int | None, int | None]:
        now = self._clock()
        self._samples.append((now, done))
        while len(self._samples) > 2 and now - self._samples[0][0] > self.WINDOW_S:
            self._samples.popleft()
        then, before = self._samples[0]
        if now - then < self.MIN_SPAN_S or done <= before:
            return None, None
        speed = int((done - before) / (now - then))
        return speed, int(max(0, total - done) / speed) if speed > 0 else None


PHASE_STATE = {
    "starting": "downloading",
    "downloading": "downloading",
    "checking": "downloading",
    "unpacking": "unpacking",
    "switching": "unpacking",
    "speech": "downloading",
    "testing": "testing",
}


def free_disk_bytes(folder: Path) -> int:
    probe = folder
    while not probe.exists() and probe != probe.parent:
        probe = probe.parent
    return shutil.disk_usage(probe).free


def memory_mb() -> int | None:
    """Installed memory in megabytes, or None when it cannot be read."""
    try:
        if hasattr(os, "sysconf") and "SC_PHYS_PAGES" in os.sysconf_names:
            return int(os.sysconf("SC_PHYS_PAGES") * os.sysconf("SC_PAGE_SIZE") / 1e6)
    except (ValueError, OSError):
        pass
    return None


def sherpa_importable() -> bool:
    try:
        import sherpa_onnx  # noqa: F401
    except Exception:
        return False
    return True


def install_sherpa(run: Callable[..., Any] = subprocess.run) -> None:
    """Install the pinned speech runtime into the host's own Python (uv when it is there, else pip). Raises RuntimeError in plain words."""
    commands = [
        ["uv", "pip", "install", "--python", sys.executable, catalog.SHERPA_PACKAGE],
        [sys.executable, "-m", "pip", "install", catalog.SHERPA_PACKAGE],
    ]
    for command in commands:
        try:
            result = run(command, capture_output=True, text=True, timeout=600)
        except (OSError, subprocess.SubprocessError):
            continue
        if result.returncode == 0:
            return
    raise RuntimeError(
        f"The speech runtime ({catalog.SHERPA_PACKAGE}) could not be installed from {catalog.SHERPA_SOURCE}. Check your connection, then press Install again."
    )


def _safe_extract(archive: Path, target: Path) -> None:
    root = target.resolve()
    with tarfile.open(archive) as tar:
        for member in tar.getmembers():
            if not (target / member.name).resolve().is_relative_to(root) or member.issym() and Path(member.linkname).is_absolute():
                raise ValueError("The download holds a file outside its folder, so it was not unpacked.")
        tar.extractall(target, filter="data")


class Installer:
    def __init__(
        self,
        folder: Path,
        *,
        platform_id: str | None = None,
        downloader: Downloader = http_download,
        free_disk: Callable[[Path], int] = free_disk_bytes,
        memory: Callable[[], int | None] = memory_mb,
        test_turn: Callable[[Path, str], dict[str, Any]] | None = None,
        speech_runtime: Callable[[], bool] = sherpa_importable,
        install_speech_runtime: Callable[[], None] = install_sherpa,
        on_ready: Callable[[str], None] | None = None,
        on_updated: Callable[[list[str]], bool] | None = None,
        kws_cache_dir: Path | None = None,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self.folder = Path(folder)
        self._clock = clock
        # The stop-word model lives in the host's models cache (app._default_models_cache_dir), the sibling of the stack folder.
        self.kws_cache_dir = Path(kws_cache_dir) if kws_cache_dir is not None else self.folder.parent / "models"
        self.platform_id = catalog.detect_platform() if platform_id is None else platform_id
        self._download, self._free_disk, self._memory = downloader, free_disk, memory
        self._test_turn, self._on_ready, self._on_updated = test_turn, on_ready, on_updated
        self._speech_runtime, self._install_speech_runtime = speech_runtime, install_speech_runtime
        self._lock = threading.Lock()
        self._stop = threading.Event()
        self._thread: threading.Thread | None = None
        self._state: dict[str, Any] = {"state": "ready" if self.installed() else "idle", "message": ""}
        self._embed_state: dict[str, Any] = {"state": "idle", "percent": 0, "message": ""}
        self._voice_state: dict[str, Any] = {"state": "idle", "percent": 0, "message": "", "engine": ""}

    # -- what the page shows before anything starts ------------------------------------------------------------------
    def installed(self) -> bool:
        return (self.folder / "installed.json").is_file()

    def installed_choice(self) -> str:
        """The installed tier; translate pre-tier metadata without moving or downloading its files."""
        try:
            if not self.installed():
                return ""
            record = json.loads((self.folder / "installed.json").read_text(encoding="utf-8"))
            choice = str(record.get("choice", ""))
            if not record.get("catalog_version"):
                return {"small": "tiny", "better": "legacy_better"}.get(choice, choice)
            return choice
        except (OSError, ValueError):
            return ""

    def overview(self) -> dict[str, Any]:
        """Sizes, the addresses that will be contacted and whether this computer can do it."""
        memory = self._memory()
        server = next(iter(sorted((self.folder / "runtime").rglob("llama-server"))), None)
        gpu_backend = catalog.gpu_backend_available(str(server) if server else None, self.platform_id)
        choice = catalog.recommended_choice(memory, gpu_backend)
        if self.platform_id is None or self.platform_id not in catalog.RUNTIMES:
            return {
                "supported": False,
                "message": "This computer type is not supported by the local stack yet. Use your own stack or MaiPai Home.",
            }
        options = {}
        for name in catalog.MODELS:
            need = catalog.needs(self.platform_id, name)
            items = catalog.plan(self.platform_id, name)
            options[name] = {
                **need,
                "label": catalog.MODELS[name].label,
                "addresses": sorted(
                    {i.source for i in items}
                    | {catalog.SHERPA_SOURCE, catalog.kws_item().source}
                    | {i.source for i in catalog.vision_items()}
                ),
                "files": [i.label for i in items] + [catalog.kws_item().label] + [i.label for i in catalog.vision_items()],
            }
        return {
            "supported": True,
            "platform": self.platform_id,
            "recommended": choice,
            "gpu_backend": gpu_backend,
            "memory_mb": memory,
            "free_disk_bytes": self._free_disk(self.folder),
            "folder": str(self.folder),
            "options": options,
            "installed": self.installed(),
            "hearing_upgrade": self.hearing_upgrade_available(),
            "smarter": self.smarter_overview(),
        }

    def hearing_upgrade_available(self) -> bool:
        stt = self.folder / catalog.SPEECH_TO_TEXT.dest
        has_tiny = (stt / catalog.STT_TINY_FOLDER / "preprocess.onnx").is_file()
        has_base = (stt / catalog.STT_BASE_FOLDER / "preprocess.onnx").is_file()
        return has_tiny and not has_base

    def state(self) -> dict[str, Any]:
        with self._lock:
            return dict(self._state)

    def _set(self, **fields: Any) -> None:
        with self._lock:
            self._state = fields

    # -- the one state every phase writes: what the page shows while an install or update runs ------------------------------
    def _status(
        self,
        phase: str,
        message: str,
        *,
        part: str = "",
        item: catalog.Item | None = None,
        number: int = 0,
        of: int = 0,
        done: int = 0,
        total: int = 0,
        speed: int | None = None,
        eta: int | None = None,
        tier: str = "",
        updating: list[str] | None = None,
        **extra: Any,
    ) -> None:
        """``state`` keeps the old words (downloading, unpacking, testing); ``phase`` says what is happening now; the byte counts, speed and seconds left
        are there when the installer knows them."""
        fields: dict[str, Any] = {
            "state": PHASE_STATE[phase],
            "phase": phase,
            "part": part,
            "file": item.label if item else extra.pop("file", ""),
            "number": number,
            "of": of,
            "percent": min(100, int(100 * done / total)) if total else 0,
            "bytes_done": done,
            "bytes_total": total,
            "speed_bps": speed,
            "eta_s": eta,
            "source": item.source if item else "",
            "tier": tier,
            "message": message,
        }
        if updating:
            fields["updating"] = updating
        fields.update(extra)
        self._set(**fields)

    @staticmethod
    def _part_name(cid: str, item: catalog.Item) -> str:
        """Named by the pinned file, so a part left by another tier or an older pin is never taken for this one."""
        return f"{cid}-{item.sha256[:12]}.part"

    def _fetch(
        self,
        jobs: list[tuple[str, catalog.Item, Path]],
        *,
        tier: str,
        updating: list[str] | None,
        note: str,
        fail_download: Callable[[catalog.Item, Exception, int], Exception],
        fail_verify: Callable[[catalog.Item, ChecksumFailed, int], Exception],
    ) -> None:
        """Download every job into partial/ and check its size and SHA-256. A part already there (a stopped run) is continued, a whole one is only checked.
        Raises Stopped when the person pressed Stop; the parts stay."""
        part_dir = jobs[0][2].parent
        wanted = {part.name for _, _, part in jobs}
        for old in part_dir.glob("*.part"):
            if old.name not in wanted:
                old.unlink(missing_ok=True)
        total, count, meter, before, shown = sum(item.size for _, item, _ in jobs), len(jobs), _Meter(self._clock), 0, [0]
        for number, (cid, item, part) in enumerate(jobs, 1):
            have = part.stat().st_size if part.is_file() else 0
            if have > item.size:
                part.unlink()
                have = 0

            def publish(done: int, phase: str = "downloading", *, _cid=cid, _item=item, _n=number, _before=before) -> None:
                overall = _before + done
                speed, eta = meter.sample(overall, total) if phase == "downloading" else (None, None)
                shown[0] = min(100, int(100 * overall / total))
                say = (
                    f"Downloading {_item.label} ({_n} of {count}) from {_item.source}."
                    if phase == "downloading"
                    else f"Checking {_item.label}."
                )
                self._status(
                    phase,
                    say + note,
                    part=_cid,
                    item=_item,
                    number=_n,
                    of=count,
                    done=overall,
                    total=total,
                    speed=speed,
                    eta=eta,
                    tier=tier,
                    updating=updating,
                )

            publish(have)
            if have < item.size:
                try:
                    self._download(item.url, part, publish, self._stop)
                except Stopped:
                    raise
                except Exception as error:
                    raise fail_download(item, error, shown[0]) from error
            if self._stop.is_set():
                raise Stopped()
            publish(item.size, "checking")
            try:
                self._verify(part, item)
            except ChecksumFailed as error:
                raise fail_verify(item, error, shown[0]) from error
            if self._stop.is_set():
                raise Stopped()
            before += item.size

    # -- install -----------------------------------------------------------------------------------------------------
    def start(self, choice: str, *, wait: bool = False) -> dict[str, Any]:
        """Begin the install in the background. Refuses, in plain words, when it cannot run."""
        if self._thread is not None and self._thread.is_alive():
            return {"ok": False, "error": "An install is already running. Wait for it, or press Stop."}
        if self.installed():
            if choice == self.installed_choice():
                return {
                    "ok": False,
                    "error": "MaiPai Mini AI is already installed. Use Upgrade hearing on the AI page, or remove it before installing again.",
                }
            return self.update(
                tier=choice, wait=wait
            )  # another tier: the update path downloads and checks first and keeps the working AI until the new one answers
        try:
            items = catalog.plan(self.platform_id or "", choice)
            need = catalog.needs(self.platform_id or "", choice)
        except ValueError as error:
            return {"ok": False, "error": str(error)}
        free = self._free_disk(self.folder)
        if free < need["disk_bytes"]:
            return {
                "ok": False,
                "error": f"There is not enough free disk space in {self.folder}. It needs about {need['disk_bytes'] // 10**6} MB and {free // 10**6} MB is free. Free some space, or pick the small model.",
            }
        memory = self._memory()
        if memory is not None and memory < need["memory_mb"]:
            return {
                "ok": False,
                "error": f"This computer has {memory} MB of memory and the stack needs about {need['memory_mb']} MB. Pick the small model, or use your own stack or MaiPai Home.",
            }
        self._stop.clear()
        self._status(
            "starting", "Starting the download.", tier=choice
        )  # the page sees a running install at once, before the thread has fetched a byte
        self._thread = threading.Thread(target=self._run, args=(choice, items), name="local-stack-install", daemon=True)
        self._thread.start()
        if wait:
            self._thread.join()
        return {"ok": True}

    def upgrade_hearing(self, on_ready: Callable[[Path], None], *, wait: bool = False) -> dict[str, Any]:
        """Download base speech beside an existing tiny install and keep every other file."""
        if self._thread is not None and self._thread.is_alive():
            return {"ok": False, "error": "An install is already running. Wait for it, or press Stop."}
        if not self.installed():
            return {"ok": False, "error": "MaiPai Mini AI is not installed. Install it before upgrading hearing."}
        if not self.hearing_upgrade_available():
            return {
                "ok": False,
                "error": "The base speech model is already installed, or the tiny model is missing. No download was started.",
            }
        item = catalog.SPEECH_TO_TEXT
        if self._free_disk(self.folder) < int(item.size * catalog.DISK_MARGIN):
            return {
                "ok": False,
                "error": "There is not enough free disk space for the 250 MB speech model. Free some space, then try again.",
            }
        self._stop.clear()
        self._thread = threading.Thread(target=self._run_hearing_upgrade, args=(item, on_ready), name="hearing-upgrade", daemon=True)
        self._thread.start()
        if wait:
            self._thread.join()
        return {"ok": True}

    def _run_hearing_upgrade(self, item: catalog.Item, on_ready: Callable[[Path], None]) -> None:
        part_dir = self.folder / "partial"
        try:
            part_dir.mkdir(parents=True, exist_ok=True)
            part = part_dir / "stt-base.part"
            meter, say = _Meter(self._clock), f"Downloading {item.label} from {item.source}."

            def progress(done: int) -> None:
                speed, eta = meter.sample(done, item.size)
                self._status("downloading", say, part="stt", item=item, number=1, of=1, done=done, total=item.size, speed=speed, eta=eta)

            progress(0)
            self._download(item.url, part, progress, self._stop)
            if self._stop.is_set():
                raise Stopped()
            self._status("checking", f"Checking {item.label}.", part="stt", item=item, number=1, of=1, done=item.size, total=item.size)
            self._verify(part, item)
            target = self.folder / item.dest
            staging = target / ".base-staging"
            shutil.rmtree(staging, ignore_errors=True)
            staging.mkdir(parents=True, exist_ok=True)
            _safe_extract(part, staging)
            part.unlink(missing_ok=True)
            model_dir = target / catalog.STT_BASE_FOLDER
            shutil.rmtree(model_dir, ignore_errors=True)
            os.replace(staging / catalog.STT_BASE_FOLDER, model_dir)
            shutil.rmtree(staging, ignore_errors=True)
            on_ready(model_dir)
            try:  # only a tier that wants this speech model records it; Tiny keeps the tiny model as its pin
                if updates.component_items(self.platform_id or "", self.installed_choice())["stt"].sha256 == item.sha256:
                    self._record_components({"stt": item})
            except (ValueError, KeyError):
                pass
            shutil.rmtree(part_dir, ignore_errors=True)
            self._set(state="ready", percent=100, message="Better hearing is installed and ready.")
        except Stopped:
            shutil.rmtree(part_dir, ignore_errors=True)
            self._set(state="stopped", message="Upgrade stopped. The partly downloaded files were removed.")
        except Exception as error:
            shutil.rmtree(part_dir, ignore_errors=True)
            self._set(
                state="failed",
                message=str(error)
                if isinstance(error, (RuntimeError, ValueError))
                else f"The upgrade stopped: {type(error).__name__}. Press Upgrade hearing to try again.",
            )

    def _record_components(self, items: dict[str, catalog.Item], *, tier: str | None = None) -> None:
        """Merge part records into installed.json, written beside it and swapped in so a crash never leaves it half written."""
        path = self.folder / "installed.json"
        record = updates.read_record(self.folder)
        if not record:
            return
        components = dict(record.get("components") or {})
        components.update(_component_record(items))
        record["components"] = components
        if tier:  # a tier change: the record now names the new tier
            record.update(
                {"catalog_version": 1, "choice": tier, "platform": record.get("platform") or self.platform_id, "installed_at": time.time()}
            )
        temp = path.with_name("installed.json.tmp")
        temp.write_text(_json(record))
        os.replace(temp, path)

    # -- update: download and check first, then switch, then remove the old --------------------------------------------------
    def update(self, ids: list[str] | None = None, *, tier: str | None = None, wait: bool = False) -> dict[str, Any]:
        """Update the parts whose pin changed (or that went missing), or, with ``tier``, change to another tier's parts. Every file is downloaded and
        checked before anything on disk changes, the old files are kept until the new model answers, and a failure at any step (or Stop) leaves the
        working AI in place."""
        if self._thread is not None and self._thread.is_alive():
            return {"ok": False, "error": "An install or update is already running. Wait for it, or press Stop."}
        if not self.installed():
            return {"ok": False, "error": "MaiPai Mini AI is not installed. Install it before updating."}
        if tier is not None and tier not in catalog.MODELS:
            return {"ok": False, "error": "Pick Tiny, Small, Medium or Large."}
        unknown = [i for i in ids or [] if i not in updates.COMPONENTS]
        if unknown:
            return {"ok": False, "error": f"Pick parts from {', '.join(updates.COMPONENTS)}. {unknown[0]} is not one of them."}
        status = updates.mini_ai_status(
            self.folder, platform_id=self.platform_id, install_state=self.state(), kws_cache_dir=self.kws_cache_dir, tier=tier
        )
        pending = [
            c["id"]
            for c in status["components"]
            if c["state"] in updates.NEEDS_UPDATE and (tier is not None or ids is None or c["id"] in ids)
        ]
        if not pending:
            return {"ok": False, "error": "Everything is up to date. No download was started."}
        try:
            items = updates.component_items(status.get("platform") or self.platform_id or "", status["tier"])
        except ValueError as error:
            return {"ok": False, "error": str(error)}
        chosen = [(cid, items[cid]) for cid in pending]
        need, free = int(sum(i.size for _, i in chosen) * catalog.DISK_MARGIN), self._free_disk(self.folder)
        if free < need:
            return {
                "ok": False,
                "error": f"There is not enough free disk space in {self.folder}. The update needs about {need // 10**6} MB and {free // 10**6} MB is free. Free some space, then press Update again. Your current AI still works.",
            }
        if tier is not None:
            memory, wants = self._memory(), catalog.needs(self.platform_id or "", tier)["memory_mb"]
            if memory is not None and memory < wants:
                return {
                    "ok": False,
                    "error": f"This computer has {memory} MB of memory and this AI needs about {wants} MB. Pick a smaller one. Your current AI still works.",
                }
        self._stop.clear()
        self._status("starting", "Starting the download.", tier=tier or "", updating=[cid for cid, _ in chosen])
        self._thread = threading.Thread(target=self._run_update, args=(chosen, tier), name="local-stack-update", daemon=True)
        self._thread.start()
        if wait:
            self._thread.join()
        return {"ok": True}

    def _run_update(self, chosen: list[tuple[str, catalog.Item]], tier: str | None = None) -> None:
        ids, part_dir = [cid for cid, _ in chosen], self.folder / "partial"
        record, percent = self.folder / "installed.json", 0
        before_choice = self.installed_choice()
        label = "Download" if tier else "Update"
        note = " Your current AI keeps working."
        try:
            part_dir.mkdir(parents=True, exist_ok=True)
            jobs = [(cid, item, part_dir / self._part_name(cid, item)) for cid, item in chosen]
            parts = {cid: part for cid, _, part in jobs}

            def failed_download(item: catalog.Item, error: Exception, pct: int) -> Exception:
                return UpdateFailed(f"The download stopped at {pct}%. Your current AI still works. Try again.", "update_stopped", pct)

            def failed_verify(item: catalog.Item, error: ChecksumFailed, pct: int) -> Exception:
                shutil.rmtree(part_dir, ignore_errors=True)
                return UpdateFailed(
                    "A downloaded file did not match its pinned checksum, so it was thrown away. Your current AI still works. Try again.",
                    "update_checksum",
                    pct,
                )

            self._fetch(jobs, tier=tier or "", updating=ids, note=note, fail_download=failed_download, fail_verify=failed_verify)
            percent = 100
            # everything is downloaded and checked: now, and only now, the files on disk change
            self._status(
                "switching",
                "Putting the new AI in place. Your current AI keeps running until the new one is ready.",
                done=1,
                total=1,
                tier=tier or "",
                updating=ids,
            )
            switched: list[tuple[Path, Path | None]] = []
            previous = record.read_text(encoding="utf-8")
            try:
                for cid, item in chosen:
                    self._switch(cid, item, parts[cid], switched)
                self._record_components(dict(chosen), tier=tier)
                self._status(
                    "testing",
                    "Starting the new AI and testing it. Your current AI is kept until it answers.",
                    done=1,
                    total=1,
                    tier=tier or "",
                    updating=ids,
                )
                healthy = self._on_updated(ids) if self._on_updated else True
            except Exception:
                healthy = False
            if not healthy:
                self._rollback(switched)
                record.write_text(previous, encoding="utf-8")
                if self._on_updated:
                    try:
                        self._on_updated(ids)  # start the old one again
                    except Exception:
                        pass
                shutil.rmtree(part_dir, ignore_errors=True)  # the verified parts were moved into place; what is left is the put-back copies
                raise UpdateFailed(
                    "The new version did not start, so the old one was put back. Your current AI still works. Try again later.",
                    "update_reverted",
                    percent,
                )
            if tier:  # the new model has answered: only now do the old tier's files go
                self._remove_old_tier(before_choice, tier)
            shutil.rmtree(part_dir, ignore_errors=True)  # the kept old files go with it
            restart = " Restart the host so the new hearing, voice or stop-word model is used." if set(ids) & {"stt", "tts", "kws"} else ""
            self._set(
                state="ready",
                phase="ready",
                percent=100,
                updated=ids,
                tier=tier or "",
                code="update_done",
                restart=bool(restart),
                message="The update is installed and your AI is running it." + restart,
            )
        except Stopped:  # the parts stay: the next press continues from them
            self._set(
                state="stopped",
                phase="stopped",
                code="stopped_kept",
                updating=ids,
                tier=tier or "",
                percent=percent,
                message=f"Stopped. The downloaded parts are kept. Press {label} to continue.",
            )
        except UpdateFailed as error:
            self._set(state="failed", updating=ids, tier=tier or "", code=error.code, percent=error.percent, message=str(error))
        except Exception as error:  # reported in plain words, never a trace
            logger.warning("the Mini AI update stopped: %s", type(error).__name__, exc_info=True)
            self._set(
                state="failed",
                updating=ids,
                tier=tier or "",
                code="update_failed",
                percent=percent,
                message="The update stopped. Your current AI still works. Try again.",
            )

    def _remove_old_tier(self, old_choice: str, new_choice: str) -> None:
        """After the new tier answered a test turn: delete what only the old tier used (its model file and, when it differs, its hearing folder)."""
        old_model, new_model = catalog.MODELS.get(old_choice, catalog.LEGACY_MODELS.get(old_choice)), catalog.MODELS[new_choice]
        if old_model is not None and old_model.dest != new_model.dest:
            (self.folder / old_model.dest).unlink(missing_ok=True)
        old_stt, new_stt = catalog.STT_FOLDERS.get(old_choice), catalog.STT_FOLDERS.get(new_choice)
        stt_root = self.folder / catalog.SPEECH_TO_TEXT.dest
        if old_stt and new_stt and old_stt != new_stt and (stt_root / new_stt / "preprocess.onnx").is_file():
            shutil.rmtree(stt_root / old_stt, ignore_errors=True)

    def _switch(self, cid: str, item: catalog.Item, part: Path, switched: list[tuple[Path, Path | None]]) -> None:
        """Put one verified download where the old one lives. The old file or folder is kept in partial/old until the new one is proven."""
        root = self.kws_cache_dir if cid == "kws" else self.folder
        if item.kind == "file":
            target = root / item.dest
            target.parent.mkdir(parents=True, exist_ok=True)
            staged = target.with_name(target.name + ".new")
            os.replace(part, staged)
            self._swap_one(target, staged, switched)
            return
        stage = part.with_name(f"stage-{cid}")
        shutil.rmtree(stage, ignore_errors=True)
        stage.mkdir()
        _safe_extract(part, stage)
        base = root / item.dest
        base.mkdir(parents=True, exist_ok=True)
        names = [entry.name for entry in stage.iterdir()]
        for name in names:
            self._swap_one(base / name, stage / name, switched)
        if cid == "runtime":  # only one runtime may stay: paths() takes the first llama-server it finds
            for old in [entry for entry in base.iterdir() if entry.name not in names]:
                self._set_aside(old, switched)

    def _set_aside(self, target: Path, switched: list[tuple[Path, Path | None]]) -> Path:
        backup = self.folder / "partial" / "old" / f"{len(switched)}-{target.name}"
        backup.parent.mkdir(parents=True, exist_ok=True)
        if target.is_file():
            try:
                os.link(target, backup)  # the old file stays at its name until the new one replaces it in one step
            except OSError:
                shutil.move(str(target), str(backup))
        else:
            shutil.move(str(target), str(backup))
        switched.append((target, backup))
        return backup

    def _swap_one(self, target: Path, staged: Path, switched: list[tuple[Path, Path | None]]) -> None:
        if target.exists():
            self._set_aside(target, switched)
        else:
            switched.append((target, None))
        os.replace(staged, target)

    @staticmethod
    def _rollback(switched: list[tuple[Path, Path | None]]) -> None:
        """Put every old file back, newest change first."""
        for target, backup in reversed(switched):
            if target.is_dir() and not target.is_symlink():
                shutil.rmtree(target, ignore_errors=True)
            else:
                target.unlink(missing_ok=True)
            if backup is not None:
                shutil.move(str(backup), str(target))

    def kws_present(self) -> bool:
        """True when the stop-word archive is already in the models cache with the pinned checksum."""
        item = catalog.kws_item()
        target = self.kws_cache_dir / item.dest
        return target.is_file() and _sha256_file(target) == item.sha256

    def _cached_ok(self, item: catalog.Item) -> bool:
        """True when this look model is already in the models cache with the pinned checksum (Home may have synced it)."""
        target = self.kws_cache_dir / item.dest
        return target.is_file() and _sha256_file(target) == item.sha256

    def _run(self, choice: str, items: list[catalog.Item]) -> None:
        part_dir = self.folder / "partial"
        try:
            self.folder.mkdir(parents=True, exist_ok=True)
            part_dir.mkdir(exist_ok=True)
            named = list(zip(("runtime", "model", "stt", "tts", "embed"), items, strict=True))
            if not self.kws_present():
                named.append(("kws", catalog.kws_item()))
            named += [("vision", i) for i in catalog.vision_items() if not self._cached_ok(i)]
            jobs = [(cid, item, part_dir / self._part_name(item.id if cid == "vision" else cid, item)) for cid, item in named]

            def failed_download(item: catalog.Item, error: Exception, pct: int) -> Exception:
                return RuntimeError(
                    f"{item.label} could not be downloaded from {item.url}: {type(error).__name__}. Check your connection, then press Download again."
                )

            self._fetch(
                jobs, tier=choice, updating=None, note="", fail_download=failed_download, fail_verify=lambda item, error, pct: error
            )
            total = sum(item.size for _, item, _ in jobs)
            for number, (cid, item, part) in enumerate(jobs, 1):  # all parts are here and checked: put them in place
                self._status(
                    "unpacking",
                    f"Unpacking {item.label}.",
                    part=cid,
                    item=item,
                    number=number,
                    of=len(jobs),
                    done=total,
                    total=total,
                    tier=choice,
                )
                if cid in ("kws", "vision"):
                    self._place_kws(part, item)
                else:
                    self._place(part, item)
            if not self._speech_runtime():
                self._status(
                    "speech",
                    f"Installing the speech runtime ({catalog.SHERPA_PACKAGE}) from {catalog.SHERPA_SOURCE}.",
                    part="speech",
                    done=99,
                    total=100,
                    tier=choice,
                    file="Speech runtime",
                    source=catalog.SHERPA_SOURCE,
                )
                self._install_speech_runtime()
            self._status("testing", "Everything is in place. Running a test turn.", done=1, total=1, tier=choice)
            result = self._test_turn(self.folder, choice) if self._test_turn else {}
            (self.folder / "installed.json").write_text(
                _json(
                    {
                        "catalog_version": 1,
                        "choice": choice,
                        "platform": self.platform_id,
                        "installed_at": time.time(),
                        "test": result,
                        "components": _component_record(updates.component_items(self.platform_id or "", choice)),
                    }
                )
            )
            shutil.rmtree(part_dir, ignore_errors=True)
            self._set(state="ready", phase="ready", percent=100, tier=choice, message=_ready_message(result), test=result)
            if self._on_ready:
                self._on_ready(choice)
        except Stopped:  # the parts stay: the next press continues from them
            self._set(
                state="stopped",
                phase="stopped",
                code="stopped_kept",
                tier=choice,
                percent=self.state().get("percent", 0),
                message="Stopped. The downloaded parts are kept. Press Download to continue.",
            )
        except ChecksumFailed as error:  # something is wrong with what was fetched: start clean next time
            shutil.rmtree(part_dir, ignore_errors=True)
            self._set(state="failed", tier=choice, message=str(error))
        except Exception as error:  # reported in plain words, never a trace; the checked parts stay for the next press
            self._set(
                state="failed",
                tier=choice,
                message=str(error)
                if isinstance(error, (RuntimeError, ValueError))
                else f"The install stopped: {type(error).__name__}. Press Download to try again.",
            )

    def _verify(self, path: Path, item: catalog.Item) -> None:
        size = path.stat().st_size if path.exists() else -1
        digest = hashlib.sha256()
        if size >= 0:
            with path.open("rb") as handle:
                for block in iter(lambda: handle.read(1 << 20), b""):
                    digest.update(block)
        if size != item.size or digest.hexdigest() != item.sha256:
            path.unlink(missing_ok=True)
            raise ChecksumFailed(
                f"{item.label} did not match its pinned checksum, so it was thrown away and nothing was installed. Press Download to try again; if it happens again, tell us which file it was."
            )

    def _place(self, part: Path, item: catalog.Item) -> None:
        target = self.folder / item.dest
        if item.kind == "file":
            target.parent.mkdir(parents=True, exist_ok=True)
            os.replace(part, target)
            return
        target.mkdir(parents=True, exist_ok=True)
        _safe_extract(part, target)
        part.unlink(missing_ok=True)

    def _place_kws(self, part: Path, item: catalog.Item) -> None:
        """Put the verified stop-word archive where ensure_kws_model finds it: models cache / the pin's file name."""
        target = self.kws_cache_dir / item.dest
        target.parent.mkdir(parents=True, exist_ok=True)
        os.replace(part, target)

    # -- stop and remove ---------------------------------------------------------------------------------------------
    def stop(self) -> None:
        self._stop.set()

    def remove(self) -> dict[str, Any]:
        """Stop an install and delete the whole stack folder. The caller removes the config lines."""
        self._stop.set()
        if self._thread is not None:
            self._thread.join(timeout=10)
        if self.folder.exists():
            shutil.rmtree(self.folder, ignore_errors=True)
        self._set(state="idle", message="The local stack was removed.")
        return {"ok": True}

    # -- where things are, for the config and the runner ---------------------------------------------------------------
    def paths(self, choice: str) -> dict[str, str]:
        model_item = catalog.MODELS.get(choice, catalog.LEGACY_MODELS.get(choice))
        if model_item is None:
            raise ValueError("Pick Tiny, Small, Medium or Large.")
        model = model_item.dest
        stt_root = self.folder / catalog.SPEECH_TO_TEXT.dest
        stt = next(
            (
                stt_root / name
                for name in (catalog.STT_BASE_FOLDER, catalog.STT_TINY_FOLDER)
                if (stt_root / name / "preprocess.onnx").is_file()
            ),
            stt_root / catalog.STT_FOLDERS.get(choice, catalog.STT_FOLDER),
        )
        tts = self.folder / catalog.TEXT_TO_SPEECH.dest / catalog.TTS_FOLDER
        return {
            "model": str(self.folder / model),
            "stt_model_dir": str(stt),
            "tts_model": str(next(iter(sorted(tts.glob("*.onnx"))), tts / "voice.onnx")),
            "tts_tokens": str(tts / "tokens.txt"),
            "tts_data_dir": str(tts / "espeak-ng-data"),
            "server": str(next(iter(sorted((self.folder / "runtime").rglob("llama-server"))), self.folder / "runtime" / "llama-server")),
            "embed_model": str(self.folder / catalog.EMBED_MODEL.dest),
        }

    def embed_state(self) -> dict[str, Any]:
        """The small model's own download progress, kept apart from the stack install state so the AI page does not redraw as a new install."""
        return dict(self._embed_state)

    def embed_present(self) -> bool:
        return (self.folder / catalog.EMBED_MODEL.dest).is_file()

    def smarter_overview(self) -> dict[str, Any]:
        """The small understanding model as the AI page shows it: what it is, its size and memory, and whether it is on this computer."""
        item = catalog.EMBED_MODEL
        return {
            "label": item.label,
            "download_bytes": item.size,
            "memory_mb": catalog.EMBED_MEMORY_MB,
            "source": item.source,
            "license": item.license,
            "installed": self.embed_present(),
            "stack_installed": self.installed(),
        }

    def add_embed_model(self, *, wait: bool = False) -> dict[str, Any]:
        """The one explicit download for a stack installed before the small understanding model existed. Never runs by itself."""
        if self._thread is not None and self._thread.is_alive():
            return {"ok": False, "error": "A download is already running. Wait for it, or press Stop."}
        if not self.installed():
            return {"ok": False, "error": "MaiPai Mini AI is not installed. Install it first; the small model comes with it."}
        if self.embed_present():
            return {"ok": False, "error": "The small model is already installed. No download was started."}
        item = catalog.EMBED_MODEL
        if self._free_disk(self.folder) < int(item.size * catalog.DISK_MARGIN):
            return {"ok": False, "error": "There is not enough free disk space for the 25 MB model. Free some space, then try again."}
        self._stop.clear()
        self._thread = threading.Thread(target=self._run_embed, args=(item,), name="embed-model-download", daemon=True)
        self._thread.start()
        if wait:
            self._thread.join()
        return {"ok": True}

    def _run_embed(self, item: catalog.Item) -> None:
        part_dir = self.folder / "partial"
        try:
            part_dir.mkdir(parents=True, exist_ok=True)
            part = part_dir / "embed.part"
            self._embed_state = {"state": "downloading", "percent": 0, "message": f"Downloading {item.label} from {item.source}."}

            def progress(done: int) -> None:
                self._embed_state = {
                    "state": "downloading",
                    "percent": int(100 * done / item.size),
                    "message": f"Downloading {item.label} from {item.source}.",
                }

            self._download(item.url, part, progress, self._stop)
            if self._stop.is_set():
                raise Stopped()
            self._verify(part, item)
            target = self.folder / item.dest
            target.parent.mkdir(parents=True, exist_ok=True)
            os.replace(part, target)
            shutil.rmtree(part_dir, ignore_errors=True)
            self._embed_state = {"state": "ready", "percent": 100, "message": "The small understanding model is installed."}
        except Stopped:
            shutil.rmtree(part_dir, ignore_errors=True)
            self._embed_state = {"state": "stopped", "percent": 0, "message": "Download stopped. The partly downloaded file was removed."}
        except Exception as error:
            shutil.rmtree(part_dir, ignore_errors=True)
            self._embed_state = {
                "state": "failed",
                "percent": 0,
                "message": str(error)
                if isinstance(error, (RuntimeError, ValueError))
                else f"The download stopped: {type(error).__name__}. Press Download to try again.",
            }

    # -- optional voices (Kokoro, Kitten): one explicit download each, never part of a tier -------------------------------
    def voice_state(self) -> dict[str, Any]:
        """The optional voice download's own progress, apart from the stack install state."""
        return dict(self._voice_state)

    def voice_pack_present(self, engine: str) -> bool:
        pack = catalog.voice_pack_dir(self.folder, engine)
        return all((pack / name).is_file() for name in ("model.int8.onnx", "voices.bin", "tokens.txt"))

    def voice_pack_overview(self) -> list[dict[str, Any]]:
        """Each optional voice as the Voice page shows it: name, size, memory, license, language and whether it is on this computer."""
        return [
            {
                "engine": engine,
                "label": item.label,
                "download_bytes": item.size,
                "memory_mb": catalog.VOICE_PACK_MEMORY_MB[engine],
                "license": item.license,
                "source": item.source,
                "language": catalog.VOICE_PACK_LANGUAGES[engine],
                "installed": self.voice_pack_present(engine),
            }
            for engine, item in catalog.VOICE_PACKS.items()
        ]

    def add_voice_pack(self, engine: str, *, wait: bool = False) -> dict[str, Any]:
        """Download, check and unpack one optional voice. Never runs by itself; Stop (``stop``) ends it and removes the partial file."""
        if engine not in catalog.VOICE_PACKS:
            return {"ok": False, "error": "Pick Kokoro or Kitten. No download was started."}
        if self._thread is not None and self._thread.is_alive() or self._voice_state.get("state") == "downloading":
            return {"ok": False, "error": "A download is already running. Wait for it, or press Stop."}
        item = catalog.VOICE_PACKS[engine]
        if self.voice_pack_present(engine):
            return {"ok": False, "error": f"The {item.label} is already installed. No download was started."}
        if self._free_disk(self.folder) < int(item.size * catalog.DISK_MARGIN) + 400_000_000:
            return {
                "ok": False,
                "error": f"There is not enough free disk space for the {item.size // 10**6} MB voice. Free some space, then try again.",
            }
        self._stop.clear()
        self._voice_state = {
            "state": "downloading",
            "percent": 0,
            "message": f"Downloading {item.label} from {item.source}.",
            "engine": engine,
        }
        self._thread = threading.Thread(target=self._run_voice_pack, args=(engine, item), name="voice-pack-download", daemon=True)
        self._thread.start()
        if wait:
            self._thread.join()
        return {"ok": True}

    def _run_voice_pack(self, engine: str, item: catalog.Item) -> None:
        part_dir = self.folder / "partial"
        say = f"Downloading {item.label} from {item.source}."
        try:
            part_dir.mkdir(parents=True, exist_ok=True)
            part = part_dir / f"voice-{engine}.part"

            def progress(done: int) -> None:
                self._voice_state = {"state": "downloading", "percent": int(100 * done / item.size), "message": say, "engine": engine}

            self._download(item.url, part, progress, self._stop)
            if self._stop.is_set():
                raise Stopped()
            self._verify(part, item)
            self._voice_state = {"state": "unpacking", "percent": 100, "message": f"Unpacking {item.label}.", "engine": engine}
            target = self.folder / item.dest  # not _place: that would show "unpacking" on the stack install page
            target.mkdir(parents=True, exist_ok=True)
            _safe_extract(part, target)
            shutil.rmtree(part_dir, ignore_errors=True)
            self._voice_state = {
                "state": "ready",
                "percent": 100,
                "message": f"The {item.label} is installed. Pick it on the Voice page.",
                "engine": engine,
            }
        except Stopped:
            shutil.rmtree(part_dir, ignore_errors=True)
            self._voice_state = {
                "state": "stopped",
                "percent": 0,
                "message": "Download stopped. The partly downloaded file was removed.",
                "engine": engine,
            }
        except Exception as error:
            shutil.rmtree(part_dir, ignore_errors=True)
            text = (
                str(error)
                if isinstance(error, (RuntimeError, ValueError))
                else f"The download stopped: {type(error).__name__}. Press Download to try again."
            )
            self._voice_state = {"state": "failed", "percent": 0, "message": text, "engine": engine}


def _component_record(items: dict[str, catalog.Item]) -> dict[str, dict[str, str]]:
    """What installed.json keeps per part: the readable version, the SHA-256 it was installed from and where it lives."""
    return {cid: {"version": item.shown_version, "sha256": item.sha256, "dest": item.dest} for cid, item in items.items()}


def _sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def _json(value: Any) -> str:
    import json

    return json.dumps(value)


def _ready_message(result: dict[str, Any]) -> str:
    if not result:
        return "Installed."
    first = result.get("model_first_word_s")
    if first is None:
        return "Installed."
    parts = [f"The model starts its answer about {first:.1f} seconds after it is asked (measured on this computer)."]
    if "stt_s" in result:
        parts.append(
            f"Speech to text took {result['stt_s']:.2f} seconds for a {result.get('stt_clip_s', 3)} second clip; the first spoken sentence took {result['tts_first_sentence_s']:.2f} seconds."
        )
        total = first + result["stt_s"] + result["tts_first_sentence_s"]
        parts.append(f"In all, a spoken answer starts about {total:.1f} seconds after you stop talking.")
        if total > 6:
            parts.append("That is slow for talking. Pick the small model, or use your own stack or MaiPai Home.")
    else:
        parts.append("The speech stages are timed on the first real turn.")
    return "Installed. " + " ".join(parts)
