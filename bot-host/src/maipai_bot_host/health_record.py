"""A compact, measured health record for the dashboard and companion facts."""

from __future__ import annotations

import logging
import math
import time
from collections.abc import Mapping
from datetime import UTC, datetime
from typing import Any

from maipai_bot_host import capabilities, power_panel, seams
from maipai_bot_host.linux_health import TEMP_FAILED_C, TEMP_WARN_C

log = logging.getLogger(__name__)
STALE_AFTER_S = 120.0


def _state(value: Any) -> str:
    return value if value in ("ok", "warn", "failed", "unknown") else "unknown"


def _number(value: Any, maximum: float = 100.0) -> float | None:
    if isinstance(value, bool) or not isinstance(value, int | float) or not math.isfinite(value) or not 0 <= value <= maximum:
        return None
    return float(value)


def record(now: float | None = None) -> dict[str, Any]:
    now = time.time() if now is None else now
    raw = None
    try:
        raw = seams.health_source() if seams.health_source else None
    except Exception:
        log.warning("Could not read robot health. Check the robot's health reader.", exc_info=True)
    fresh = isinstance(raw, Mapping)
    result: dict[str, Any] = {"state": "unknown", "power": {"state": "unknown"}, "temperatures": [], "checks": []}
    try:
        result["power"] = power_panel.reading(now=now) if capabilities.supports("power") else {"state": "unknown"}
    except Exception:
        pass
    source_checks: list[dict[str, Any]] = []
    if fresh:
        for check in raw.get("checks", ()):
            if isinstance(check, Mapping) and isinstance(check.get("name"), str):
                source_checks.append(
                    {
                        "name": check["name"],
                        "state": _state(check.get("state")),
                        "message": str(check.get("message", "")),
                        "advice": str(check.get("advice", "")),
                    }
                )
        try:
            at = raw.get("updated_at")
            if at is not None:
                epoch = power_panel._epoch(at)
                if epoch is None or now - epoch > STALE_AFTER_S:
                    fresh = False
                else:
                    result["updated_at"] = datetime.fromtimestamp(epoch, UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
            if fresh:
                temps = []
                for item in raw.get("temperatures", ()):
                    if not isinstance(item, Mapping) or not isinstance(item.get("name"), str):
                        continue
                    celsius = item.get("celsius")
                    if isinstance(celsius, bool) or not isinstance(celsius, int | float) or not math.isfinite(celsius):
                        continue
                    temp_state = "failed" if celsius >= TEMP_FAILED_C else "warn" if celsius >= TEMP_WARN_C else "ok"
                    temps.append({"name": item["name"], "celsius": float(celsius), "state": temp_state})
                result["temperatures"] = temps
                fan = raw.get("fan")
                if isinstance(fan, Mapping):
                    value = {"state": _state(fan.get("state"))}
                    for key, top in (("rpm", 1e7), ("percent", 100)):
                        number = _number(fan.get(key), top)
                        if number is not None:
                            value[key] = number
                    result["fan"] = value
                for key in ("cpu_percent", "memory_percent", "disk_percent"):
                    number = _number(raw.get(key))
                    if number is not None:
                        result[key] = number
        except Exception:
            log.warning("Could not use the robot health reading. Check its field values.", exc_info=True)
    if seams.robot_health is not None:
        try:
            checks, _events = seams.robot_health()
            for check in checks:
                if isinstance(check, Mapping) and isinstance(check.get("name"), str):
                    result["checks"].append(
                        {
                            "name": check["name"],
                            "state": _state(check.get("state")),
                            "message": str(check.get("message", "")),
                            "advice": str(check.get("advice", "")),
                        }
                    )
        except Exception:
            log.warning("Could not read the robot checks. Check that the robot is on and can be reached.", exc_info=True)
            result["checks"].append(
                {
                    "name": "Robot",
                    "state": "unknown",
                    "message": "Could not read the robot's health.",
                    "advice": "Check that the robot is on and can be reached.",
                }
            )
    result["checks"] = (
        [*source_checks, *result["checks"]] if fresh else [{**check, "state": "unknown"} for check in source_checks] + result["checks"]
    )
    if not fresh:
        result.pop("updated_at", None)
        result.pop("fan", None)
        for key in ("cpu_percent", "memory_percent", "disk_percent"):
            result.pop(key, None)
        result["temperatures"] = []
    states = [
        *(t["state"] for t in result["temperatures"]),
        *([result["fan"]["state"]] if "fan" in result else []),
        *(c["state"] for c in result["checks"]),
    ]
    non_power_unknown = (
        any(t["state"] == "unknown" for t in result["temperatures"])
        or ("fan" in result and result["fan"]["state"] == "unknown")
        or any(c["state"] == "unknown" for c in result["checks"])
    )
    power_state = result["power"].get("state", "unknown")
    if capabilities.supports("power") and seams.power_source is not None:
        states.append(power_state)
    measured = (capabilities.supports("power") and seams.power_source is not None and result["power"].get("state") != "unknown") or bool(
        result["temperatures"]
        or "fan" in result
        or any(k in result for k in ("cpu_percent", "memory_percent", "disk_percent"))
        or result["checks"]
    )
    silent = seams.health_source is not None and not fresh
    if not measured:
        result["state"] = "unknown"
    elif "failed" in states:
        result["state"] = "failed"
    elif "warn" in states:
        result["state"] = "warn"
    elif silent or (power_state == "unknown" and capabilities.supports("power") and seams.power_source is not None) or non_power_unknown:
        result["state"] = "unknown"
    else:
        result["state"] = "ok"
    return result


def facts(value: Mapping[str, Any]) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    power = value.get("power", {"state": "unknown"})
    fact: dict[str, Any] = {"topic": "power", "state": power.get("state", "unknown")}
    if "battery_level" in power:
        fact["battery_percent"] = round(power["battery_level"] * 100)
    for key, target in (("minutes_left", "minutes_left"), ("estimated", "estimate")):
        if key in power:
            fact[target] = power[key]
    out.append(fact)
    for temp in value.get("temperatures", []):
        out.append({"topic": "temperature", **temp})
    fan = value.get("fan", {"state": "unknown"})
    out.append({"topic": "fan", **fan, "state": fan.get("state", "unknown")})
    for key in ("cpu_percent", "memory_percent", "disk_percent"):
        if key in value:
            out.append({"topic": key.removesuffix("_percent"), "percent": value[key]})
    for check in value.get("checks", []):
        out.append(
            {
                "topic": "part",
                "name": check["name"],
                "state": check["state"],
                "reason": check.get("message", ""),
                "advice": check.get("advice", ""),
            }
        )
    out.append({"topic": "overall", "state": value.get("state", "unknown")})
    return out


_PANEL = """<section id="resources" hidden>
<style>
#resources { margin: 0 0 24px; padding: 14px 18px; border-radius: 16px; background: var(--grp); }
#resources h2 { font-size: 20px; margin: 0 0 10px; }
#resources ul { margin: 0; padding-left: 20px; }
#resources .warn { color: var(--mut); }
#resources .failed { color: var(--bad); }
</style>
<h2>Health</h2><ul id="resources-list"></ul>
<script>
(function () {
  var box = document.getElementById("resources"), list = document.getElementById("resources-list");
  var labels = {ok: "OK", warn: "Needs attention", failed: "Problem", unknown: "Not known"};
  function add(label, state, reason, advice) {
    var li = document.createElement("li"); li.className = state;
    li.textContent = label + (reason ? ": " + reason : "") + (advice ? " " + advice : ""); list.append(li);
  }
  function part(name, state, reason, advice) {
    add(name, state, (labels[state] || labels.unknown) + (reason ? ". " + reason : ""), advice);
  }
  function show(r) {
    list.replaceChildren(); add(labels[r.state] || labels.unknown, r.state, "", "");
    (r.temperatures || []).forEach(function (t) { part(t.name, t.state, t.celsius + " °C", ""); });
    if (r.fan) {
      var fanText = (r.fan.rpm != null ? r.fan.rpm + " rpm" : "") + (r.fan.percent != null ? " " + r.fan.percent + "%" : "");
      part("Fan", r.fan.state, fanText.trim(), "");
    }
    ["cpu_percent", "memory_percent", "disk_percent"].forEach(function (k) {
      if (typeof r[k] === "number") add(k.replace("_percent", "").toUpperCase(), "ok", r[k] + "%", "");
    });
    (r.checks || []).forEach(function (c) { part(c.name, c.state, c.message, c.advice); }); box.hidden = false;
  }
  function refresh() {
    fetch("/api/resources").then(function (r) { return r.ok ? r.json() : {}; }).then(show).catch(function () { show({}); });
  }
  refresh();
  setInterval(refresh, 30000);
})();
</script></section>"""


def panel() -> str:
    return capabilities.when_supported("health_panel", _PANEL)
