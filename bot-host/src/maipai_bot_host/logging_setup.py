"""Logging for the host.

Python shows only WARNING and above on stderr when nothing configures logging, so the host's
INFO lines (state changes, link and settings page messages, voice-session lines) never reached
its log. A hosted or verbose host logs the shared package and the bot's own package at INFO
with a timestamp. ``hosted`` None reads MAIPAI_HUB_HOST (a bot that runs as a hub's host sets it).
"""

from __future__ import annotations

import logging
import os

from maipai_bot_host import identity


def no_robot_texts() -> tuple[str, ...]:
    """The two wordings of "no robot is connected": the plain one, and the one that names the bot ("No <name> is connected")."""
    texts = ["No robot is connected"]
    try:
        named = f"No {identity.current().display_name} is connected"
    except RuntimeError:  # no identity configured: only the plain wording
        return tuple(texts)
    if named not in texts:
        texts.append(named)
    return tuple(texts)


class NoRobotYet(logging.Filter):
    """A failed call that was only because no robot is connected yet is logged as one plain line, not a traceback."""

    def __init__(self, drop: bool = False) -> None:
        super().__init__()
        self._drop = drop  # the terminal drops these lines (a first start is quiet); the log file keeps them as INFO

    def filter(self, record: logging.LogRecord) -> bool:
        error = record.exc_info[1] if record.exc_info else None
        while error is not None:
            if any(text in str(error) for text in no_robot_texts()):
                record.exc_info = None
                record.msg = f"{record.getMessage()} (no robot is connected yet)"
                record.args = None
                break
            error = error.__cause__ or error.__context__
        text = record.getMessage()
        if any(t in text for t in no_robot_texts()) or "no robot is connected yet" in text:
            # Before the first robot joins, every call to it fails for this one plain reason. That is normal on a first start: an INFO line in the log file, nothing on the terminal.
            if record.levelno == logging.WARNING:
                record.levelno, record.levelname = logging.INFO, "INFO"
            if self._drop:
                return False
        return True


_FORMAT = "%(asctime)s %(levelname)s %(name)s: %(message)s"


def configure_logging(hosted: bool | None = None, *, root: logging.Logger | None = None) -> None:
    """Idempotent: add a stderr handler once and raise the shared and the bot's own loggers to INFO when hosted."""
    if hosted is None:
        hosted = os.environ.get("MAIPAI_HUB_HOST") == "1"
    root = root if root is not None else logging.getLogger()
    if not root.handlers:
        handler = logging.StreamHandler()
        handler.setFormatter(logging.Formatter(_FORMAT))
        handler.addFilter(NoRobotYet(drop=True))
        root.addHandler(handler)
        root.setLevel(logging.WARNING)
    log_file = os.environ.get("MAIPAI_LOG_FILE")
    if log_file and not any(getattr(h, "_maipai_file", False) for h in root.handlers):
        from logging.handlers import RotatingFileHandler
        from pathlib import Path

        Path(log_file).parent.mkdir(parents=True, exist_ok=True)
        file_handler = RotatingFileHandler(log_file, maxBytes=5_000_000, backupCount=5, encoding="utf-8")  # 25 MB at most
        file_handler.setFormatter(logging.Formatter(_FORMAT))
        file_handler.addFilter(NoRobotYet())
        file_handler._maipai_file = True  # type: ignore[attr-defined]
        root.addHandler(file_handler)
        root.setLevel(min(root.level or logging.WARNING, logging.WARNING))
    if hosted:
        logging.getLogger("maipai_bot_host").setLevel(logging.INFO)
        try:
            logging.getLogger(identity.current().package).setLevel(logging.INFO)
        except RuntimeError:  # no identity configured: only the shared package
            pass
        # The optional packages (web search, notes, Home Assistant) log their one-line outcomes at INFO. Without this the host log
        # showed no search at all, and a missing log line was misread as "no search ever ran" (2026-12-07).
        logging.getLogger("maipai_packages").setLevel(logging.INFO)
