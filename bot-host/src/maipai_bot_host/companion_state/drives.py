"""Drives that grow while the bot is left alone, each 0..1, worked out on read from when someone last paid attention."""

from __future__ import annotations

import os
import time
from collections.abc import Callable

from maipai_bot_host.companion_state import store

HALF_S = {"boredom": 8 * 3600.0, "company": 16 * 3600.0}  # time alone until the drive is half full


class Drives:
    def __init__(self, path: str | os.PathLike[str], *, clock: Callable[[], float] = time.time) -> None:
        self.path = path
        self._clock = clock

    def attended(self) -> None:
        """Someone talked to or touched the bot."""
        store.save(self.path, {"attended_at": self._clock()})

    def read(self) -> dict[str, float]:
        at = store.number(store.load(self.path).get("attended_at"), -1.0)
        if at < 0:  # never recorded: start counting now rather than guess a long absence
            self.attended()
            at = self._clock()
        alone = max(0.0, self._clock() - at)
        return {name: 1.0 - 0.5 ** (alone / half) for name, half in HALF_S.items()}
