# ruff: noqa: E501
# Placement: host (reads this computer's own Tailscale state; no network call, no key)
"""The computers on this person's tailnet, read from the local ``tailscale status --json``.

The install wizard's Away step lists them so the person picks a computer by name and never types an address. Only local commands run, with no shell and a short
timeout (the same runner as ``tailnet_address``); nothing here contacts Tailscale, and no auth key is read or written. The robot's record holds an address, because the
robot has no Tailscale DNS to look a name up with, so a name the person pastes is turned into its address here before the record is written.
"""

from __future__ import annotations

import json
from typing import Any

from maipai_bot_host.tailnet_address import CLI_PROGRAMS, Runner, in_tailnet_range, run_command

NOT_INSTALLED = "Tailscale is not installed on this computer. Install it from tailscale.com/download, sign in, then press Check again."
NOT_SIGNED_IN = "Tailscale is installed but not signed in on this computer. Open Tailscale, sign in, then press Check again."


def _name(entry: dict[str, Any]) -> str:
    return str(entry.get("DNSName") or "").rstrip(".").lower()


def _ip(entry: dict[str, Any]) -> str:
    for value in entry.get("TailscaleIPs") or []:
        if isinstance(value, str) and in_tailnet_range(value):
            return value
    return ""


def parse_status(text: str) -> dict[str, Any]:
    """``{"ok": bool, "devices": [{name, short, ip, online, self}], "reason": str}`` from the JSON of ``tailscale status --json``. This computer comes first."""
    try:
        data = json.loads(text)
    except (TypeError, ValueError):
        return {"ok": False, "devices": [], "reason": NOT_SIGNED_IN}
    if not isinstance(data, dict) or data.get("BackendState") not in (None, "Running"):
        return {"ok": False, "devices": [], "reason": NOT_SIGNED_IN}
    devices: list[dict[str, Any]] = []
    me = data.get("Self") if isinstance(data.get("Self"), dict) else None
    entries = ([(me, True)] if me else []) + [(p, False) for p in (data.get("Peer") or {}).values() if isinstance(p, dict)]
    for entry, mine in entries:
        name, ip = _name(entry), _ip(entry)
        if name and ip:
            devices.append(
                {
                    "name": name,
                    "short": str(entry.get("HostName") or name.split(".")[0]),
                    "ip": ip,
                    "online": bool(entry.get("Online", mine)),
                    "self": mine,
                }
            )
    devices[1:] = sorted(devices[1:], key=lambda d: (not d["online"], d["short"].lower()))
    return {"ok": bool(devices), "devices": devices, "reason": "" if devices else NOT_SIGNED_IN}


def devices(runner: Runner | None = None) -> dict[str, Any]:
    run = runner or run_command
    seen = False
    for program in CLI_PROGRAMS:
        try:
            out = run([program, "status", "--json"], 3.0)
        except Exception:
            out = None
        if out is not None:
            return parse_status(out)
        try:
            seen = seen or run([program, "version"], 2.0) is not None
        except Exception:
            pass
    return {"ok": False, "devices": [], "reason": NOT_SIGNED_IN if seen else NOT_INSTALLED}


def resolve(value: str, runner: Runner | None = None) -> str:
    """The address for what the person gave: an address in the tailnet range stays as it is; a computer name (full or the short name) becomes its address; anything else is ``""``."""
    value = (value or "").strip().rstrip(".").lower()
    if in_tailnet_range(value):
        return value
    for device in devices(runner)["devices"]:
        if value in (device["name"], device["short"].lower()):
            return str(device["ip"])
    return ""
