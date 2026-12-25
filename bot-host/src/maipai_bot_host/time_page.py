# ruff: noqa: E501
"""The shared Time page (docs/plans/time-page-shared.md): where the robot gets the time, its time zone, and a Test button.

The source rule, the short server list and the SNTP test are commons' (``sntp_probe``); reading and changing the robot's own clock is the bot's, through
``seams.set_time_facts(read, save_source, save_zone)``. Nothing a bot returns outside the fields below leaves this module, the source rule runs here before the bot
sees a name, free text is cut and any Tailscale key masked, and a seam that fails gives one plain sentence, never the cause. The Test sends one fixed 48-byte packet to
the server the person named, only when they press it, one at a time, and returns only the offset in milliseconds, never the reply."""

from __future__ import annotations

import threading
from collections.abc import Mapping
from typing import Any

from maipai_bot_host import seams, sntp_probe
from maipai_bot_host.i18n_time import say
from maipai_bot_host.network_page import _text

CAPABILITY = "time_page"
STATES = ("host", "synced", "stale", "not_yet", "no_reply", "network_down", "offline", "unsupported")
UNIT_LIMIT = 80
_PROBE = threading.Lock()


class Refused(Exception):
    """A change the bot refuses; the message is its plain sentence (what went wrong and what to do). Any other exception from a seam is hidden."""


def _unit(value: object) -> str:
    return _text(value, UNIT_LIMIT)


def _zone(raw: object) -> dict[str, Any] | None:
    if not isinstance(raw, Mapping) or not raw.get("id"):
        return None
    zones = [
        {"id": _text(z.get("id"), 64), "label": _text(z.get("label") or z.get("id"), 80)}
        for z in raw.get("zones") or []
        if isinstance(z, Mapping) and z.get("id")
    ]
    return {"id": _text(raw.get("id"), 64), "zones": zones}


def view(unit: object = "", lang: str | None = None) -> dict[str, Any]:
    """The page's document for one robot. The servers always come from the shared list."""
    servers = [{"address": address, "title": title} for address, title in sntp_probe.POPULAR]
    read = seams.time_read
    if read is None:
        return {
            "source": "host",
            "state": "unsupported",
            "line": say(lang, "tm.unsupported"),
            "supported": False,
            "servers": servers,
            "zone": None,
        }
    try:
        raw = read(_unit(unit)) or {}
    except Exception:  # a bot's reader may fail in any way; the page says so in one plain line and never shows the cause
        return {
            "source": "host",
            "state": "offline",
            "line": say(lang, "tm.seam_failed"),
            "supported": False,
            "servers": servers,
            "zone": None,
        }
    state = raw.get("state")
    return {
        "source": _text(raw.get("source") or sntp_probe.HOST, sntp_probe.MAX_SOURCE),
        "state": state if state in STATES else "unknown",
        "line": _text(raw.get("line")),
        "supported": raw.get("supported") is True,
        "servers": servers,
        "zone": _zone(raw.get("zone")),
    }


def _only(body: Mapping[str, Any], *keys: str) -> bool:
    return set(body) <= {*keys, "unit", "lang"}


def _save(body: Mapping[str, Any], key: str, check: Any, seam: Any) -> tuple[int, dict[str, Any]]:
    lang = body.get("lang") if isinstance(body.get("lang"), str) else None
    if not _only(body, key) or key not in body:
        return 400, {"error": say(lang, "tm.bad_body")}
    try:
        value = check(body[key], lang)
    except sntp_probe.SourceError as error:
        return 400, {"error": say(lang, {"empty": "tm.empty", "too_long": "tm.too_long"}.get(error.code, "tm.bad"))}
    if seam is None:
        return 404, {"error": say(lang, "tm.unsupported")}
    try:
        reply = seam(_unit(body.get("unit")), value) or {}
    except Refused as error:
        return 400, {"error": _text(error)}
    except Exception:
        return 502, {"error": say(lang, "tm.not_saved")}
    return 200, {"ok": reply.get("ok") is not False, "pushed": reply.get("pushed") is True, "message": _text(reply.get("message"))}


def _check_zone(value: object, lang: str | None) -> str:
    if not isinstance(value, str) or not value.strip() or len(value) > 64:
        raise sntp_probe.SourceError("bad")
    return value.strip()


def save_source(body: Mapping[str, Any]) -> tuple[int, dict[str, Any]]:
    """Save the time source: the rule runs here first, then the bot's own function."""
    return _save(body, "source", lambda value, lang: sntp_probe.check_source(value), seams.time_save_source)


def save_zone(body: Mapping[str, Any]) -> tuple[int, dict[str, Any]]:
    """Save the time zone. The zone must be one of the ids this robot's own list offers (a bot's ids need not be IANA names), so an arbitrary string never reaches the bot."""
    lang = body.get("lang") if isinstance(body.get("lang"), str) else None
    zone = body.get("zone")
    if _only(body, "zone") and isinstance(zone, str):
        offered = (view(body.get("unit"), lang).get("zone") or {}).get("zones") or []
        if zone.strip() not in {z["id"] for z in offered}:
            return 400, {"error": say(lang, "tm.bad_zone")}
    return _save(body, "zone", _check_zone, seams.time_save_zone)


def run_test(body: Mapping[str, Any]) -> tuple[int, dict[str, Any]]:
    """The Test button: one SNTP question from this computer to the chosen server, and one plain answer."""
    lang = body.get("lang") if isinstance(body.get("lang"), str) else None
    if not _only(body, "source"):
        return 400, {"error": say(lang, "tm.bad_body")}
    try:
        name = sntp_probe.check_source(body.get("source"))
    except sntp_probe.SourceError as error:
        return 400, {"error": say(lang, {"empty": "tm.empty", "too_long": "tm.too_long"}.get(error.code, "tm.bad"))}
    if name == sntp_probe.HOST:
        return 200, {"ok": True, "server": name, "message": say(lang, "tm.test_host")}
    if sntp_probe.resolver_busy():
        return 429, {"error": say(lang, "tm.still_checking")}
    if not _PROBE.acquire(blocking=False):
        return 429, {"error": say(lang, "tm.test_busy")}
    try:
        result = sntp_probe.probe(name)
    finally:
        _PROBE.release()
    if result.get("ok") is True:
        offset = int(result["offset_ms"])  # the server's time minus this computer's: below zero means this computer is ahead
        key = "tm.test_same" if offset == 0 else "tm.test_ahead" if offset < 0 else "tm.test_behind"
        return 200, {"ok": True, "server": name, "offset_ms": offset, "message": say(lang, key, ms=abs(offset), server=name)}
    key = {"not_found": "tm.test_not_found", "bad_reply": "tm.test_bad_reply"}.get(str(result.get("error")), "tm.test_no_answer")
    return 200, {"ok": False, "server": name, "message": say(lang, key)}
