"""One answer to "may the head move now?", the same order of reasons for every bot.

The bot keeps its own enforcement point (the head driver's guard, a gate in front of the daemon) and
only builds ``Facts`` from its own sensors. ``decide`` says yes or no with a plain reason. The order
is the strictest one any bot had: never move, essential return to center, the unit's movement limit
(held), listening (servo noise reaches the microphone), a move already running, then the ambient
checks (a response to a person skips them), then the per-minute cap, which is the bot's own number.
A bot that has no such fact leaves it off and the matching step never fires.
"""

from __future__ import annotations

from collections.abc import MutableSequence
from dataclasses import dataclass


@dataclass(frozen=True)
class Facts:
    fallen_reason: str = ""  # why the unit must not move at all ("fallen", "on its side"), else ""
    held: bool = False  # the unit's movement limiter says no move is allowed (held or carried)
    held_reason: str = ""  # the limiter's own words; a reason alone also counts as held
    listening: bool = False
    moving: bool = False  # a head move is already running
    in_turn: bool = False  # a turn is on, so moves answer a person
    must_be_still_reason: str = ""  # power unknown or charging, night, idle level still, else ""
    busy_reason: str = ""  # "listening", "speaking", "quiet mode", else ""
    resting: bool = False


def decide(
    facts: Facts,
    source: str,
    *,
    response: bool = False,
    essential: bool = False,
    check_moving: bool = True,
    now: float,
    recent: MutableSequence[float],
    max_moves_per_min: int | None = None,
) -> tuple[bool, str]:
    """Whether ``source`` may move the head now, and why. ``recent`` is the bot's list of allowed move
    times; an allowed move is appended to it, a refused one is not. ``source`` is for the bot's log."""
    if facts.fallen_reason:
        return False, f"not upright ({facts.fallen_reason})"
    if essential:
        if facts.listening:
            return False, "not while listening (the settle waits for the turn to end)"
        return True, "return to center or hold"
    if facts.held or facts.held_reason:
        return False, f"movement limited ({facts.held_reason})" if facts.held_reason else "movement limited"
    if facts.listening:
        return False, "not while listening"
    if check_moving and facts.moving:
        return False, "a head move is already running"
    if response:
        verdict, reason = True, "answering a person"
    elif facts.must_be_still_reason:
        return False, f"must be still ({facts.must_be_still_reason})"
    elif facts.busy_reason:
        return False, f"not while {facts.busy_reason}"
    elif facts.resting:
        return False, "resting"
    else:
        verdict, reason = True, "free to move"
    if max_moves_per_min is not None:
        while recent and now - recent[0] >= 60.0:
            del recent[0]
        if len(recent) >= max_moves_per_min:
            return False, f"more than {max_moves_per_min} head moves in a minute"
        recent.append(now)
    return verdict, reason
