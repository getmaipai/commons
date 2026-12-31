"""One small JSON file, written atomically. A missing or broken file reads as empty, so a bot starts fresh instead of failing."""

from __future__ import annotations

import json
import logging
import math
import os
import tempfile
from pathlib import Path
from typing import Any

logger = logging.getLogger("maipai_bot_host.companion_state")


def load(path: str | os.PathLike[str]) -> dict[str, Any]:
    try:
        data = json.loads(Path(path).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return data if isinstance(data, dict) else {}


def save(path: str | os.PathLike[str], data: dict[str, Any]) -> None:
    """Replace the file. A write that fails is logged and the bot carries on with what it has in memory."""
    target = Path(path)
    try:
        target.parent.mkdir(parents=True, exist_ok=True)
        fd, tmp = tempfile.mkstemp(dir=target.parent)
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(data, f)
        os.replace(tmp, target)
    except OSError as exc:
        logger.warning("could not save %s (%s); check that the disk has space and this user may write there", target, exc)


def number(value: Any, default: float = 0.0) -> float:
    ok = isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)
    return float(value) if ok else default
