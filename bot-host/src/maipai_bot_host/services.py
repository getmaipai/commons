"""Optional host-body callbacks used at explicit adapter seams."""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

_services: dict[str, Any] = {}


def configure(values: Mapping[str, Any]) -> None:
    """Install body-provided services before constructing a brain."""
    _services.clear()
    _services.update(values)


def get(name: str, default: Any = None) -> Any:
    """Return a body-provided service, or the supplied fallback."""
    return _services.get(name, default)
