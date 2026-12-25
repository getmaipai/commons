"""The earcon rules every bot with short sounds follows (capability ``earcons``): which cue may sound when, and how often.

Owner rules: every sound follows the volume setting; quiet hours and the sensor night silence everything except safety and privacy
cues; nothing sounds for things that happen constantly. A host-initiated cue sounds only when a person must notice it or it just
changed because of them, never for something the bot chose to do by itself.

The bot supplies its own sound list and the sets below (``EarconRules``) and the sound itself; the rules are here, once:
``refusal`` says why a cue may not sound now (or None), and ``ChimeGate`` holds the allowed list, the least gap between two
chimes of one cue and the daily cap.
"""

from __future__ import annotations

import threading
import time
from collections.abc import Callable, Mapping
from dataclasses import dataclass, field

DAY_S = 24 * 3600.0
GAP_S = 60.0  # the least time between two chimes of one cue, however often the event flaps
DAILY_CAP = 20  # chimes of one cue in 24 hours


@dataclass(frozen=True)
class EarconRules:
    earcons: tuple[str, ...]  # every sound the bot has
    night_ok: frozenset[str]  # cues that may sound at night
    safety: frozenset[str]  # cues that survive "sounds off" (a picture, the urgent setup cue)
    chime_allowed: frozenset[str]  # cues the host may start by itself
    urgent_cue: str = "needs_you"  # this cue, when urgent, passes "sounds off" and the night
    gap_s: float = GAP_S
    gap_by_cue: Mapping[str, float] = field(default_factory=dict)
    daily_cap: int = DAILY_CAP
    daily_cap_by_cue: Mapping[str, int] = field(default_factory=dict)


def refusal(
    rules: EarconRules,
    name: str,
    *,
    muted: bool,
    enabled: bool,
    night: bool,
    night_allowed: bool,
    urgent: bool = False,
    test: bool = False,
) -> str | None:
    """The word for why the cue may not sound now (unknown_sound, muted, disabled, night), or None.

    ``muted`` is the hard mute or quiet hours; ``enabled`` the owner's "event sounds on"; ``night`` the sensor's night;
    ``night_allowed`` the owner's "sounds at night too". A sound test bypasses everything but the hard mute."""
    if name not in rules.earcons:
        return "unknown_sound"
    if muted:
        return "muted"
    if test:
        return None
    urgent_pass = name == rules.urgent_cue and urgent
    if not enabled and name not in rules.safety and not urgent_pass:
        return "disabled"
    if night and not night_allowed and name not in rules.night_ok and not urgent_pass:
        return "night"
    return None


class ChimeGate:
    """The one chime gate: the cue is on the allowed list, has not sounded within its minimum gap and is under its daily cap.
    A cue that passes is recorded. Thread-safe."""

    def __init__(self, rules: EarconRules, clock: Callable[[], float] = time.monotonic) -> None:
        self._rules = rules
        self._clock = clock
        self._lock = threading.Lock()
        self._chimed: dict[str, list[float]] = {}

    def check(self, name: str) -> str | None:
        """None when the cue may sound (and records it), else not_allowed, rate_limited or daily_cap."""
        r = self._rules
        if name not in r.chime_allowed:
            return "not_allowed"
        now = self._clock()
        with self._lock:
            times = [t for t in self._chimed.get(name, []) if now - t < DAY_S]
            self._chimed[name] = times
            if times and now - times[-1] < r.gap_by_cue.get(name, r.gap_s):
                return "rate_limited"
            if len(times) >= r.daily_cap_by_cue.get(name, r.daily_cap):
                return "daily_cap"
            times.append(now)
        return None
