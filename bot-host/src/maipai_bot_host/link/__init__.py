"""The robot's own hub link: discovery, pairing, and the persisted device token that lets it survive a reboot without repairing.

The names below load on first use, so importing this package pulls in nothing heavy (no ``requests``).
"""

from __future__ import annotations

from importlib import import_module
from typing import Any

_EXPORTS = {
    "HubAddress": "discovery",
    "HubLinkClient": "client",
    "HubPairing": "store",
    "PairingResult": "client",
    "PairingStore": "store",
    "discover_hub": "discovery",
}

__all__ = sorted(_EXPORTS)


def __getattr__(name: str) -> Any:
    module = _EXPORTS.get(name)
    if module is None:
        raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
    return getattr(import_module(f"{__name__}.{module}"), name)
