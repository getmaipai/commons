# ruff: noqa: E501
"""This computer's own Tailscale address, read locally.

The Away from home page uses it to fill the "Home address" field so nobody copies it by hand. Two sources,
both on this computer: the interface list (``ifconfig`` or ``ip -4 addr``), then the ``tailscale ip -4``
command if it is installed. Nothing here contacts Tailscale or any network. Commands run without a shell and
with a short timeout, and every failure gives ``None`` so the page can say it found nothing.
"""

from __future__ import annotations

import ipaddress
import re
import subprocess
from collections.abc import Callable

# Runner: (argv, timeout seconds) -> stdout text, or None when the command is missing, failed or timed out.
Runner = Callable[[list[str], float], "str | None"]

TIMEOUT = 2.0
_TAILNET = ipaddress.ip_network("100.64.0.0/10")
_NAME_PREFIXES = ("utun", "tailscale", "ts")
_IPV4 = re.compile(r"^\d{1,3}(?:\.\d{1,3}){3}$")
_IFCONFIG_HEADER = re.compile(r"^([A-Za-z0-9_.-]+):\s")
_IP_HEADER = re.compile(r"^\s*\d+:\s+([A-Za-z0-9_.@-]+?):?(?:\s|$)")
_INET = re.compile(r"\binet\s+(\d{1,3}(?:\.\d{1,3}){3})\b")
_MAC_APP_CLI = "/Applications/Tailscale.app/Contents/MacOS/Tailscale"
# Where the command lives when the host runs with a bare PATH (the lab host and a login job have no /usr/local/bin): the plain name, the usual install folders, then the app's own binary (which needs a desktop session).
CLI_PROGRAMS = ("tailscale", "/usr/local/bin/tailscale", "/opt/homebrew/bin/tailscale", _MAC_APP_CLI)


def in_tailnet_range(value: str) -> bool:
    """True for a plain IPv4 address inside 100.64.0.0/10 (the Tailscale range)."""
    if not isinstance(value, str) or not _IPV4.match(value):
        return False
    try:
        return ipaddress.IPv4Address(value) in _TAILNET
    except ValueError:
        return False


def parse_interfaces(text: str) -> str | None:
    """The first tailnet IPv4 on an interface named utun*, tailscale* or ts*, from ifconfig or ip output."""
    iface = ""
    for line in (text or "").splitlines():
        header = _IP_HEADER.match(line) or _IFCONFIG_HEADER.match(line)
        if header:
            iface = header.group(1).split("@")[0]
        inet = _INET.search(line)
        if inet and iface.lower().startswith(_NAME_PREFIXES) and in_tailnet_range(inet.group(1)):
            return inet.group(1)
    return None


def run_command(argv: list[str], timeout: float = TIMEOUT) -> str | None:
    """Run one local command with no shell. A missing program, a timeout or a failure gives None."""
    try:
        done = subprocess.run(argv, capture_output=True, text=True, timeout=timeout, shell=False, stdin=subprocess.DEVNULL, check=False)
    except (OSError, subprocess.SubprocessError, ValueError):
        return None
    return done.stdout if done.returncode == 0 else None


def _safe(run: Runner, argv: list[str]) -> str | None:
    try:
        return run(argv, TIMEOUT)
    except Exception:
        return None


def host_tailnet_address(runner: Runner | None = None) -> str | None:
    """This computer's Tailscale IPv4 address, or None when it has none. Reads local state only."""
    run = runner or run_command
    for argv in (["ifconfig"], ["ip", "-4", "addr"]):
        found = parse_interfaces(_safe(run, argv) or "")
        if found:
            return found
    for program in CLI_PROGRAMS:
        for token in (_safe(run, [program, "ip", "-4"]) or "").split():
            if in_tailnet_range(token.strip()):
                return token.strip()
    return None
