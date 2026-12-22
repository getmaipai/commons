"""The lines MaiPai Home recorded for this robot in its companion's voice: fetch the set, check it, swap it in whole, play one.

Home records a small set of short lines per robot (it cannot reach Home, it is back, it stopped) and serves a list at
``/api/devices/me/assets/clip-bundle`` and each sound at ``/api/devices/me/assets/clip:<id>``. ``sync`` fetches what
changed, checks every size and checksum, and replaces the installed folder in one rename, so a robot never plays from a
half-written set. ``RecordedSet`` reads the installed folder and picks a line of a class, never the same one twice in a row.
A bot keeps its own built-in lines for when no set is installed.
"""

from __future__ import annotations

import hashlib
import json
import logging
import random
import re
import shutil
from collections.abc import Callable, Iterable
from pathlib import Path
from typing import Any

import requests

log = logging.getLogger(__name__)

BUNDLE_PATH = "/api/devices/me/assets/clip-bundle"
CLIP_PATH = "/api/devices/me/assets/clip:"
SHA_FILE = "bundle.sha"
MANIFEST_FILE = "manifest.json"
_ID = re.compile(r"[a-z0-9-]+")
_SHA = re.compile(r"[a-f0-9]{64}")


class NotRecorded(Exception):
    """Home has no recorded set (or no such line) for this robot yet."""


def fetcher(base_url: str, cookie: str, *, session: Any = None, timeout: float = 30.0) -> Callable[[str], bytes]:
    """``get(path) -> bytes`` against the paired Home, signed in as the robot. A 404 is ``NotRecorded``."""
    http = session or requests.Session()

    def get(path: str) -> bytes:
        response = http.get(f"{base_url.rstrip('/')}{path}", headers={"Cookie": f"session={cookie}"}, timeout=timeout)
        if response.status_code == 404:
            raise NotRecorded(path)
        response.raise_for_status()
        return response.content

    return get


def line_class(clip_id: str) -> str:
    """The class of a line: its id without a trailing variant number (``unreachable-2`` is of class ``unreachable``)."""
    return re.sub(r"-\d+$", "", clip_id)


def installed_sha(home_dir: Path) -> str:
    """The checksum of the installed set, or "" when none is installed."""
    try:
        return (home_dir / SHA_FILE).read_text().strip()
    except OSError:
        return ""


def sync(get: Callable[[str], bytes], home_dir: Path, *, wanted: Callable[[str], bool] | None = None) -> str:
    """Fetch the set Home recorded and swap it in whole. Returns ``updated``, ``same``, ``none`` or ``failed: why``; never raises.

    ``wanted(clip_id)`` lets a bot take only the lines it can play; the default takes every line.
    """
    home_dir = Path(home_dir)
    staging, old = home_dir.with_name(home_dir.name + ".new"), home_dir.with_name(home_dir.name + ".old")

    def fail(reason: str) -> str:
        shutil.rmtree(staging, ignore_errors=True)
        return f"failed: {reason}"

    try:
        bundle = json.loads(get(BUNDLE_PATH))
        clips = [c for c in bundle["clips"] if isinstance(c, dict)]
        for clip in clips:
            if not (
                isinstance(clip.get("id"), str)
                and _ID.fullmatch(clip["id"])
                and clip.get("file") == f"{clip['id']}.wav"
                and isinstance(clip.get("sha256"), str)
                and _SHA.fullmatch(clip["sha256"])
                and isinstance(clip.get("bytes"), int)
            ):
                return fail("Home's list of recorded lines has an entry this robot cannot use")
        expected = hashlib.sha256("".join(c["sha256"] for c in sorted(clips, key=lambda c: c["id"])).encode()).hexdigest()
        if bundle.get("bundle_sha256") != expected:
            return fail("Home's list of recorded lines does not match its checksum")
        take = [c for c in clips if wanted is None or wanted(c["id"])]
        if not take:
            return "none"
        if installed_sha(home_dir) == expected and all((home_dir / c["file"]).is_file() for c in take):
            return "same"
        shutil.rmtree(staging, ignore_errors=True)
        staging.mkdir(parents=True)
        for clip in take:
            kept = home_dir / clip["file"]
            data = kept.read_bytes() if kept.is_file() and kept.stat().st_size == clip["bytes"] else b""
            if hashlib.sha256(data).hexdigest() != clip["sha256"]:
                data = get(CLIP_PATH + clip["id"])  # only a line that changed is fetched again
            if len(data) != clip["bytes"] or hashlib.sha256(data).hexdigest() != clip["sha256"]:
                return fail(f"{clip['id']} did not match its checksum")
            (staging / clip["file"]).write_bytes(data)
        manifest = {"clips": [{"id": c["id"], "text": str(c.get("text", "")), "file": c["file"], "sha256": c["sha256"]} for c in take]}
        (staging / MANIFEST_FILE).write_text(json.dumps(manifest))
        (staging / SHA_FILE).write_text(expected)
        if home_dir.exists():
            shutil.rmtree(old, ignore_errors=True)
            home_dir.rename(old)
        staging.rename(home_dir)
        shutil.rmtree(old, ignore_errors=True)
        return "updated"
    except NotRecorded:
        shutil.rmtree(staging, ignore_errors=True)  # a 404 part way through must not leave half a set behind
        return "none"
    except Exception as exc:
        return fail(f"{type(exc).__name__}: {exc}")


class RecordedSet:
    """The installed set. Every pick reads the folder as it is now, so a set swapped in mid-run is used at once."""

    def __init__(self, home_dir: Path, *, pick: Callable[[list[str]], str] = random.choice) -> None:
        self.home_dir = Path(home_dir)
        self._pick = pick
        self._last: dict[str, str] = {}

    def lines(self) -> list[dict[str, Any]]:
        """The installed lines whose sound is on disk and matches its checksum. Empty when no set is installed."""
        try:
            entries = json.loads((self.home_dir / MANIFEST_FILE).read_text())["clips"]
        except (OSError, ValueError, KeyError, TypeError):
            return []
        good = []
        for entry in entries if isinstance(entries, Iterable) else ():
            try:
                path = self.home_dir / Path(entry["file"]).name
                if hashlib.sha256(path.read_bytes()).hexdigest() == entry["sha256"]:
                    good.append({"id": entry["id"], "text": entry.get("text", ""), "path": path})
            except (OSError, KeyError, TypeError):
                continue
        return good

    def choose(self, cls: str) -> dict[str, Any] | None:
        """One line of the class (id, text, path), not the one picked last time when there is another. None when there is none."""
        by_id = {line["id"]: line for line in self.lines() if line_class(line["id"]) == cls}
        if not by_id:
            return None
        ids = sorted(by_id)
        fresh = [i for i in ids if i != self._last.get(cls)] or ids
        self._last[cls] = self._pick(fresh)
        return by_id[self._last[cls]]

    def say(self, playback: Any, cls: str) -> str | None:
        """Push one line of the class through the playback path. Returns its text, or None when no line could be played."""
        from maipai_bot_host.speech.fallback_lines import _read_wav, _resample

        line = self.choose(cls)
        if line is None:
            return None
        try:
            samples, rate = _read_wav(line["path"])
        except Exception as exc:
            log.warning(
                "The recorded line %s could not be read (%s). It is fetched again at the next sync with Home.",
                line["id"],
                type(exc).__name__,
            )
            return None
        playback.push(_resample(samples, rate, playback.output_samplerate()))
        return str(line["text"])
