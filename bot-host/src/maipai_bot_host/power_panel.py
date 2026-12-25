"""The shared power section: plugged in, on battery or low, and a percentage only when a bot measures one.

A bot declares the ``power`` capability and hands in its reading with ``seams.set_power_source``. ``reading`` turns it into the record of
``spec`` ``RobotState.$defs.power``, the dashboard server serves that at ``/api/power``, and ``panel`` draws it. A reading that is missing,
broken or older than ``STALE_AFTER_S`` is ``unknown``: an old "plugged in" is worse than no answer. Nothing here raises.
"""

from __future__ import annotations

import logging
import math
import time
from collections.abc import Mapping, Sequence
from datetime import UTC, datetime
from typing import Any

from maipai_bot_host import capabilities, seams

log = logging.getLogger(__name__)

CAPABILITY = "power"
ROUTE = "/api/power"
STATES = ("plugged", "battery", "low", "unknown")
STALE_AFTER_S = 120.0


def _number(value: Any, top: float) -> float | None:
    """``value`` when it is a real number from 0 to ``top``, else None."""
    if isinstance(value, bool) or not isinstance(value, int | float) or not math.isfinite(value) or not 0 <= value <= top:
        return None
    return float(value)


def _epoch(value: Any) -> float | None:
    """Epoch seconds from a number or an ISO 8601 string that names its zone."""
    if isinstance(value, str):
        try:
            moment = datetime.fromisoformat(value)
        except ValueError:
            return None
        return moment.timestamp() if moment.tzinfo else None
    return _number(value, 1e11)


def reading(now: float | None = None) -> dict[str, Any]:
    """The bot's power record, from the bot's power seam. Only what was measured is in it."""
    try:
        raw = seams.power_source() if seams.power_source else None
    except Exception:  # the bot's reader is outside this package: whatever it raises, the answer is "unknown"
        log.warning("Could not read the robot's power. Check the robot's own log for the power reader.", exc_info=True)
        raw = None
    return reading_from(raw, now, seams.power_curve)


def reading_from(
    raw: Any, now: float | None = None, curve: Sequence[Sequence[float]] | None = None, stale_s: float = STALE_AFTER_S
) -> dict[str, Any]:
    """The one power record (``spec`` ``RobotState.$defs.power``) from a bot's raw reading; pure, so a bot with no seams can call it.

    ``curve`` is ``(volts, minutes_left, battery_level)`` points, highest volts first, or ``(volts, minutes_left)`` points for a body
    with no percentage (then ``battery_level`` is never invented). A reading older than ``stale_s`` is ``unknown``.
    """
    if not isinstance(raw, Mapping) or raw.get("state") not in STATES:
        return {"state": "unknown"}
    record: dict[str, Any] = {"state": raw["state"]}
    at = _epoch(raw.get("updated_at"))
    if at is not None:
        record["updated_at"] = datetime.fromtimestamp(at, UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
        if (time.time() if now is None else now) - at > stale_s:
            return {**record, "state": "unknown"}
    for name, top in (("volts", 1000.0), ("battery_level", 1.0), ("warn_volts", 1000.0), ("urgent_volts", 1000.0)):
        value = _number(raw.get(name), top)
        if value is not None:
            record[name] = value
    minutes = _number(raw.get("minutes_left"), 1e9)
    if minutes is not None:
        record["minutes_left"] = minutes
    if record["state"] in ("battery", "low") and "volts" in record and "battery_level" not in record and curve:
        try:
            points = sorted((tuple(float(x) for x in point) for point in curve), reverse=True)
            with_level = all(len(point) == 3 for point in points)
            volts = record["volts"]
            floor = volts > points[0][0]
            if volts >= points[0][0]:
                found = points[0][1:]
            elif volts <= points[-1][0]:
                found = points[-1][1:]
            else:
                found = points[-1][1:]
                for upper, lower in zip(points, points[1:]):
                    if upper[0] >= volts >= lower[0]:
                        ratio = (volts - lower[0]) / (upper[0] - lower[0])
                        found = tuple(lo + ratio * (up - lo) for up, lo in zip(upper[1:], lower[1:]))
                        break
            record["minutes_left"] = round(found[0])
            if with_level:
                record["battery_level"] = found[1]
            record["estimated"] = True
            if floor:
                record["minutes_left_is_floor"] = True
        except (TypeError, ValueError, IndexError, ZeroDivisionError):
            pass
    return record


_PANEL = """<section id="power" hidden>
<style>
#power { display: flex; align-items: center; gap: 12px; margin: 0 0 24px; padding: 14px 18px; border-radius: 16px; background: var(--grp); }
#power h2 { font-size: 20px; margin: 0; }
#power-state.low { color: var(--bad); font-weight: bold; }
#power-level { margin-left: auto; color: var(--mut); }
</style>
<h2>Power</h2>
<span id="power-state"></span>
<span id="power-level"></span>
<script>
(function () {
  var el = function (id) { return document.getElementById(id); };
  var words = { plugged: "Plugged in", battery: "On battery", low: "Battery low", unknown: "Power unknown" };

  function show(record) {
    var state = words[record.state] ? record.state : "unknown";
    el("power-state").textContent = words[state];
    el("power-state").className = state;
    var level = record.battery_level;
    el("power-level").textContent = typeof level === "number" ? Math.round(level * 100) + "%" : "";
    if (record.estimated && typeof level === "number") el("power-level").textContent = "about " + el("power-level").textContent;
    if (typeof record.minutes_left === "number") {
      el("power-level").textContent += (el("power-level").textContent ? " · " : "") + (record.minutes_left_is_floor ? "over " : "about ") +
        Math.round(record.minutes_left) + " min left" + (record.estimated ? " (estimate)" : "");
    }
    el("power").hidden = false;
  }

  function refresh() {
    fetch("/api/power").then(function (res) {
      return res.ok ? res.json() : {};
    }).then(show).catch(function () { show({}); });
  }

  refresh();
  setInterval(refresh, 10000);
})();
</script>
</section>
"""


def panel() -> str:
    """The power section for a dashboard page, empty for a bot without ``power``. Put it inside ``<main>``."""
    return capabilities.when_supported(CAPABILITY, _PANEL)
