# Placement: host brain half, built-in tiny model only (docs/design/mini-personality.md)
"""Lazy bridge to the chat-memory part of the notes package. This module imports no package code until the switch is on and the built-in model answers."""

from __future__ import annotations

import logging
import sys
from collections.abc import Callable
from pathlib import Path

LOG = logging.getLogger(__name__)
_MODULES = ("maipai_packages.memory_notes.chat_memory", "maipai_packages.memory_notes.chat_facts")


def notes_folder(config) -> Path:
    """The folder the notes live in: the explicit-notes folder of robot.toml, else the notes folder beside the pairing file."""
    if config.packages.memory_notes.folder:
        return Path(config.packages.memory_notes.folder)
    from maipai_bot_host.services import get

    pairing_path = get("pairing_path")
    if pairing_path is None:
        raise RuntimeError("The body has not provided its data folder.")
    return pairing_path().parent / "notes"


def forget_everything(config) -> int:
    """Delete everything the chat memory wrote (the dashboard's Forget everything button); returns how many notes went. Works while the switch is off."""
    from maipai_packages.memory_notes.chat_memory import ChatMemory

    return ChatMemory(notes_folder(config)).forget_all()


class ChatMemoryGate:
    """Handler, recall and observe for the own-LLM brain; each is a no-op unless the switch is on and the built-in model is the one answering."""

    built_in_only = True

    def __init__(
        self,
        load_config: Callable[[], object],
        child_present: Callable[[], bool],
        notes_person_source: Callable[[], Callable[[str | None, str], str] | None] = lambda: None,
    ) -> None:
        self._load_config = load_config
        self._child_present = child_present
        self._notes_person_source = (
            notes_person_source  # gives the explicit-notes package's person rule while that package is on, else None
        )
        self._memory = None
        self._folder: Path | None = None

    def _active(self):
        """The ChatMemory when it should work right now, else None (and the package is dropped from memory)."""
        try:
            config = self._load_config()
            from maipai_bot_host.brain.local_tools import built_in_model_active

            if not built_in_model_active(config) or not config.packages.chat_memory.enabled:
                self._memory = None
                for name in _MODULES:
                    sys.modules.pop(name, None)
                return None
            folder = notes_folder(config)
            if self._memory is None or self._folder != folder:
                from maipai_packages.memory_notes.chat_memory import ChatMemory

                self._memory = ChatMemory(folder, child_present=self._child_present)
                self._folder = folder
            self._memory._notes_person = self._notes_person_source()
            return self._memory
        except Exception:
            LOG.debug("chat memory unavailable this turn", exc_info=True)
            return None

    def handle(self, text: str, speaker: str | None = None, unit: str = ""):
        memory = self._active()
        return memory.handle(text, speaker, unit) if memory is not None else None

    def recall(self, text: str, speaker: str | None = None, unit: str = "") -> str:
        memory = self._active()
        if memory is None:
            return ""
        try:
            return memory.recall(text, speaker, unit)
        except Exception:
            LOG.debug("chat memory recall failed", exc_info=True)
            return ""

    def observe(self, text: str, reply: str, speaker: str | None = None, unit: str = "") -> None:
        memory = self._active()
        if memory is None:
            return
        try:
            memory.observe(text, reply, speaker, unit)
        except Exception:
            LOG.debug("chat memory could not save this turn", exc_info=True)

    def end_visit(self, unit: str) -> None:
        if self._memory is not None:
            self._memory.end_visit(unit)
