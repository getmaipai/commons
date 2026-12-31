"""A reply is spoken to a face, so it ends when that face does.

Home knows when a person leaves the room and keeps the conversation open anyway, which leaves the bot talking to an empty
space. This is the bot's half of stopping that. While a reply is being spoken it remembers the last moment the addressed
face was in view; once that moment is ``GRACE_S`` old and the speaker is still going, the reply ends through
``cut(fade_ms)``. The fade is longer than a talk-over cut, so the last word trails off instead of snapping.

Pure and clock-free: the caller feeds face readings, ticks it beside the speech loop, and supplies the seam that ends the
reply. Two rules keep it quiet when there is nothing to end. A reply that began with nobody in view is never cut here (a
body with no camera would otherwise silence every line it says), and one cut belongs to each reply: the face coming back
re-arms the watch for the next departure.
"""

from __future__ import annotations

import time
from collections.abc import Callable
from typing import Any

GRACE_S = 1.2  # a face missing this long counts as gone, not as a blink or a head turned aside
FADE_MS = 320  # the trail-off fade; a talk-over cut uses 120


class ListenerLeft:
    """One per body. ``cut(fade_ms)`` is the seam that ends the reply being spoken."""

    def __init__(
        self,
        *,
        cut: Callable[[int], Any] | None = None,
        clock: Callable[[], float] = time.monotonic,
        grace_s: float = GRACE_S,
        fade_ms: int = FADE_MS,
    ) -> None:
        self.cut = cut
        self.clock = clock
        self.grace_s = float(grace_s)
        self.fade_ms = int(fade_ms)
        self.last_seen: float | None = None  # when the addressed face was last in view
        self.armed = False  # a reply is running and has not been cut yet
        self.armed_at = float("-inf")  # when the reply being watched began
        self.gone = False  # the reply was ended because the face left

    def see(self, now: float, face_seen: bool) -> None:
        """One reading: is the addressed face in view at ``now``. A face coming back re-arms a reply already cut."""
        if face_seen:
            self.last_seen = now
            self.armed = True
            self.gone = False

    def speak(self, now: float) -> None:
        """A reply generation began: watch the face for as long as it is spoken."""
        self.armed = self.last_seen is not None and now - self.last_seen < self.grace_s
        self.gone = False
        self.armed_at = now

    def tick(self, now: float, speaking: bool) -> bool:
        """Call often. True on the one tick where a reply ends because its listener is gone."""
        if not self.armed or not speaking or self.last_seen is None:
            return False
        if now - max(self.last_seen, self.armed_at) < self.grace_s:
            return False
        self.armed = False
        self.gone = True
        if self.cut is not None:
            self.cut(self.fade_ms)
        return True

    def status(self) -> dict[str, Any]:
        return {"listener_gone": self.gone}
