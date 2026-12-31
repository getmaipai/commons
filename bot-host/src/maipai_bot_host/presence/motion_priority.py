"""One priority order for the head, with claims that expire.

Each move claims a rank from ``arbitration.ArbitrationPriority`` for a fixed span. While a claim is fresh, a lower rank
is refused. A claimant that stops renewing loses the head when its span ends, so a dead holder never freezes it.
Time is passed in by the caller.
"""

from __future__ import annotations

from .arbitration import ArbitrationPriority

DEFAULT_HOLD_S = 2.0  # how long one claim lasts (unmeasured starting value)


class MotionArbiter:
    def __init__(self, hold_s: float = DEFAULT_HOLD_S):
        self.hold_s = hold_s
        self._until: dict[ArbitrationPriority, float] = {}

    def claim(self, rank: ArbitrationPriority, now: float, hold_s: float = 0.0) -> None:
        """Take or renew a rank for the longer of ``hold_s`` and the default span."""
        self._until[rank] = max(self._until.get(rank, 0.0), now + max(self.hold_s, hold_s))

    def release(self, rank: ArbitrationPriority) -> None:
        self._until.pop(rank, None)

    def winner(self, now: float) -> ArbitrationPriority | None:
        """The highest priority still held, or None."""
        return min((rank for rank, until in self._until.items() if now < until), default=None)

    def blocks(self, rank: ArbitrationPriority, now: float) -> bool:
        """True while something of a higher priority holds the head."""
        winner = self.winner(now)
        return winner is not None and winner < rank
