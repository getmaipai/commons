"""The motor fault rule, the same on every bot (capability ``motor_fault``): stop moving it, and if it keeps reporting, ask for help.

A servo that latches an error ignores ``enabled`` until power-off, so there is nothing to retry: take the torque off, wait to see the
error is real, then say so, once, and again every half hour while it stays stuck. ``MotorFault`` is that rule; ``RestartBackoff`` is
the matching rule for a motor loop that stopped for good (restart it, wait longer after each try that did not hold). Pure logic: the
stop, the question to the person, the clock, the status read and the restart are injected by the body.
"""

from __future__ import annotations

import time
from collections.abc import Callable, Iterable
from typing import Any

ASK_AFTER_S = 10.0  # still reporting this long after the stop: it is stuck
RESTOP_S = 10  # a wake re-enables every motor, so the stop is applied again this often
QUIET_S = 60.0  # no report for this long: it cleared
HELP_EVERY_S = 1800  # ask again this often while it stays stuck


class MotorFault:
    """``stop(ids)`` takes the torque off those motors (None: all of them); ``ask(motors)`` tells the person.

    ``light_motors``: motors (antennas, say) that may be stopped alone when only they report; any other motor stops everything."""

    def __init__(
        self,
        stop: Callable[[list[str] | None], Any],
        ask: Callable[[list[str]], Any],
        clock: Callable[[], float] = time.monotonic,
        light_motors: Iterable[str] = (),
    ):
        self.stop, self.ask, self.clock = stop, ask, clock
        self.light_motors = tuple(light_motors)
        self._clear()

    def _clear(self) -> None:
        self.motors: list[str] = []
        self.since = self.last = self.stopped_at = 0.0
        self.asked_at: float | None = None

    @property
    def faulted(self) -> bool:
        return bool(self.motors)

    def _stop(self) -> None:
        self.stopped_at = self.clock()
        light_only = bool(self.light_motors) and all(motor in self.light_motors for motor in self.motors)
        self.stop(list(self.motors) if light_only else None)

    def seen(self, motor: str) -> None:
        """One error report from the body."""
        now = self.clock()
        new = motor not in self.motors
        if not self.motors:
            self.since = now
        self.last = now
        if new:
            self.motors.append(motor)
        if new or now - self.stopped_at >= RESTOP_S:
            self._stop()

    def tick(self) -> None:
        """Call often: asks for help when it stays stuck, forgets it once the reports stop."""
        if not self.motors:
            return
        now = self.clock()
        if now - self.last > QUIET_S:
            self._clear()
            return
        stuck = self.last - self.since >= ASK_AFTER_S
        if stuck and (self.asked_at is None or now - self.asked_at >= HELP_EVERY_S):
            self.asked_at = now
            self.ask(list(self.motors))


class RestartBackoff:
    """A motor loop that stopped for good and nothing starts again: ask the body to restart it, wait longer after each try that did not
    hold, and say what it reported. ``status()`` returns {"state": ..., "error": ...}; ``restart()`` asks the body's own supervisor."""

    FIRST_S = 5.0  # the first restart comes this soon after the loop is seen stopped
    MAX_S = 600.0  # the wait doubles after each try, up to this
    HELD_S = 120.0  # running this long: the restart held, start over with the short wait

    def __init__(
        self, status: Callable[[], Any], restart: Callable[[], Any], log: Callable[[str], Any], clock: Callable[[], float] = time.monotonic
    ):
        self.status, self.restart, self.log, self.clock = status, restart, log, clock
        self.wait = self.FIRST_S
        self.next_at: float | None = None
        self.tries = 0
        self.well_since: float | None = None

    def well(self) -> None:
        """The body answered a state read."""
        now = self.clock()
        if self.well_since is None:
            self.well_since = now
        if self.tries and now - self.well_since >= self.HELD_S:
            self.log(f"the motor loop has run for {self.HELD_S:g} s since the restart")
            self.tries, self.wait = 0, self.FIRST_S
        self.next_at = None

    def down(self) -> bool:
        """A state read failed. True when a restart was asked for."""
        now = self.clock()
        self.well_since = None
        if self.next_at is None:
            self.next_at = now + self.FIRST_S
        if now < self.next_at:
            return False
        try:
            report = self.status() or {}
        except Exception:
            self.next_at = now + self.FIRST_S  # the body's supervisor itself is away; its own service manager starts it again
            return False
        if report.get("state") != "error":
            self.next_at = now + self.FIRST_S  # starting or stopping: leave it alone
            return False
        self.tries += 1
        self.next_at = now + self.wait
        self.log(
            f"the motor loop stopped ({report.get('error') or 'no reason given'}); restarting it, try {self.tries}. "
            f"If it stops again the next try is in {self.wait:g} s."
        )
        self.wait = min(self.MAX_S, self.wait * 2)
        try:
            self.restart()
        except Exception as ex:
            self.log(f"the body did not take the restart: {ex}. Turn the robot off and on if it stays frozen.")
        return True
