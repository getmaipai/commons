"""What a bot's pulse says about itself, read from plain values (signal file, handling report, health record), and the signed sender.

A bot binds its own readers with :func:`seams` (pulse.Seams); the mapping from readings to the record's words is one definition here.
"""

from __future__ import annotations

import json
import ssl
import urllib.error
from collections.abc import Callable
from typing import Any

from maipai_bot_host import pulse
from maipai_bot_host.link.signed_request import signed_request

STRONG_DBM, MEDIUM_DBM = -60.0, -72.0  # starting values for the three signal words


def power(record: dict | None, urgent_volts: float) -> dict | None:
    """A RobotPower record with volts and no percent, as the pulse's power."""
    if not record:
        return None
    volts = record["volts"]
    on_battery = record["state"] != "plugged"
    flag = "critical" if on_battery and volts <= urgent_volts else "low" if record["state"] == "low" else "ok"
    return {"source": "battery" if on_battery else "plugged", "decivolts": int(round(volts * 10)), "flag": flag}


def posture(seen: tuple | None, holding: bool = False) -> str | None:
    """Upright, tilted, on its side, held or falling, from the last handling report (motion, posture). None before the first one."""
    if not seen:
        return None
    motion, pose = (str(part or "").lower() for part in seen)
    if "fall" in motion:
        return "falling"
    if any(word in pose for word in ("side", "lying", "fallen", "down")):
        return "on_side"
    if holding:
        return "held"
    if "tilt" in pose or "lean" in pose:
        return "tilted"
    return "upright" if "upright" in pose else None


def signal(text: str | None) -> str | None:
    """strong, medium or weak from /proc/net/wireless, or None on a cable or when the file has no reading."""
    for line in (text or "").splitlines()[2:]:
        parts = line.split()
        try:
            level = float(parts[3].rstrip("."))
        except (IndexError, ValueError):
            continue
        return "strong" if level >= STRONG_DBM else "medium" if level >= MEDIUM_DBM else "weak"
    return None


def link(text: str | None) -> dict | None:
    word = signal(text)
    return {"signal": word, "path": "home"} if word else None


def health(record: dict | None) -> dict | None:
    if not record or record.get("state") not in ("ok", "warn", "failed"):
        return None
    failing = [c["name"] for c in record.get("checks", ()) if c.get("state") in ("warn", "failed")]
    out: dict[str, Any] = {"state": "fail" if record["state"] == "failed" else record["state"]}
    if failing:
        out["failing"] = failing
    return out


class SignedSender:
    """Puts each record on Home's pulse route with the bot's own sign-in. ``session`` is the one ``signed_request`` takes, with
    ``ports.base_for``; ``context`` returns the TLS context for Home."""

    def __init__(
        self,
        session: Any,
        put: Callable[[bytes], object] | None = None,
        log: Callable[[str], object] = print,
        context: Callable[[], ssl.SSLContext | None] = lambda: None,
    ) -> None:
        self.session = session
        self.log = log
        self.context = context
        self._said = False
        self._put = put or self._request

    def _request(self, body: bytes) -> None:
        signed_request(
            self.session,
            self.session.ports.base_for("control"),
            pulse.PULSE_PATH,
            data=body,
            method="PUT",
            content_type="application/json",
            timeout=8,
            context=self.context(),
        )

    def __call__(self, record: dict) -> bool:
        try:
            self._put(json.dumps(record).encode())
            self._said = False
            return True
        except (urllib.error.URLError, OSError) as exc:  # HTTPError is a URLError: it is handled below
            if isinstance(exc, urllib.error.HTTPError):
                return self._http_error(exc)
            if not self._said:
                self._said = True
                self.log("could not reach MaiPai Home for the pulse (it may be restarting); it is tried again, nothing to do.")
            return False

    def _http_error(self, exc: urllib.error.HTTPError) -> bool:
        if exc.code in (401, 403):
            self.session.cookie = None  # sign in again on the next try
        if exc.code in (403, 404):
            # A Home from before the pulse refuses the route for a robot (403) or does not have it (404): ask rarely.
            raise pulse.NoPulseRoute(f"this Home answered {exc.code} for the pulse route") from exc
        return False  # 409: Home wants a full pulse, which the shared sender sends next
