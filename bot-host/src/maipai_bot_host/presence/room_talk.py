"""Room readings about talk, kept while the bot listens.

The numbers are room readings: how much of the window held speech, whether talk ran into the wake word, where speech came from,
and the level between words. ``RoomTalk`` keeps one flag, one level and one bearing per block, never audio or words. It holds at
most two minutes of blocks.
"""

from __future__ import annotations

import math
import statistics
from collections import deque


class RoomTalk:
    """Four running numbers about talk in the room, over a sliding window of microphone blocks."""

    def __init__(
        self,
        *,
        block_s: float = 0.08,
        window_s: float = 120.0,
        min_heard_s: float = 20.0,
        wake_look_back_s: float = 3.0,
        min_direction_s: float = 1.0,
        bin_deg: float = 30.0,
    ) -> None:
        self.block_s = block_s
        self.window_s = window_s
        self.min_heard_s = min_heard_s
        self.wake_look_back_s = wake_look_back_s
        self.min_direction_s = min_direction_s
        self.bin_deg = bin_deg
        self.reset()

    def reset(self) -> None:
        """A fresh window: nothing is known yet."""
        self._blocks: deque[tuple[bool, float, float | None]] = deque(maxlen=round(self.window_s / self.block_s))
        self._through_wake: int | None = None
        self._bearing_seen = False

    def feed(self, voiced: bool, level_dbfs: float, bearing_deg: float | None = None) -> None:
        """One microphone block: whether it held speech, its level, and where the voice came from if the array can say."""
        self._blocks.append((voiced, level_dbfs, bearing_deg))
        if bearing_deg is not None:
            self._bearing_seen = True

    def wake(self) -> None:
        """Mark whether talk ran into the wake word, from the blocks just before it."""
        wanted = round(self.wake_look_back_s / self.block_s)
        recent = list(self._blocks)[-wanted:]
        voiced = sum(1 for block in recent if block[0])
        self._through_wake = 1 if voiced * 2 >= wanted else 0

    def block(self) -> dict[str, object]:
        """The four running numbers, sent with a voice sample."""
        held = list(self._blocks)
        heard_s = len(held) * self.block_s
        if heard_s < self.min_heard_s:
            return {"talk_share": None, "talk_through_wake": self._through_wake, "directions_deg": None, "background_dbfs": None}

        voiced_blocks = [block for block in held if block[0]]
        quiet = [block[1] for block in held if not block[0]]
        talk_share = round(len(voiced_blocks) / len(held), 3)
        background_dbfs = round(min(0.0, max(-120.0, statistics.median(quiet))), 1) if quiet else None
        return {
            "talk_share": talk_share,
            "talk_through_wake": self._through_wake,
            "directions_deg": self._directions(voiced_blocks),
            "background_dbfs": background_dbfs,
        }

    def _directions(self, voiced_blocks: list[tuple[bool, float, float | None]]) -> list[float] | None:
        if not self._bearing_seen:
            return None
        around = max(1, round(360.0 / self.bin_deg))  # straight behind is one bin, whichever side of 180 it reads
        bins: dict[int, list[float]] = {}
        for _, _, bearing in voiced_blocks:
            if bearing is None:
                continue
            bins.setdefault(round(bearing / self.bin_deg) % around, []).append(bearing)
        needed = round(self.min_direction_s / self.block_s)
        grouped = [(bearings, len(bearings)) for bearings in bins.values() if len(bearings) >= needed]
        grouped.sort(key=lambda item: -item[1])
        return [_mean_bearing(bearings) for bearings, _ in grouped[:4]]


def _mean_bearing(bearings: list[float]) -> float:
    """The middle of a group of bearings, going around the circle: 178 and -178 average to 180, not 0."""
    east = sum(math.cos(math.radians(b)) for b in bearings)
    north = sum(math.sin(math.radians(b)) for b in bearings)
    return round(math.degrees(math.atan2(north, east)), 1)
