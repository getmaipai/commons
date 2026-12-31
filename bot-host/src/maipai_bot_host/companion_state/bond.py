"""How well the bot knows each person: a score in 0..1 whose gains shrink as it rises. Keyed by an opaque person id, never a name."""

from __future__ import annotations

import os
import threading

from maipai_bot_host.companion_state import store

GAIN = 0.05  # share of the remaining distance to 1 added by one good moment


class Bond:
    def __init__(self, path: str | os.PathLike[str]) -> None:
        self.path = path
        self._lock = threading.Lock()

    def score(self, person_id: str) -> float:
        return max(0.0, min(1.0, store.number(store.load(self.path).get(person_id))))

    def gain(self, person_id: str) -> float:
        with self._lock:
            scores = store.load(self.path)
            now = max(0.0, min(1.0, store.number(scores.get(person_id))))
            scores[person_id] = now + GAIN * (1.0 - now)
            store.save(self.path, scores)
        return scores[person_id]
