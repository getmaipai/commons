# Placement: host dashboard (brain_setup: version truth of MaiPai Mini AI)
"""What is installed of MaiPai Mini AI against what this host's catalog pins (docs/design/mini-updates.md).

``mini_ai_status`` reads ``installed.json`` and the files on disk and compares them with ``catalog``: offline, no network, cheap (stat calls only), so the
AI page and the Home chip can ask every second. A record written by this version names each part with the SHA-256 it was installed from. An older
record does not, so the files are fingerprinted instead (size of a file, the llama.cpp folder name, the speech folders). The states are
current, update_available, missing, downloading and failed; ``mini_ai_chip`` boils them down to the one dot on the Home page."""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

from maipai_bot_host.brain_setup import catalog

COMPONENTS = ("runtime", "model", "stt", "tts", "kws")
NAMES = {"runtime": "AI runtime", "model": "Language model", "stt": "Hearing", "tts": "Voice", "kws": "Stop words"}
TIER_LABELS = {
    "tiny": "Tiny",
    "small": "Small",
    "medium": "Medium",
    "large": "Large",
    "legacy_small": "Tiny",
    "legacy_better": "Legacy",
    "better": "Legacy",
}
BUSY = ("downloading", "unpacking", "testing")
NEEDS_UPDATE = ("update_available", "missing", "failed")
REASONS = {
    "runtime": "A newer AI runtime is available.",
    "model": "A newer language model is available.",
    "stt": "A newer hearing model is available.",
    "hearing": "A better hearing model is available: names are heard better.",
    "tts": "A newer voice is available.",
    "kws": "A newer stop-word model is available.",
    "missing": "This part is not on this computer. Update downloads it again.",
    "current": "Up to date",
    "downloading": "Downloading now.",
    "failed": "The last update stopped. Your current AI still works. Try again.",
}
CHIP_TEXT = {"current": "Up to date", "update_available": "Update available", "downloading": "Updating", "failed": "Update failed"}
_RELEASE_FOLDER = re.compile(r"^llama-(b\d+)$")


def component_items(platform_id: str, choice: str) -> dict[str, catalog.Item]:
    """The pinned download of each part for this computer and tier, by part name (runtime, model, stt, tts, kws)."""
    items = dict(zip(COMPONENTS, catalog.plan(platform_id, choice), strict=False))
    items["kws"] = catalog.kws_item()
    return items


def read_record(folder: Path) -> dict[str, Any]:
    try:
        record = json.loads((Path(folder) / "installed.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return record if isinstance(record, dict) else {}


def _fingerprint(cid: str, item: catalog.Item, folder: Path, kws_dir: Path, choice: str) -> dict[str, Any]:
    """What is on disk for one part: ``present``, ``same`` (matches the pinned file by a cheap test, or is unknown) and ``version`` when it can be read."""
    if cid == "runtime":
        servers = sorted((folder / "runtime").rglob("llama-server"))
        version = next((m.group(1) for s in servers for m in [_RELEASE_FOLDER.match(s.parent.name)] if m), "")
        return {"present": bool(servers), "same": not (version and item.version and version != item.version), "version": version}
    if cid in ("model", "kws"):
        path = (kws_dir if cid == "kws" else folder) / item.dest
        if not path.is_file():
            return {"present": False, "same": False, "version": ""}
        same = path.stat().st_size == item.size
        return {"present": True, "same": same, "version": item.shown_version if same else ""}
    if cid == "stt":
        root = folder / item.dest
        expected = catalog.STT_FOLDERS.get(choice, catalog.STT_FOLDER)
        if (root / expected / "preprocess.onnx").is_file():
            return {"present": True, "same": True, "version": ""}
        other = next(
            (n for n in (catalog.STT_BASE_FOLDER, catalog.STT_TINY_FOLDER) if n != expected and (root / n / "preprocess.onnx").is_file()),
            "",
        )
        return {"present": False, "same": False, "version": "", "hearing": bool(other)}
    voice = folder / item.dest / catalog.TTS_FOLDER
    return {"present": (voice / "tokens.txt").is_file(), "same": True, "version": ""}


def mini_ai_status(
    folder: Path,
    *,
    platform_id: str | None = None,
    install_state: dict[str, Any] | None = None,
    kws_cache_dir: Path | None = None,
    tier: str | None = None,
) -> dict[str, Any]:
    """Per part: name, installed version, catalog version, state, download size of the update and a one-line reason. Offline. ``tier`` asks what a
    change to that tier would download, against what is installed now."""
    folder = Path(folder)
    record = read_record(folder)
    choice = str(record.get("choice", ""))
    if not choice:
        return {
            "installed": False,
            "components": [],
            "updates": 0,
            "bytes": 0,
            "state": "current",
            "percent": 0,
            "tier": "",
            "tier_label": "",
        }
    if not record.get("catalog_version"):
        choice = {"small": "tiny", "better": "legacy_better"}.get(choice, choice)  # records from before tiers
    if tier:
        choice = tier
    platform = str(record.get("platform") or platform_id or catalog.detect_platform() or "")
    kws_dir = Path(kws_cache_dir) if kws_cache_dir is not None else folder.parent / "models"
    state = install_state or {}
    updating = state.get("updating") or []
    recorded = record.get("components") if isinstance(record.get("components"), dict) else {}
    try:
        items = component_items(platform, choice)
    except ValueError:
        return {
            "installed": True,
            "components": [],
            "updates": 0,
            "bytes": 0,
            "state": "current",
            "percent": 0,
            "tier": choice,
            "tier_label": TIER_LABELS.get(choice, choice),
            "problem": "This computer type or tier is not in this host's catalog.",
        }
    components, updates, total = [], 0, 0
    for cid in COMPONENTS:
        item = items[cid]
        disk = _fingerprint(cid, item, folder, kws_dir, choice)
        entry = recorded.get(cid) if isinstance(recorded.get(cid), dict) else {}
        hearing = bool(disk.get("hearing"))
        if not disk["present"]:
            now, installed = ("update_available" if hearing else "missing"), ""
        elif entry.get("sha256"):
            now, installed = (
                ("current" if entry["sha256"] == item.sha256 else "update_available"),
                str(entry.get("version") or disk["version"]),
            )
        else:
            now, installed = ("current" if disk["same"] else "update_available"), disk["version"]
        if now != "current" and cid in updating and state.get("state") in BUSY:
            now = "downloading"
        elif now != "current" and cid in updating and state.get("state") == "failed":
            now = "failed"
        if now == "update_available":
            reason = item.changes or REASONS["hearing" if hearing else cid]
        else:
            reason = REASONS[now]
        size = item.size if now in NEEDS_UPDATE else 0
        updates += 1 if now in NEEDS_UPDATE else 0
        total += size
        components.append(
            {
                "id": cid,
                "name": NAMES[cid],
                "installed": installed,
                "catalog": item.shown_version,
                "state": now,
                "bytes": size,
                "reason": reason,
                "changes": item.changes,
                "released": item.released,
                "percent": int(state.get("percent") or 0) if now == "downloading" else 0,
            }
        )
    changing = bool(
        not tier and state.get("tier") and state["tier"] != choice and state.get("state") in BUSY
    )  # a change to another tier is under way
    overall = (
        "downloading"
        if changing or any(c["state"] == "downloading" for c in components)
        else "failed"
        if any(c["state"] == "failed" for c in components)
        else "update_available"
        if updates
        else "current"
    )
    return {
        "installed": True,
        "tier": choice,
        "tier_label": TIER_LABELS.get(choice, choice),
        "platform": platform,
        "components": components,
        "updates": updates,
        "bytes": total,
        "state": overall,
        "percent": int(state.get("percent") or 0) if overall == "downloading" else 0,
    }


def mini_ai_chip(status: dict[str, Any]) -> dict[str, Any]:
    """The Home page chip: shown only while MaiPai Mini AI is installed; the tier name, one state and the percent while downloading."""
    if not status.get("installed"):
        return {"show": False}
    return {
        "show": True,
        "tier": status.get("tier", ""),
        "label": status.get("tier_label", ""),
        "state": status["state"],
        "text": CHIP_TEXT[status["state"]],
        "percent": status.get("percent", 0),
        "updates": status.get("updates", 0),
    }
