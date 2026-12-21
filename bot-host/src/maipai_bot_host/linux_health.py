"""Read-only robot health on Linux: one POSIX sh script prints the vitals, services, processes and log tails; ``parse`` turns the
output into checks and events for the shared health document. Standard library only."""

from __future__ import annotations

import re
from datetime import datetime, timedelta
from typing import Any

_TS = re.compile(r"^\s*(?:\d{4}-\d{2}-\d{2}[ T])?\d{1,2}:\d{2}:\d{2}(?:[.,]\d+)?\s*")
_STAMP = re.compile(r"^\s*(?:(\d{4}-\d{2}-\d{2})[ T])?(\d{1,2}:\d{2}:\d{2})")
_REDACT = [
    (re.compile(r"(?i)\b(token|key|password)=(\S+)"), r"\1=***"),
    (re.compile(r"(?i)\b(Authorization)([:=]\s*)(\S+)"), r"\1\2***"),
]
TEMP_WARN_C = 70.0
TEMP_FAILED_C = 80.0


def _when(text: str) -> datetime | None:
    try:
        return datetime.strptime(text.strip(), "%Y-%m-%d %H:%M:%S")
    except ValueError:
        return None


def _since(lines: list[str], mtime: datetime, boot: datetime) -> list[str]:
    """The lines written since ``boot``: everything after the newest line stamped before it. A stamp without a date is dated
    backwards from the file's last write, so a time later than the line after it belongs to the day before."""
    if mtime < boot:
        return []
    later = mtime
    for index in range(len(lines) - 1, -1, -1):
        match = _STAMP.match(lines[index])
        if not match:
            continue
        date, clock = match.groups()
        stamp = _when(f"{date or later.date()} {clock.zfill(8)}")
        if stamp is None:
            continue
        if not date and stamp > later + timedelta(minutes=1):
            stamp -= timedelta(days=1)
        if stamp < boot:
            return lines[index + 1 :]
        later = stamp
    return lines


def script(services: list[str], processes: dict[str, str], logs: dict[str, str]) -> str:
    """A read-only POSIX sh script: sections start with a ``::`` header, every command sends its errors to /dev/null."""
    lines = ["#!/bin/sh"]
    lines.append("echo ::boot")
    lines.append("uptime -s 2>/dev/null")
    lines.append("echo ::temp")
    lines.append("vcgencmd measure_temp 2>/dev/null")
    lines.append("echo ::throttled")
    lines.append("vcgencmd get_throttled 2>/dev/null")
    lines.append("echo ::disk")
    lines.append("df -h / | tail -1 2>/dev/null")
    lines.append("echo ::memory")
    lines.append("free -m | sed -n 2p 2>/dev/null")
    for name in services:
        lines.append(f"echo ::service {name}")
        lines.append(f"systemctl is-active {name} 2>/dev/null")
    for label, pattern in processes.items():
        lines.append(f"echo ::process {label}")
        lines.append(f"pgrep -f '{pattern}' 2>/dev/null")
    for label, path in logs.items():
        lines.append(f"echo ::log {label} {path}")
        lines.append(f"date -r {path} '+@mtime %F %T' 2>/dev/null")
        lines.append(f"tail -n 300 {path} 2>/dev/null")
    return "\n".join(lines) + "\n"


def parse(output: str) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Split script output into ``(checks, events)``. A check is ``{"name", "state", "message", "advice"}``; an event is
    ``{"source", "level", "text"}``. Missing or unreadable values give no check."""
    sections: list[tuple[list[str], list[str]]] = []
    head: list[str] = []
    body: list[str] = []
    for line in output.splitlines():
        if line.startswith("::"):
            if head:
                sections.append((head, body))
            head, body = line[2:].strip().split(), []
        else:
            body.append(line)
    if head:
        sections.append((head, body))

    checks: list[dict[str, Any]] = []
    events: list[dict[str, Any]] = []
    seen: dict[str, set[str]] = {}
    boot: datetime | None = None
    for words, body in sections:
        kind = words[0] if words else ""
        rest = words[1:]
        text = "\n".join(body).strip()
        if kind == "boot":
            boot = _when(text)
        elif kind == "temp":
            match = re.search(r"temp=(-?\d+(?:\.\d+)?)", text)
            if match:
                value = float(match.group(1))
                state = "failed" if value >= TEMP_FAILED_C else "warn" if value >= TEMP_WARN_C else "ok"
                checks.append(
                    {
                        "name": "Temperature",
                        "state": state,
                        "message": f"The robot reads {value:g} degrees Celsius.",
                        "advice": "" if state == "ok" else "Let the robot cool down before running it hard again.",
                    }
                )
        elif kind == "throttled":
            match = re.search(r"throttled=(\S+)", text)
            if match:
                state = "ok" if match.group(1) == "0x0" else "warn"
                checks.append(
                    {
                        "name": "Power",
                        "state": state,
                        "message": "The power supply is steady." if state == "ok" else f"The power supply dips ({match.group(1)}).",
                        "advice": "" if state == "ok" else "Use a stronger power supply rated for the robot.",
                    }
                )
        elif kind == "disk":
            match = re.search(r"(\d+)%", text)
            if match:
                pct = int(match.group(1))
                state = "failed" if pct >= 95 else "warn" if pct >= 85 else "ok"
                checks.append(
                    {
                        "name": "Disk space",
                        "state": state,
                        "message": f"The disk is {pct}% full.",
                        "advice": "" if state == "ok" else "Free some space on the disk.",
                    }
                )
        elif kind == "memory":
            numbers = re.findall(r"\d+", text)
            if len(numbers) >= 2:
                total, available = int(numbers[0]), int(numbers[-1])
                share = (available / total * 100) if total else 0
                state = "failed" if share < 5 else "warn" if share < 10 else "ok"
                checks.append(
                    {
                        "name": "Memory",
                        "state": state,
                        "message": f"The robot has {available} MB of memory free.",
                        "advice": "" if state == "ok" else "Close other programs so the robot keeps enough memory.",
                    }
                )
        elif kind == "service" and rest:
            name = rest[0].removesuffix(".service")
            state = "ok" if text == "active" else "failed"
            checks.append(
                {
                    "name": name,
                    "state": state,
                    "message": f"{name} is active." if state == "ok" else f"{name} is not running.",
                    "advice": "" if state == "ok" else f"Start {name} and read its log.",
                }
            )
        elif kind == "process" and rest:
            label = " ".join(rest)
            pids = [line.strip() for line in body if line.strip()]
            state = "ok" if pids else "failed"
            checks.append(
                {
                    "name": label,
                    "state": state,
                    "message": f"{label} is running." if state == "ok" else f"{label} is not running.",
                    "advice": "" if state == "ok" else f"Start {label} and read its log.",
                }
            )
        elif kind == "log" and rest:
            source = " ".join(rest[:-1]) or rest[0]
            kept = seen.setdefault(source, set())
            mtime = _when(body[0][len("@mtime ") :]) if body and body[0].startswith("@mtime ") else None
            if mtime:
                body = body[1:]
                if boot:
                    body = _since(body, mtime, boot)
            for raw in body:
                line = _TS.sub("", raw).strip()
                if not line or "pcm_read" in line:
                    continue
                low = line.lower()
                level = ""
                if any(word in low for word in ("traceback", "error", "failed", "exception")):
                    level = "error"
                elif any(word in low for word in ("warning", "could not", "not reach", "timeout")):
                    level = "warn"
                if not level:
                    continue
                key = re.sub(r"\W+", "", line).lower()
                if key in kept:
                    continue
                kept.add(key)
                for pattern, replacement in _REDACT:
                    line = pattern.sub(replacement, line)
                events.append({"source": source, "level": level, "text": line[:300]})
    tails: dict[str, list[int]] = {}
    for index, event in enumerate(events):
        tails.setdefault(event["source"], []).append(index)
    keep = {index for indexes in tails.values() for index in indexes[-15:]}
    events[:] = [event for index, event in enumerate(events) if index in keep]
    return checks, events
