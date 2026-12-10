"""Which body this process serves, chosen by `MAIPAI_BODY` from one table.

A body is a name, the environment words that select it, and whether the host process serves it on its own sockets (the unit
connects to the host; ``BodyEntry.hosted``) or drives it through a daemon. The mechanism is here; the table is the bot's: it calls
``register_bodies`` once, when its own package is imported, with its ``BodyEntry`` rows and the id of its default body. ``app.py`` asks
``selected`` instead of comparing names, so another robot is one row in the bot's table and a profile in its own package.
"""

from __future__ import annotations

import os
from collections.abc import Iterable, Mapping
from dataclasses import dataclass


@dataclass(frozen=True)
class BodyEntry:
    id: str
    words: tuple[str, ...]  # the MAIPAI_BODY values that select it (lower case)
    hosted: bool = False  # the host serves the robot's sockets (voice, avatar) and the robot connects in


BODIES: tuple[BodyEntry, ...] = ()  # the registered rows, set by register_bodies
DEFAULT_BODY = ""  # the id of the row an unknown word selects


def register_bodies(entries: Iterable[BodyEntry], *, default: str) -> tuple[BodyEntry, ...]:
    """Set this host's body table and its default body id (the last call wins). Returns the rows, for a bot module's own ``BODIES``."""
    global BODIES, DEFAULT_BODY
    rows = tuple(entries)
    if not any(entry.id == default for entry in rows):
        known = ", ".join(entry.id for entry in rows) or "none"
        raise ValueError(f"The default body {default!r} is not one of the registered bodies ({known}). Register a row with that id.")
    BODIES, DEFAULT_BODY = rows, default
    return rows


def selected(environ: Mapping[str, str] | None = None) -> BodyEntry:
    """The body named by MAIPAI_BODY. An unknown word selects the default body."""
    if not BODIES:
        raise RuntimeError(
            "No bodies are registered. The bot's package must call maipai_bot_host.bodies.registry.register_bodies(...) on import."
        )
    environ = os.environ if environ is None else environ
    word = environ.get("MAIPAI_BODY", DEFAULT_BODY).strip().lower()
    for entry in BODIES:
        if word in entry.words:
            return entry
    return next(entry for entry in BODIES if entry.id == DEFAULT_BODY)
