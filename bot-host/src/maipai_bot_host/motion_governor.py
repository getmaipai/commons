"""The one motion governor for every MaiPai bot.

Every command for every actuator (arms, legs, hands, mouth, head, body, antennas, wheels) goes through step(). A bot sets one maximum
speed and acceleration that every actuator gets by itself, a new or unlisted one included, and overrides single actuators, lower or
higher, in its one list of Actuator. A temporary exception is a named Profile, declared with when it applies and how long it may
last; it is entered by name and ends by itself. A standing condition (low battery, held, fallen) is one of the shared CONDITIONS names:
it stays on until cleared and scales every speed limit, down to a full hold at 0. Nothing else changes a limit. Units are whatever the
actuator uses, per second.
"""

from __future__ import annotations

import math
import time
from collections.abc import Callable
from dataclasses import dataclass

TINY = 1e-9
FOLLOW_WINDOW_S = 0.06  # the measured speed is averaged over this long, to tell a motor that follows its command from one a hand holds
STANDING_S = 0.2  # standing this long at the allowed lead, a joint is stalled, not starting: the allowance for motor lag goes
HOLD_AFTER_S = 1.0  # a joint must stand at its allowed lead this long before it earns more, so a short grab earns nothing
AT_LEAD = 0.05  # as a part of max_lead: this close to the allowed lead counts as standing at it
STILL = 0.05  # as a part of max_speed: a joint coming toward its command slower than this is not following it

# The one vocabulary of standing conditions for every bot, with the speed scale each gets unless the bot passes its own.
# 0 holds every actuator where it is. A bot that limits motion in firmware reports its limiter states under these names.
CONDITIONS: dict[str, float] = {
    "low_battery": 0.5,
    "critical_battery": 0.0,
    "held": 0.0,
    "fallen": 0.0,
    "leaning": 0.4,
    "hot": 0.5,
    "quiet_hours": 0.6,
}


def _condition(name: str) -> float:
    if name not in CONDITIONS:
        raise ValueError(f"There is no motion condition called '{name}'; use one of: {', '.join(sorted(CONDITIONS))}.")
    return CONDITIONS[name]


@dataclass(frozen=True)
class Actuator:
    name: str
    max_speed: float | None = None  # None: the bot-wide maximum
    max_accel: float | None = None
    group: str | None = None
    max_lead: float | None = None  # how far the commanded position may run ahead of the measured one; None: not watched
    lead_lag: float = 0.0  # seconds a healthy motor trails its command: max_lead grows by speed times this while it moves
    # A position-only motor makes torque from the lead alone, so a joint that carries a load needs more of it than is safe to give
    # every joint. hold_max is how much further than max_lead this joint may stand, grown only while it stands there (hold_rate units
    # a second, after HOLD_AFTER_S) and nothing holds it; a release can then move it at most max_lead plus what it learned (hold_max
    # at most). 0 learns nothing and changes nothing. Each joint is judged alone: a blocked one does not stop the rest of its group.
    hold_max: float = 0.0
    hold_rate: float = 0.0


@dataclass(frozen=True)
class Profile:
    """A named exception: speed limits by actuator or Coupled name, when it applies, and the longest it may stay on."""

    name: str
    when: str
    max_seconds: float
    limits: dict[str, float]


@dataclass(frozen=True)
class Coupled:
    name: str
    actuators: tuple[str, ...]
    measure: Callable[[dict, dict], float]
    max_speed: float


def _positive(what: str, value: float) -> float:
    if not math.isfinite(value) or value <= 0.0:
        raise ValueError(f"{what} needs a finite number above zero, got {value!r}; set a real limit.")
    return float(value)


def _non_negative(what: str, value: float) -> float:
    if not math.isfinite(value) or value < 0.0:
        raise ValueError(f"{what} needs a finite number of zero or more, got {value!r}; set a real time in seconds.")
    return float(value)


class _State:
    __slots__ = ("position", "velocity", "stamp", "peak", "dt", "asked", "seen", "seen_at", "measured_velocity", "hold", "stalled", "still")

    def __init__(self, position: float):
        self.position = position
        self.velocity = 0.0
        self.stamp: float | None = None
        self.peak = 0.0
        self.dt = 0.0
        self.seen: float | None = None  # a measured position and when, for the speed the motor really moves at
        self.seen_at = 0.0
        self.measured_velocity = 0.0
        self.hold = 0.0  # the learned holding error, signed by the direction it was needed in
        self.stalled = 0.0  # seconds spent standing at the allowed lead
        self.asked = position  # the target of the last step, to see how fast the caller's own target moves
        self.still = 0.0  # seconds the joint has not been coming toward its command


class MotionGovernor:
    def __init__(self, actuators=(), *, default_speed, default_accel, coupled=(), profiles=(), clock=time.monotonic, max_tick=0.1):
        self._default = Actuator("", _positive("default_speed", default_speed), _positive("default_accel", default_accel))
        self._act: dict[str, Actuator] = {}
        for a in actuators:
            if a.name in self._act:
                raise ValueError(f"Actuator '{a.name}' is declared twice; give every actuator its own name.")
            self._act[a.name] = Actuator(
                a.name,
                self._default.max_speed if a.max_speed is None else _positive(f"Actuator '{a.name}' max_speed", a.max_speed),
                self._default.max_accel if a.max_accel is None else _positive(f"Actuator '{a.name}' max_accel", a.max_accel),
                a.group,
                None if a.max_lead is None else _positive(f"Actuator '{a.name}' max_lead", a.max_lead),
                _non_negative(f"Actuator '{a.name}' lead_lag", a.lead_lag),
                _non_negative(f"Actuator '{a.name}' hold_max", a.hold_max),
                _non_negative(f"Actuator '{a.name}' hold_rate", a.hold_rate),
            )
        self._coupled = tuple(coupled)
        for c in self._coupled:
            _positive(f"Coupled '{c.name}' max_speed", c.max_speed)
            for n in c.actuators:
                if n not in self._act:
                    raise ValueError(f"Coupled '{c.name}' names unknown actuator '{n}'; declare '{n}' first.")
        self._profiles: dict[str, Profile] = {}
        known = set(self._act) | {c.name for c in self._coupled}
        for p in profiles:
            _positive(f"Profile '{p.name}' max_seconds", p.max_seconds)
            for target, limit in p.limits.items():
                if target not in known:
                    raise ValueError(f"Profile '{p.name}' names unknown actuator '{target}'; declare '{target}' first.")
                _positive(f"Profile '{p.name}' limit for '{target}'", limit)
            self._profiles[p.name] = p
        self._until: dict[str, float] = {}
        self._conditions: dict[str, float] = {}
        self._state: dict[str, _State] = {}
        self._clock = clock
        self._max_tick = max_tick
        self._settled = False
        self._limited: dict[str, tuple[float, float]] = {}
        self._rebased: dict[str, float] = {}
        self._stalled: dict[str, float] = {}

    def enter(self, name: str, seconds: float | None = None) -> None:
        """Turn a declared exception on. It ends after `seconds`, never later than its max_seconds."""
        profile = self._profiles.get(name)
        if profile is None:
            raise ValueError(f"There is no motion exception called '{name}'; declare a Profile for it first.")
        longest = profile.max_seconds if seconds is None else min(_positive("seconds", seconds), profile.max_seconds)
        self._until[name] = self._clock() + longest

    def leave(self, name: str) -> None:
        self._until.pop(name, None)

    def active(self) -> list[str]:
        """The exceptions that are on now."""
        now = self._clock()
        self._until = {name: until for name, until in self._until.items() if now < until}
        return sorted(self._until)

    def set_condition(self, name: str, scale: float | None = None) -> None:
        """Turn a standing condition on until clear_condition(). Every speed limit is multiplied by its scale, 0 (hold) to 1."""
        default = _condition(name)
        if scale is None:
            scale = default
        if not math.isfinite(scale) or not 0.0 <= scale <= 1.0:
            raise ValueError(f"Motion condition '{name}' needs a scale from 0 to 1, got {scale!r}; 0 holds still, 1 changes nothing.")
        self._conditions[name] = float(scale)
        if name == "held" or scale <= 0.0:  # held on purpose: nothing learned is carried into the release, commanded this tick or not
            for state in self._state.values():
                state.hold, state.stalled = 0.0, 0.0

    def clear_condition(self, name: str) -> None:
        _condition(name)
        self._conditions.pop(name, None)

    def conditions(self) -> dict[str, float]:
        """The standing conditions that are on now, each with its scale."""
        return dict(sorted(self._conditions.items()))

    def _scale(self) -> float:
        return min(self._conditions.values(), default=1.0)

    def speed(self, name: str) -> float:
        """The speed limit of an actuator or a Coupled set right now. Of several exceptions on it the lowest wins, and of
        several standing conditions the lowest scale multiplies it."""
        return self._base_speed(name) * self._scale()

    def _base_speed(self, name: str) -> float:
        overrides = [self._profiles[p].limits[name] for p in self.active() if name in self._profiles[p].limits]
        if overrides:
            return min(overrides)
        for c in self._coupled:
            if c.name == name:
                return c.max_speed
        return self._act.get(name, self._default).max_speed

    def _limits(self, name: str) -> Actuator:
        return self._act.get(name, self._default)

    @property
    def settled(self) -> bool:
        """True when every actuator in the last step() sits within 0.01 of its target."""
        return self._settled

    def reset(self) -> None:
        """Forget all positions and velocities."""
        self._state.clear()
        self._settled = False

    def take_peaks(self) -> dict[str, float]:
        """Highest absolute speed commanded per actuator since the last call, then clear it."""
        peaks = {name: st.peak for name, st in self._state.items() if st.peak > 0.0}
        for st in self._state.values():
            st.peak = 0.0
        return peaks

    def take_limited(self) -> dict[str, tuple[float, float]]:
        """Per actuator, the fastest speed a caller asked for and the limit that held it back, for every actuator that was slowed
        since the last call (a move stretched in time, never dropped). Then clear it."""
        out, self._limited = self._limited, {}
        return out

    def take_rebased(self) -> dict[str, float]:
        """Per actuator, the largest gap between where it was commanded and where it measured (something held or pushed it), for
        every actuator whose command was pulled back to the measured position since the last call. Then clear it."""
        out, self._rebased = self._rebased, {}
        return out

    def take_stalled(self) -> dict[str, float]:
        """take_rebased(), only for joints that were not following: standing still or moving away for STANDING_S (a hand or a jam).
        A healthy motor that merely trails a move is in take_rebased() and not here."""
        out, self._stalled = self._stalled, {}
        return out

    def _note_rebase(self, name: str, state: _State, gap: float) -> None:
        self._rebased[name] = max(self._rebased.get(name, 0.0), abs(gap))
        if state.still >= STANDING_S:
            self._stalled[name] = max(self._stalled.get(name, 0.0), abs(gap))

    def _learn_hold(self, name: str, limits: Actuator, state: _State, seen: float, now: float) -> None:
        """Grow the holding error of a joint that stands at its allowed lead, and let it fall when the joint no longer needs it."""
        if self._scale() <= 0.0 or "held" in self._conditions:
            state.hold, state.stalled = 0.0, 0.0
            return
        dt = 0.0 if state.stamp is None else min(now - state.stamp, self._max_tick)
        gap = state.position - seen
        direction = math.copysign(1.0, gap)
        extra = abs(state.hold) if state.hold * gap > 0.0 else 0.0
        stands = abs(gap) >= limits.max_lead * (1.0 - AT_LEAD) + extra
        if stands and abs(state.measured_velocity) < limits.hold_rate:
            state.stalled += dt
            if state.stalled >= HOLD_AFTER_S:
                state.hold = direction * min(limits.hold_max, extra + limits.hold_rate * dt)
            return
        state.stalled = 0.0
        floor = abs(gap) if state.hold * gap > 0.0 else 0.0
        if abs(state.hold) > floor:
            state.hold = math.copysign(max(floor, abs(state.hold) - limits.hold_rate * dt), state.hold)

    def _stop_at_lead(self, allowed: dict, before: dict, measured: dict) -> None:
        """Do not let this step carry a stalled joint past its allowed lead only for the next tick to pull it back (a sawing command).
        It only ever shortens the joint's own step; no other joint is touched."""
        for name, (lead, hold) in allowed.items():
            state = self._state[name]
            if abs(state.measured_velocity) >= self._limits(name).hold_rate:
                continue
            seen = float(measured[name])
            gap = state.position - seen
            direction = math.copysign(1.0, gap)
            lead += abs(hold) if hold * gap > 0.0 else 0.0
            if abs(gap) <= lead + TINY or (state.position - before[name]) * direction <= 0.0:
                continue
            self._note_rebase(name, state, gap)
            stop = seen + direction * lead
            state.position = stop if (stop - before[name]) * direction > 0.0 else before[name]
            state.velocity = 0.0

    def step(self, targets: dict[str, float], measured: dict[str, float]) -> dict[str, float]:
        """Move every commanded actuator toward its target and return the new positions."""
        seeds = {}
        for name, target in targets.items():
            if not math.isfinite(target):
                raise ValueError(f"Target for '{name}' is not a finite number ({target!r}); send a plain number.")
            if name not in self._state:
                start = measured.get(name)
                if start is None or not math.isfinite(start):
                    raise ValueError(f"No measured position for '{name}'; report where '{name}' is now.")
                seeds[name] = float(start)
        for name, start in seeds.items():
            self._state[name] = _State(start)

        now = self._clock()
        allowed: dict[str, tuple[float, float]] = {}  # for joints with hold_max: the lead without the learned part, and that part
        for name in targets:
            limits = self._limits(name)
            lead = limits.max_lead
            seen = measured.get(name)
            state = self._state[name]
            if lead is not None and seen is not None and math.isfinite(seen):
                if state.seen is None or now < state.seen_at:
                    state.seen, state.seen_at, state.measured_velocity = float(seen), now, 0.0
                elif now - state.seen_at >= FOLLOW_WINDOW_S:
                    state.measured_velocity = (seen - state.seen) / (now - state.seen_at)
                    state.seen, state.seen_at = float(seen), now
                toward = state.measured_velocity * math.copysign(1.0, state.position - float(seen))
                dt = 0.0 if state.stamp is None else min(now - state.stamp, self._max_tick)
                state.still = state.still + dt if toward < STILL * limits.max_speed else 0.0
            if lead is not None and limits.lead_lag > 0.0:
                # A motor that follows trails its command by about speed times lag. Only the speed it moves at, along the command, counts
                # (never more than the command's): a hand that holds or pushes it back earns none. A floor covers the first moment
                # of a move, before the motor has started: the speed the command reaches after half a lag at full acceleration.
                floor = limits.max_accel * limits.lead_lag * 0.5
                along = max(0.0, state.measured_velocity * math.copysign(1.0, state.velocity))
                lead += min(abs(state.velocity), max(along, floor)) * limits.lead_lag
            if lead is not None and limits.hold_max > 0.0 and seen is not None and math.isfinite(seen):
                self._learn_hold(name, limits, state, float(seen), now)
                if state.stalled >= STANDING_S or (state.hold != 0.0 and abs(state.measured_velocity) < limits.hold_rate):
                    lead = limits.max_lead
                allowed[name] = (lead, state.hold)
                if state.hold * (state.position - seen) > 0.0:
                    lead += abs(state.hold)
            if lead is not None and seen is not None and math.isfinite(seen) and abs(seen - state.position) > lead:
                # The command is too far ahead of the motor, a hand holds it or the motor cannot keep up: it comes back to `lead` ahead of
                # the motor, so it cannot run on and whip when let go. Its speed is cut to the speed the motor really makes toward it: a
                # motor that is saturated keeps running at its own best (the command waits `lead` ahead), a held one makes none, and the
                # command stops with it. Snapping the command all the way to the motor and zeroing its speed made a move crawl.
                gap = state.position - seen
                self._note_rebase(name, state, gap)
                direction = math.copysign(1.0, gap)
                toward = max(0.0, state.measured_velocity * direction)
                state.position = float(seen) + direction * lead
                moving_that_way = state.velocity * direction > 0.0
                state.velocity = direction * min(abs(state.velocity), toward) if moving_that_way else 0.0
        before = {name: self._state[name].position for name in targets}
        if self._scale() <= 0.0:  # a condition that holds: nothing moves, and motion restarts from rest when it clears
            for name in targets:
                state = self._state[name]
                state.velocity, state.stamp, state.dt = 0.0, now, 0.0
            self._settled = all(abs(target - before[name]) <= 0.01 for name, target in targets.items())
            return before
        groups: dict[str | None, list[str]] = {}
        for name in targets:
            groups.setdefault(self._limits(name).group or f"\0{name}", []).append(name)

        for members in groups.values():
            caps: dict[str, tuple[float, float] | None] = {}
            for name in members:
                actuator = self._limits(name)
                state = self._state[name]
                gap = 0.0 if state.stamp is None else now - state.stamp
                if gap > self._max_tick:
                    state.velocity = 0.0
                dt = min(gap, self._max_tick)
                state.dt = dt
                asked, limit = abs(targets[name] - state.asked) / max(dt, 0.02), self.speed(name)  # judged on the first step too
                if limit > 0.0 and asked > limit * 1.05:
                    self._limited[name] = (max(self._limited.get(name, (0.0, limit))[0], asked), limit)
                if state.stamp is None:
                    state.stamp = now
                if dt <= 0.0:
                    caps[name] = None
                    continue
                brake = math.sqrt((actuator.max_accel * dt / 2.0) ** 2 + 2.0 * actuator.max_accel * abs(targets[name] - state.position))
                caps[name] = (dt, min(self.speed(name), brake - actuator.max_accel * dt / 2.0, abs(targets[name] - state.position) / dt))
            live = [n for n in members if caps[n] is not None]
            if not live:
                continue
            ratios = [max(caps[n][1], 0.0) / abs(targets[n] - before[n]) for n in live if targets[n] != before[n]]
            scale = min(ratios) if ratios else 1.0
            wanted = {n: (targets[n] - before[n]) * scale for n in live}
            factor = 1.0
            for name in live:
                jump = abs(wanted[name] - self._state[name].velocity)
                if jump > 0.0:
                    factor = min(factor, self._limits(name).max_accel * caps[name][0] / jump)
            for name in live:
                state = self._state[name]
                dt = caps[name][0]
                state.velocity += factor * (wanted[name] - state.velocity)
                state.position += state.velocity * dt
                if abs(targets[name] - state.position) <= TINY and abs(state.velocity) * dt <= TINY:
                    state.position = targets[name]
                    state.velocity = 0.0
                state.stamp = now

        for coupled in self._coupled:
            moving = [n for n in coupled.actuators if n in targets]
            if not moving:
                continue
            still = {n: (self._state[n].position if n in self._state else measured.get(n)) for n in coupled.actuators if n not in targets}
            if any(value is None for value in still.values()):
                continue
            old = {n: before[n] for n in moving} | still
            limit = self.speed(coupled.name) * min(self._state[n].dt for n in moving)
            for _ in range(8):
                amount = coupled.measure(old, {n: self._state[n].position for n in moving} | still)
                if amount <= limit * (1 + 1e-9):
                    break
                shrink = 0.999 * limit / amount if amount > 0.0 else 0.0
                for n in moving:
                    state = self._state[n]
                    state.position = old[n] + (state.position - old[n]) * shrink
                    state.velocity *= shrink
            else:
                for n in moving:
                    state = self._state[n]
                    state.position = old[n]
                    state.velocity = 0.0

        self._stop_at_lead(allowed, before, measured)

        for name in targets:
            state = self._state[name]
            state.asked = targets[name]
            if state.dt > 0.0:
                state.peak = max(state.peak, abs(state.position - before[name]) / state.dt)
        out = {name: self._state[name].position for name in targets}
        self._settled = all(abs(target - out[name]) <= 0.01 for name, target in targets.items())
        return out
