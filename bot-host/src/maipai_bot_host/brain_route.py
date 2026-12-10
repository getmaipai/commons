# ruff: noqa: E501
"""The two brain routes (owner decision 34): Stock (the robot maker's own service, M5Stack/Xiaozhi), or custom (your own key, a community server, your own host or MaiPai Home, a model on your computer).

The host keeps one word in robot.toml, ``brain_route = "stock" | "custom"`` (no word means custom). An old file may say ``hosted`` or ``cloud``: ``read`` maps both to
``stock`` without writing, and ``migrate_saved_route`` rewrites them once (``config.load_config`` calls it). The unit still speaks ``hosted`` on the wire (firmware patch SF98); ``WIRE`` is the
one place the two words meet, used for the incoming event ``brain_route {route}`` and for ``self.brain.set_route``. The unit owns the route and the host keeps the word in step; leaving stock
calls ``self.brain.set_route {"route": "custom"}`` on each unit (never repeated on connect: it shows the unit's notice and restarts). The stock route stays planned until a test build proves the
vendor's server accepts this firmware (``docs/plan/cloud-brain-firmware-test.md``): while ``HOSTED_PROVEN`` is false (the name stays: the bots import it; it means "the stock route is proven")
the page shows it as planned and the host refuses to save it, so nobody is moved onto a route that cannot work."""

from __future__ import annotations

import logging
import tomllib
from collections.abc import Callable
from pathlib import Path
from typing import Any

logger = logging.getLogger(__name__)
HOSTED_PROVEN = False
_refused_logged = False
ROUTES = ("stock", "custom")
WIRE = {"stock": "hosted", "custom": "custom"}  # saved word -> the word the firmware speaks (the only place that word is written)
FROM_WIRE = {wire: saved for saved, wire in WIRE.items()}
_OLD_WORDS = ("hosted", "cloud")  # read once, rewritten to "stock", never written
TOOL = "self.brain.set_route"  # firmware SF98; the unit also answers self.brain.status and sends the event brain_route

VOICE_LINE = {
    "stock": "Your voice goes to M5Stack/Xiaozhi's servers, outside your home.",
    "custom": "Your voice stays where you point it: your own computer, your own host, or MaiPai Home.",
}
LEAVE_NOTE = (
    "The saved link to M5Stack/Xiaozhi is removed from this host and the robot. "
    "Anything their servers already kept about your robot stays on their side; only they can delete it, so ask them if you want it gone."
)


def _saved(config_path: Path) -> Any:
    """The raw ``brain_route`` value, or None when the file is missing, unreadable or has none."""
    try:
        path = Path(config_path)
        raw = tomllib.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    except (OSError, UnicodeDecodeError, tomllib.TOMLDecodeError):
        return None
    return raw.get("brain_route")


def read(config_path: Path) -> str:
    """The saved route: ``stock`` when the file says stock (or the old ``hosted`` or ``cloud``, mapped without writing), else ``custom``."""
    return "stock" if _saved(config_path) in ("stock", *_OLD_WORDS) else "custom"


def migrate_saved_route(config_path: Path) -> bool:
    """Rewrite an old ``hosted`` or ``cloud`` value to ``stock`` (nothing else in the file is touched). True when the file changed.
    A file already ``stock`` or ``custom``, a missing file or an unreadable one: no change, no error."""
    try:
        if _saved(config_path) not in _OLD_WORDS:
            return False
        from maipai_bot_host.brain_setup import modes

        modes.set_values(Path(config_path), "", {"brain_route": "stock"})
    except (OSError, ValueError):
        return False
    return True


def on_event(config_path: Path, kind: str, extra: dict[str, Any] | None) -> bool:
    """The unit's ``brain_route`` event (firmware patch SF98) says which route it is on; the host keeps the saved word in step. True when the file changed."""
    if kind != "brain_route":
        return False
    wire = (extra or {}).get("route")
    route = FROM_WIRE.get(wire) if isinstance(wire, str) else None
    if route is None or read(config_path) == route:
        return False
    if route == "stock" and not HOSTED_PROVEN:
        global _refused_logged
        if not _refused_logged:
            _refused_logged = True
            logger.warning(
                "A unit reported the stock brain route, which this host does not accept yet. The saved route stays custom; no action is needed."
            )
        return False
    from maipai_bot_host.brain_setup import modes

    modes.set_values(Path(config_path), "", {"brain_route": route})
    return True


def leave_stock(units: list[str], has_tool: Callable[[str], bool], send: Callable[[str, dict[str, Any]], object]) -> int:
    """Ask each unit that has the tool to go to route custom (it erases the vendor link and shows its own notice). Returns how many were asked. Never raises."""
    asked = 0
    for unit in units:
        try:
            if has_tool(unit):
                send(unit, {"route": WIRE["custom"]})
                asked += 1
        except Exception:
            continue
    return asked
