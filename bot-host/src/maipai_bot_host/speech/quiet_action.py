"""A sound the body cannot turn down by itself (the sleep sound inside a goto-to-sleep move) played at a lower volume (capability ``quiet_sound``).

The only control is the speaker volume, so the bot lowers it to ``gain`` of the normal level just before the action and puts it back
once the sound is over. ``gain`` 1.0 changes nothing, and a volume that cannot be set means the action still runs at the normal volume.
The bot supplies ``set_volume(level)`` and the action; the schedule defaults to a timer.
"""

from __future__ import annotations

import threading
from collections.abc import Callable
from typing import Any

SOUND_S = 6.0  # the sound plays at the start of a move of about 2 s plus a 2 s wait; restore after this long


def clamp_gain(value: Any) -> float:
    try:
        gain = float(value)
    except (TypeError, ValueError):
        return 0.5
    return max(0.0, min(1.0, gain))


def quiet_during(
    set_volume: Callable[[int], Any],
    volume: float,
    gain: Any,
    action: Callable[[], Any],
    schedule: Callable[[float, Callable[[], None]], Any] | None = None,
    restore_after_s: float = SOUND_S,
) -> None:
    """Lower the volume to gain x volume, run ``action`` (which starts the sound), and restore the volume later."""
    gain = clamp_gain(gain)
    if gain >= 1.0:
        action()
        return
    low: int | None = max(1, int(round(volume * gain)))
    schedule = schedule or (lambda seconds, fn: threading.Timer(seconds, fn).start())

    def restore() -> None:
        try:
            set_volume(int(volume))
        except Exception:
            pass  # the next wake sets the volume again anyway

    try:
        set_volume(low)  # type: ignore[arg-type]
    except Exception:
        low = None  # could not lower it: run at the normal volume rather than not at all
    try:
        action()
    finally:
        if low is not None:
            schedule(restore_after_s, restore)
