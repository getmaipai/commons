"""The shared Network page (docs/plans/network-page-shared.md): route checks, the robots, and the away-from-home card.

The document is built from the one health document (``health.py``) plus the bot's own extras (``seams.set_network_facts``), then trimmed to
an allowlist: nothing a bot returns outside the fields below leaves this module, every address passes ``ipaddress``, and a seam that fails
gives one plain step, never the exception text. The page only shows the away card (a switch comes back with the first bot that can
really switch it); a value shaped like a Tailscale
key (``tskey-``) is masked wherever free text could carry it."""

from __future__ import annotations

import ipaddress
import re
from collections.abc import Mapping
from typing import Any

from maipai_bot_host import seams

CAPABILITY = "network_page"
PHASES = ("not_set_up", "joining", "on", "off")
_STATE = {"ok": "ok", "warn": "warn", "degraded": "warn", "unknown": "warn", "fail": "fail", "failed": "fail", "restarting": "warn"}

SEAM_FAILED = "The bot's own network checks could not be read. Try again in a moment, or restart the host."


def _address(value: object) -> str:
    try:
        return str(ipaddress.ip_address(str(value).strip()))
    except ValueError:
        return ""


_KEY = re.compile(r"tskey-\S*", re.IGNORECASE)


def _text(value: object, limit: int = 300) -> str:
    """Free text on one line, cut to ``limit``, with anything shaped like a Tailscale key masked."""
    return _KEY.sub("[key hidden]", " ".join(str(value or "").split()))[:limit]


def _step(state: object, line: object) -> dict[str, str] | None:
    text = _text(line)
    return {"state": _STATE.get(str(state), "warn"), "line": text} if text else None


def _away(raw: object) -> dict[str, Any] | None:
    if not isinstance(raw, Mapping):
        return None
    phase = raw.get("phase")
    return {
        "phase": phase if phase in PHASES else "not_set_up",
        "line": _text(raw.get("line")),
        "address": _address(raw.get("address")),
    }


def view(health: Mapping[str, Any]) -> dict[str, Any]:
    """The page's document: steps from the health document, then the bot's own; the robots; the address; the away card or None."""
    checks = [s for c in health.get("checks") or [] if (s := _step(c.get("state"), c.get("message")))]
    robots = [
        {"name": _text(u.get("name") or u.get("unit"), 80), "id": _text(u.get("unit"), 80), "online": u.get("connected") is True}
        for u in health.get("units") or []
        if u.get("name") or u.get("unit")
    ]
    address, away = "", None
    if seams.network_facts is not None:
        try:
            extra = seams.network_facts() or {}
        except Exception:  # a bot's reader may fail in any way; the page says so in one plain step and never shows the cause
            extra = {}
            checks.append({"state": "warn", "line": SEAM_FAILED})
        checks += [s for c in extra.get("checks") or [] if isinstance(c, Mapping) and (s := _step(c.get("state"), c.get("line")))]
        if not robots:
            robots = [
                {"name": _text(r.get("name"), 80), "id": _text(r.get("id"), 80), "online": r.get("online") is True}
                for r in extra.get("robots") or []
                if isinstance(r, Mapping) and r.get("name")
            ]
        address, away = _address(extra.get("address")), _away(extra.get("away"))
    advice = [a for a in health.get("advice") or [] if a]
    return {
        "checks": checks,
        "summary": _text(health.get("summary")),
        "fix": _text(advice[0]) if advice else "",
        "robots": robots,
        "address": address,
        "away": away,
    }
