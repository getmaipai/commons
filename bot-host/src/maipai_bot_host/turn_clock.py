"""What a bot does while it waits for Home's first words, the same on every bot.

A slow or overloaded Home must never leave a bot looking frozen (2026-12-22: three robot turns waited 12 to 74 s with no sign of life).
The clock starts when Home says it is thinking. While no sound has come it asks the body for a thinking motion at fixed times, then ends
the turn quietly: the body relaxes and listens again. It never speaks; a spoken line is the owner's choice and belongs to the body.
It also records how long each wait took, so a slow Home can be read from the bot with no access to the hub. Nothing here holds words.

A body supplies two things: ``think(n)`` (a small motion, n = 1, 2, ...) and ``give_up()`` (relax, listen again). Call ``tick()`` from
any loop that runs at least every half second.
"""

from __future__ import annotations

import time
from collections.abc import Callable
from dataclasses import dataclass

#: Seconds after Home starts thinking at which the thinking motion runs, by the load grade Home reports.
THINK_AT_S: dict[str, tuple[float, ...]] = {
    "ready": (2.0, 8.0),
    "busy": (1.0, 5.0),
    "overloaded": (1.0, 4.0),
}
#: Seconds after which the bot ends the turn quietly. Home's own limits are longer, so a late answer still plays.
GIVE_UP_S = 25.0
GRADES = tuple(THINK_AT_S)


@dataclass(frozen=True)
class Wait:
    """One finished wait. Times are seconds since Home said it was thinking; ``first_sound_s`` is None when no sound came."""

    first_sound_s: float | None
    total_s: float
    thought: int
    gave_up: bool
    grade: str


class TurnClock:
    def __init__(
        self,
        think: Callable[[int], None],
        give_up: Callable[[], None],
        log: Callable[[Wait], None] | None = None,
        grade: str = "ready",
        clock: Callable[[], float] = time.monotonic,
        give_up_s: float = GIVE_UP_S,
    ) -> None:
        self._think, self._give_up, self._log = think, give_up, log
        self._clock = clock
        self._give_up_s = give_up_s
        self.grade = grade if grade in THINK_AT_S else "ready"
        self._started: float | None = None
        self._thought = 0
        self._gave_up = False
        self._first_sound: float | None = None

    @property
    def waiting(self) -> bool:
        return self._started is not None

    def set_grade(self, grade: str) -> None:
        """The load grade Home reports; an unknown word keeps the last one."""
        if grade in THINK_AT_S:
            self.grade = grade

    def start(self, now: float | None = None) -> None:
        """Home says it is thinking. A second call while waiting changes nothing."""
        if self._started is None:
            self._started = self._clock() if now is None else now
            self._thought = 0
            self._gave_up = False
            self._first_sound = None

    def first_sound(self, now: float | None = None) -> None:
        """The answer's audio began. The wait is over, whatever the clock had done."""
        if self._started is not None and self._first_sound is None:
            self._first_sound = (self._clock() if now is None else now) - self._started
        self.end(now)

    def end(self, now: float | None = None) -> None:
        """The turn is over (listening again, the link closed). Records the wait once."""
        if self._started is None:
            return
        at = self._clock() if now is None else now
        wait = Wait(self._first_sound, at - self._started, self._thought, self._gave_up, self.grade)
        self._started = None
        if self._log is not None:
            try:
                self._log(wait)
            except Exception:  # a log that fails never stops a turn
                pass

    def tick(self, now: float | None = None) -> None:
        if self._started is None or self._gave_up:
            return
        elapsed = (self._clock() if now is None else now) - self._started
        times = THINK_AT_S[self.grade]
        while self._thought < len(times) and elapsed >= times[self._thought] and elapsed < self._give_up_s:
            self._thought += 1
            self._run(self._think, self._thought)
        if elapsed >= self._give_up_s:
            self._gave_up = True
            self._run(self._give_up)

    @staticmethod
    def _run(action: Callable[..., None], *args: int) -> None:
        try:
            action(*args)
        except Exception:  # a body that fails to move never stops the clock
            pass
