"""A light link watchdog: check the gateway and the brain computer, log each result, recover the network if the gateway stays gone.

Every tick it pings the default gateway and, when a brain address is set, the brain computer, and logs one line. If the gateway
stays unreachable for ``fail_s`` it runs the bot's reconnect command. If it is still unreachable ``fail_s`` after that and a
fallback network is named, it runs the bot's fallback command. After any action it waits ``cooldown_s`` before another, and it
stands down (and logs it) as soon as the gateway answers again. It never scans, roams or changes access points on its own: only
the two commands the bot hands in. ``dry`` logs the actions and runs nothing.

The commands are the bot's seam (``reconnect_argv`` and ``fallback_argv``): a Linux bot passes its network manager's commands, a
bot with no such commands does not use this module. Time, ping, command and log are injected so tests run it with a fake clock.
"""

from __future__ import annotations

import subprocess
import time
from collections.abc import Callable, Sequence


def default_gateway() -> str:
    try:
        out = subprocess.run(["ip", "route", "show", "default"], capture_output=True, text=True, timeout=5).stdout.split()
        return out[out.index("via") + 1] if "via" in out else ""
    except (OSError, ValueError, subprocess.TimeoutExpired):
        return ""


def ping_ok(address: str, timeout_s: int = 2) -> bool | None:
    if not address:
        return None
    try:
        return (
            subprocess.run(["ping", "-c", "1", "-W", str(timeout_s), address], capture_output=True, timeout=timeout_s + 3).returncode == 0
        )
    except (OSError, subprocess.TimeoutExpired):
        return False


def run_command(argv: Sequence[str]) -> int:
    try:
        return subprocess.run(list(argv), capture_output=True, text=True, timeout=60).returncode
    except (OSError, subprocess.TimeoutExpired):
        return 1


class LinkWatchdog:
    """The state machine."""

    def __init__(
        self,
        *,
        reconnect_argv: Sequence[str],
        fallback_argv: Callable[[str], Sequence[str]],
        clock: Callable[[], float] = time.monotonic,
        ping: Callable[[str], bool | None] = ping_ok,
        gateway: Callable[[], str] = default_gateway,
        run: Callable[[Sequence[str]], int] = run_command,
        log: Callable[[str], object] = print,
        brain: str = "",
        brain_source: Callable[[], str] | None = None,
        fallback: str = "",
        fallback_setting: str = "fallback network",
        fail_s: float = 120.0,
        cooldown_s: float = 600.0,
        dry: bool = False,
    ) -> None:
        self.clock, self.ping, self.gateway, self.run, self.log = clock, ping, gateway, run, log
        self.reconnect_argv, self.fallback_argv = list(reconnect_argv), fallback_argv
        self.brain, self.brain_source, self.fallback, self.fallback_setting = brain, brain_source, fallback, fallback_setting
        self.fail_s, self.cooldown_s, self.dry = fail_s, cooldown_s, dry
        self.down_since: float | None = None  # when the gateway first failed in this outage
        self.stage = 0  # 0 none, 1 reconnect done, 2 fallback done
        self.last_action_at: float | None = None

    def _act(self, label: str, argv: Sequence[str]) -> None:
        self.last_action_at = self.clock()
        self.log(f"link action: {label}: {' '.join(argv)}" + (" (dry run)" if self.dry else ""))
        rc = 0 if self.dry else self.run(argv)
        self.log(f"link action {label} finished (exit {rc})")

    def tick(self) -> None:
        now = self.clock()
        gw = self.gateway()
        gw_ok = self.ping(gw)
        brain = (self.brain_source() if self.brain_source else self.brain).strip()
        brain_ok = self.ping(brain) if brain else None
        self.log(
            f"link gateway={gw or 'none'}:{'ok' if gw_ok else 'DOWN'} brain={'n/a' if brain_ok is None else ('ok' if brain_ok else 'DOWN')}"
        )
        if gw_ok:
            if self.down_since is not None:
                self.log(f"link recovered after {now - self.down_since:.0f} s; standing down")
            self.down_since, self.stage = None, 0
            return
        if self.down_since is None:
            self.down_since = now
        down_for = now - self.down_since
        cooling = self.last_action_at is not None and now - self.last_action_at < self.cooldown_s
        if self.stage == 0 and down_for >= self.fail_s and not cooling:
            self.stage = 1
            self._act("reconnect", self.reconnect_argv)
        elif self.stage == 1 and down_for >= 2 * self.fail_s:
            self.stage = 2
            if not self.fallback:
                self.log(f"link still down; no {self.fallback_setting} is set, so no further action")
            else:
                self._act("fallback", self.fallback_argv(self.fallback))
