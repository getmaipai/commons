"""WAKE-FIRST (owner rule, 2026-12-24): a bot never speaks asleep.

Commons defines the behavior (capability ``wake_first``); a bot supplies only the seams ``asleep()``, ``wake()`` and ``tucked()``.
``speak`` is the one gate in a bot's speech path. Anything that needs the bot to talk (an alert, a proactive line, an announce,
a reminder) goes through it: if the body is asleep it wakes first, confirms it is awake, then speaks. A wake that fails or never
confirms means no speech and the result ``refused:wake_failed``. Quiet hours and the child and teen gates are decided in Home,
before this: they decide whether to speak, this only decides that speaking implies awake. The one exception is ``tucked``
(carried or fallen): no wake motion, speech only, so the body cannot tip over or strain a servo.
"""

from __future__ import annotations

import time
from collections.abc import Callable

POLL_S = 0.25


def speak(
    say: Callable[[], bool],
    *,
    asleep: Callable[[], bool],
    wake: Callable[[], object],
    tucked: Callable[[], bool] = lambda: False,
    wait_s: float = 12.0,
    sleep: Callable[[float], object] = time.sleep,
    clock: Callable[[], float] = time.monotonic,
    log: Callable[[str], object] = print,
) -> str:
    """Wake if asleep, confirm awake, then ``say()``. Returns ``"said"``, ``"refused:wake_failed"`` or ``"refused:busy"``."""
    try:
        carried = bool(tucked())
    except Exception:
        carried = True  # unsure: the safe answer is never to move
    if asleep() and not carried:
        try:
            wake()
        except Exception as exc:
            log(f"wake before speech failed: {exc}")
            return "refused:wake_failed"
        end = clock() + wait_s
        while asleep():
            if clock() >= end:
                log(f"the body did not wake within {wait_s:g} s: not speaking")
                return "refused:wake_failed"
            sleep(POLL_S)
    return "said" if say() else "refused:busy"
