"""Private, opt-in transcript file for the built-in local model only."""

from __future__ import annotations

import json
import os
import tempfile
import threading
from pathlib import Path

_LOCK = threading.Lock()


def path() -> Path:
    data_dir = Path(os.environ.get("MAIPAI_BOT_DATA_DIR") or Path.home() / ".local/share/maipai-bot")
    return data_dir / "recent-chats.json"


def clear() -> None:
    with _LOCK:
        try:
            path().unlink()
        except FileNotFoundError:
            pass


def record(utterance: str, reply: str) -> None:
    with _LOCK:
        target = path()
        target.parent.mkdir(parents=True, exist_ok=True)
        try:
            rows = json.loads(target.read_text(encoding="utf-8"))
            if not isinstance(rows, list):
                rows = []
        except (OSError, ValueError):
            rows = []
        rows.append({"utterance": utterance, "reply": reply})
        rows = rows[-50:]
        fd, temp_name = tempfile.mkstemp(prefix=".recent-chats-", dir=target.parent)
        try:
            os.fchmod(fd, 0o600)
            with os.fdopen(fd, "w", encoding="utf-8") as handle:
                json.dump(rows, handle, ensure_ascii=False, separators=(",", ":"))
                handle.write("\n")
            os.replace(temp_name, target)
            os.chmod(target, 0o600)
        finally:
            try:
                os.unlink(temp_name)
            except FileNotFoundError:
                pass
