"""One attention scorer, with the five modes as values (PERCEPT-40).

The vocabulary in ``spec/vocab/attention-modes.json`` names what each mode
looks for and where it rests; this module turns those words into numbers so a
manifest persona block, a robot's runtime and a written-chat surface all pick
the same target. ``MODES`` is copied from the vocabulary verbatim, so drift
between the two fails a test instead of shipping quietly.

Every candidate carries a first value decided by what it is doing right now.
A candidate that stays the same fades toward a floor over about 15 seconds; a
change (something new arriving, moving more, a new sound) raises it again. The
scorer holds one target for a minimum look, switches only when another beats it
by a margin, and lets someone addressing the robot win at once.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

# First values, before any fading has touched them.
START_ADDRESSING = 1.0  # someone talking to the robot wins everything
START_MOVING_MAX = 0.8  # a person or pet at full movement
START_STILL = 0.4  # a person or pet sitting still
START_SHARED_LOOK = 0.55  # a look someone holds toward something: above a still face, below a moving one
START_PLAYING_SCREEN = 0.6  # a screen that is playing something
START_SOUND = 0.3  # a direction a sound came from
# Movement scales between these two, so a slow walk reads below a still person.
MOVING_FLOOR_VALUE = START_STILL

# Floors an unchanged candidate fades down to over FADE_SPAN_S.
FLOOR_BODY = 0.12  # people and pets fade well below a playing screen
FLOOR_SCREEN = 0.5  # a playing screen fades only a little
FLOOR_SOUND = 0.05

FADE_SPAN_S = 15.0  # how long sameness takes to reach the floor
SWITCH_MARGIN = 0.1  # a new target must beat the current one by this much
MIN_LOOK_S = 2.0  # every target gets at least this long before it can lose

# Change raises interest. Gains are added on top of whatever the candidate had.
GAIN_PER_MOVEMENT = 0.25  # times the increase in the movement reading
GAIN_NEW_SOUND = 0.35
GAIN_START_PLAYING = 0.2
GAIN_ADDRESSED = 0.5
FORGET_AFTER_S = 60.0  # a candidate gone this long starts fresh

Kind = Literal["person", "pet", "screen", "sound", "shared_look"]

MODES: dict[str, dict[str, object]] = {
    "company": {"looks_for": ["people", "pets", "screens"], "fades": "quickly", "rests_on": "person"},
    "watch": {
        "looks_for": ["large_movement", "zones", "people_arriving"],
        "fades": "not_for_people",
        "rests_on": "home_view",
    },
    "viewing": {"looks_for": ["screen"], "fades": "no", "rests_on": "screen"},
    "find": {"looks_for": ["named_thing"], "fades": "not_used", "rests_on": "home"},
    "quiet": {"looks_for": ["sound_direction"], "fades": "not_used", "rests_on": "center"},
}


@dataclass
class Candidate:
    """One thing in the room the robot could look at."""

    id: str
    kind: Kind
    moving: float = 0.0
    sound: bool = False
    playing: bool = False
    addressing_me: bool = False


@dataclass
class _Memory:
    """What the scorer remembers about one candidate between ticks."""

    score: float
    seen_at: float
    moving: float
    sound: bool
    playing: bool
    addressed: bool


class InterestScorer:
    """Score candidates and name the one to look at, mode by mode."""

    def __init__(self, mode: str = "company") -> None:
        if mode not in MODES:
            known = ", ".join(sorted(MODES))
            raise ValueError(f"unknown attention mode {mode!r}; expected one of: {known}")
        self.mode = mode
        self._memory: dict[str, _Memory] = {}
        self._target: str | None = None
        self._held_since: float | None = None

    def step(self, now: float, candidates) -> str | None:
        """Feed one tick of candidates and return the id to look at, or None."""
        scored = [(cand, self._score(cand, now)) for cand in candidates]
        eligible = [(cand, score) for cand, score in scored if self._follows(cand)]
        if not eligible:
            self._target = None
            self._held_since = None
            return None

        self._memory = {k: m for k, m in self._memory.items() if now - m.seen_at <= FORGET_AFTER_S}
        # Being spoken to wins whatever anything else has scored.
        spoken = [pair for pair in eligible if pair[0].addressing_me]
        best = max(spoken or eligible, key=lambda pair: pair[1])
        best_cand, best_score = best
        current = self._current(eligible)
        if current is None:
            self._hold(best_cand.id, now)
            return best_cand.id
        current_id, current_score = current
        if current_id == best_cand.id:
            return current_id
        if best_cand.addressing_me:
            self._hold(best_cand.id, now)
            return best_cand.id
        held_long_enough = self._held_since is None or now - self._held_since >= MIN_LOOK_S
        if held_long_enough and best_score > current_score + SWITCH_MARGIN:
            self._hold(best_cand.id, now)
        return current_id

    def _score(self, cand: Candidate, now: float) -> float:
        mem = self._memory.get(cand.id)
        if mem is None:
            score = self._first_value(cand)
        else:
            elapsed = max(0.0, now - mem.seen_at)
            # "not_for_people": watch holds people as long as they stay in frame.
            # "no": viewing keeps resting on the screen without drifting away from it.
            held = (self.mode == "watch" and cand.kind in ("person", "pet")) or (self.mode == "viewing" and cand.kind == "screen")
            if held:
                score = mem.score
            else:
                score = self._fade(mem.score, self._floor(cand), elapsed)
            score += self._change_gain(cand, mem)
        self._memory[cand.id] = _Memory(
            score=score,
            seen_at=now,
            moving=cand.moving,
            sound=cand.sound,
            playing=cand.playing,
            addressed=cand.addressing_me,
        )
        return score

    def _first_value(self, cand: Candidate) -> float:
        if cand.addressing_me:
            return max(START_ADDRESSING, self._base_value(cand))
        return self._base_value(cand)

    @staticmethod
    def _base_value(cand: Candidate) -> float:
        if cand.kind == "screen":
            return START_PLAYING_SCREEN if cand.playing else START_SOUND
        if cand.kind == "sound":
            return START_SOUND
        if cand.kind == "shared_look":
            return START_SHARED_LOOK
        if cand.moving > 0.0:
            span = START_MOVING_MAX - MOVING_FLOOR_VALUE
            return MOVING_FLOOR_VALUE + span * min(1.0, max(0.0, cand.moving))
        return START_STILL

    @staticmethod
    def _floor(cand: Candidate) -> float:
        if cand.kind == "screen":
            return FLOOR_SCREEN
        if cand.kind == "sound":
            return FLOOR_SOUND
        if cand.kind == "shared_look":
            return FLOOR_BODY
        return FLOOR_BODY

    @staticmethod
    def _fade(score: float, floor: float, elapsed_s: float) -> float:
        share = min(1.0, elapsed_s / FADE_SPAN_S)
        return score + (floor - score) * share

    @staticmethod
    def _change_gain(cand: Candidate, mem: _Memory) -> float:
        gain = 0.0
        if cand.moving > mem.moving:
            gain += GAIN_PER_MOVEMENT * (cand.moving - mem.moving)
        if cand.sound and not mem.sound:
            gain += GAIN_NEW_SOUND
        if cand.playing and not mem.playing:
            gain += GAIN_START_PLAYING
        if cand.addressing_me and not mem.addressed:
            gain += GAIN_ADDRESSED
        return gain

    def _follows(self, cand: Candidate) -> bool:
        if self.mode == "company":
            return cand.kind in ("person", "pet", "screen", "shared_look")
        if self.mode == "watch":
            return cand.kind in ("person", "pet", "sound", "shared_look")
        if self.mode == "viewing":
            return cand.kind == "screen"
        if self.mode == "quiet":
            return cand.kind == "sound" or cand.sound
        if self.mode == "find":
            return True  # the caller marks what to find; keep it simple: highest score
        return True

    def _current(self, eligible):
        """The target we are holding now, if it is still one of the candidates."""
        if self._target is None:
            return None
        for cand, score in eligible:
            if cand.id == self._target:
                return cand.id, score
        return None

    def _hold(self, target_id: str, now: float) -> None:
        if self._target != target_id:
            self._target = target_id
            self._held_since = now
