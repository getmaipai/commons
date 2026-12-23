"""The robot's pulse: one small status record for its hub (spec RobotPulse), sent in full only when something changes.

A bot fills seams (power, posture, activity, place, link, health, conditions) and writes no pulse logic. ``Pulse.next()`` reads
the seams and answers with a full record on the first call, after a reconnect and whenever a field changed; with a keepalive
(``seq`` and ``ts`` only) every 30 seconds otherwise, every 60 while the battery is low; and with nothing in between. A seam
that returns None, or raises, leaves its field out: nothing is guessed. ``Pulse.last_gasp(reason)`` builds the last record
before the bot goes down. ``PulseSender`` runs it on a thread and puts each record on the hub's pulse route.
"""

from __future__ import annotations

import logging
import threading
import time
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

import requests

logger = logging.getLogger("maipai_bot_host.pulse")

PULSE_PATH = "/api/devices/me/pulse"
KEEPALIVE_S = 30.0
LOW_KEEPALIVE_S = 60.0
"""The hub calls a bot offline after this many keepalives in a row went missing."""
MISSED_KEEPALIVES = 3
"""After a send that failed, wait this long before the next try, so a hub that is away is not asked every two seconds."""
RETRY_S = 30.0
"""A hub that has no pulse route yet (an older Home) is asked again only this often."""
NO_ROUTE_RETRY_S = 600.0
LAST_GASPS = ("critical_battery", "shutting_down", "updating")
POSTURES = ("upright", "tilted", "on_side", "held", "falling")
ACTIVITIES = ("asleep", "awake", "talking", "moving")
SIGNALS = ("strong", "medium", "weak")
PATHS = ("home", "away", "other")

Seam = Callable[[], Any]


class NoPulseRoute(Exception):
    """The hub answered that it has no pulse route (404) or does not let this robot reach it (403): an older Home."""


def _nothing() -> None:
    return None


@dataclass(frozen=True)
class Seams:
    """What a body can say about itself. Each is a function with no arguments; None means "cannot tell right now".

    power: {"source": "plugged"|"battery", "level": 0..100 or "decivolts": int, "flag": "ok"|"low"|"critical"}
    posture: one of POSTURES.  activity: one of ACTIVITIES.  place: a room id from place memory, or "dock".
    link: {"signal": one of SIGNALS, "path": one of PATHS}.  health: {"state": "ok"|"warn"|"fail", "failing": [check names]}
    conditions: the motion condition names that are on.
    """

    power: Seam = _nothing
    posture: Seam = _nothing
    activity: Seam = _nothing
    place: Seam = _nothing
    link: Seam = _nothing
    health: Seam = _nothing
    conditions: Seam = _nothing


def _iso(seconds: float) -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(seconds))


def _name(value: Any) -> str | None:
    text = str(value).strip().lower().replace("-", "_").replace(" ", "_")
    return text[:40] if text and all(c.isalnum() or c == "_" for c in text) and text[0].isalnum() else None


def _power(raw: Any) -> dict[str, Any] | None:
    if not isinstance(raw, dict) or raw.get("source") not in ("plugged", "battery"):
        return None
    out: dict[str, Any] = {"source": raw["source"]}
    for key, top in (("level", 100), ("decivolts", 1000)):
        value = raw.get(key)
        if isinstance(value, (int, float)) and not isinstance(value, bool) and 0 <= value <= top:
            out[key] = int(round(value))
    if raw.get("flag") in ("ok", "low", "critical"):
        out["flag"] = raw["flag"]
    return out


def _link(raw: Any) -> dict[str, str] | None:
    if not isinstance(raw, dict):
        return None
    out = {k: raw[k] for k, allowed in (("signal", SIGNALS), ("path", PATHS)) if raw.get(k) in allowed}
    return out or None


def _health(raw: Any) -> dict[str, Any] | None:
    if not isinstance(raw, dict) or raw.get("state") not in ("ok", "warn", "fail"):
        return None
    out: dict[str, Any] = {"state": raw["state"]}
    failing = sorted({n for n in (_name(v) for v in raw.get("failing") or ()) if n})[:8]
    if failing:
        out["failing"] = failing
    return out


def _place(raw: Any) -> str | None:
    """A room id or "dock". Anything that is not a plain id (a label, coordinates) is dropped, never sent."""
    if not isinstance(raw, str):
        return None
    text = raw.strip().lower()
    ok = 0 < len(text) <= 64 and text[0].isalnum() and all(c.isalnum() or c in "_-" for c in text)
    return text if ok else None


def _conditions(raw: Any) -> list[str] | None:
    if raw is None:
        return None
    return sorted({n for n in (_name(v) for v in raw) if n})[:16]


_SHAPES: tuple[tuple[str, Callable[[Any], Any]], ...] = (
    ("power", _power),
    ("posture", lambda v: v if v in POSTURES else None),
    ("activity", lambda v: v if v in ACTIVITIES else None),
    ("place", _place),
    ("link", _link),
    ("health", _health),
    ("conditions", _conditions),
)


def _changed_key(fields: dict[str, Any]) -> tuple:
    """What counts as a change. A level or voltage that only drifts is not one: the level counts in steps of five percent and
    the voltage in steps of two tenths, so a steady battery does not send a full pulse every few seconds."""
    power = dict(fields.get("power") or {})
    if "level" in power:
        power["level"] = power["level"] // 5
    if "decivolts" in power:
        power["decivolts"] = power["decivolts"] // 2
    rest = {k: v for k, v in fields.items() if k != "power"}
    return (tuple(sorted(power.items())), repr(sorted(rest.items(), key=lambda item: item[0])))


class Pulse:
    """Builds the next record to send, or None when nothing is due."""

    def __init__(
        self,
        seams: Seams,
        *,
        version: str | None = None,
        boot_reason: str | None = None,
        clock: Callable[[], float] = time.time,
        monotonic: Callable[[], float] = time.monotonic,
    ) -> None:
        self._seams = seams
        self._version = version
        self._boot_reason = _name(boot_reason) if boot_reason else None
        self._clock = clock
        self._monotonic = monotonic
        self._started = monotonic()
        self._seq = 0
        self._sent_key: tuple | None = None
        self._sent_at: float | None = None
        self._first = True
        self._low = False

    def _read(self) -> dict[str, Any]:
        fields: dict[str, Any] = {}
        for name, shape in _SHAPES:
            try:
                value = shape(getattr(self._seams, name)())
            except Exception:
                logger.warning("pulse seam %s failed; the field is left out", name, exc_info=True)
                continue
            if value is not None:
                fields[name] = value
        return fields

    def _stamp(self) -> dict[str, Any]:
        record = {"seq": self._seq, "ts": _iso(self._clock())}
        self._seq += 1
        self._sent_at = self._monotonic()
        return record

    def _full(self, fields: dict[str, Any]) -> dict[str, Any]:
        record = self._stamp()
        record["uptime_s"] = int(self._monotonic() - self._started)
        record.update(fields)
        if self._first:
            if self._version:
                record["version"] = str(self._version)[:64]
            if self._boot_reason:
                record["boot_reason"] = self._boot_reason[:32]
            self._first = False
        self._sent_key = _changed_key(fields)
        self._low = (fields.get("power") or {}).get("flag") in ("low", "critical")
        return record

    def reconnected(self) -> None:
        """The hub lost us or we lost it: the next record is a full one with the version, whatever changed."""
        self._first = True
        self._sent_key = None

    def keepalive_s(self) -> float:
        return LOW_KEEPALIVE_S if self._low else KEEPALIVE_S

    def next(self) -> dict[str, Any] | None:
        fields = self._read()
        if self._first or self._sent_key != _changed_key(fields):
            return self._full(fields)
        if self._sent_at is None or self._monotonic() - self._sent_at >= self.keepalive_s():
            return self._stamp()
        return None

    def last_gasp(self, reason: str) -> dict[str, Any]:
        """The last record before going down: a full one that says why. The reason must be one of LAST_GASPS."""
        if reason not in LAST_GASPS:
            raise ValueError(f"Unknown last gasp reason {reason!r}. Use one of: {', '.join(LAST_GASPS)}.")
        record = self._full(self._read())
        record["last_gasp"] = reason
        return record


def poster(
    hub_credentials: Callable[[], tuple[str, str]], *, timeout: float = 5.0, session: requests.Session | None = None
) -> Callable[[dict[str, Any]], bool]:
    """A ``send`` that puts one record on the hub's pulse route with the bot's own session. True when the hub took it."""
    http = session or requests.Session()

    def send(record: dict[str, Any]) -> bool:
        cookie, base_url = hub_credentials()
        response = http.put(f"{base_url.rstrip('/')}{PULSE_PATH}", json=record, headers={"Cookie": f"session={cookie}"}, timeout=timeout)
        if response.status_code in (403, 404):
            raise NoPulseRoute(f"the hub answered HTTP {response.status_code} for the pulse route")
        return 200 <= response.status_code < 300

    return send


class PulseSender:
    """Runs a Pulse on a thread: asks it for a record every ``poll_s`` and sends what it answers.

    A send that fails (the hub is away, the session is gone) makes the next record a full one, so the hub is never left with a
    keepalive for a state it has not seen, and the next try waits ``RETRY_S``. A hub with no pulse route (``send`` raises
    ``NoPulseRoute``) is asked again after ``NO_ROUTE_RETRY_S``. ``last_gasp`` sends at once from the caller's thread, for a
    shutdown path.
    """

    def __init__(
        self,
        pulse: Pulse,
        send: Callable[[dict[str, Any]], bool],
        stop_event: threading.Event,
        *,
        poll_s: float = 2.0,
        monotonic: Callable[[], float] = time.monotonic,
    ) -> None:
        self._pulse = pulse
        self._send = send
        self._stop_event = stop_event
        self._poll_s = poll_s
        self._monotonic = monotonic
        self._lock = threading.Lock()
        self._not_before = 0.0
        self._said_no_route = False

    def tick(self) -> bool | None:
        """One round: None when nothing was due or a failed send is still waiting to be retried, else whether the hub took the record."""
        with self._lock:
            if self._monotonic() < self._not_before:
                return None
            record = self._pulse.next()
            if record is None:
                return None
            return self._deliver(record)

    def _deliver(self, record: dict[str, Any]) -> bool:
        wait = RETRY_S
        try:
            ok = bool(self._send(record))
        except NoPulseRoute:
            if not self._said_no_route:
                logger.info("the hub has no pulse route yet; trying again every ten minutes")
                self._said_no_route = True
            ok, wait = False, NO_ROUTE_RETRY_S
        except Exception:
            logger.warning("pulse could not be sent", exc_info=True)
            ok = False
        if ok:
            self._said_no_route = False
        else:
            self._pulse.reconnected()
            self._not_before = self._monotonic() + wait
        return ok

    def last_gasp(self, reason: str) -> bool:
        with self._lock:
            return self._deliver(self._pulse.last_gasp(reason))

    def run(self) -> None:
        while not self._stop_event.is_set():
            self.tick()
            self._stop_event.wait(self._poll_s)
