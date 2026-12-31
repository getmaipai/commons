"""What a body does about being picked up, carried, tipped, put down or knocked over: capability ``motors_off_held``.

``presence/handling.py`` says what is happening to the body. This module is what the body does about it, the same on every bot:

- ``HandlingReaction``: while the body is held or lying down the motors rest, so nothing strains against a hand. Motors this
  module turned off are turned back on once the body is safe again, and motors it did not turn off are never turned on. A
  detector that takes the motors off too often is wrong, so it is left alone for a while. One line when picked up, a few while
  carried, one when tipped hard, one when put down, a help line after a fall: rate limited, never the same line twice until
  the pool is used up, and never over another voice (the help line is a safety line and is always said).
- ``OwnMotion``: tells the body's own head move from a hand, for a body whose sensor sits in a part it moves.
- ``HardMove``: the body was moved hard while it was in a hand.
- ``HandlingWatch``: one reading in, one report acted on. The first sign of a hand (``presence/first_sign.py``) holds the body
  still at once; the full detector then decides about the motors.

A bot gives it its seam: how to turn its motors off and on, how to stop a move, where its lines are and how to play one.
Nothing here knows a robot, a daemon or a file path.
"""

from __future__ import annotations

import dataclasses
import math
import random
import threading
import time
from collections.abc import Callable, Sequence
from typing import Any

from maipai_bot_host.presence.body_turns import BodyFeltTurns
from maipai_bot_host.presence.first_sign import GRAVITY_M_S2, SIGN_READINGS, FirstSign

OWN_MOTION_RAD_S = 0.05  # a moved part turning faster than this against the body is the body's own move, not a hand
OWN_MOTION_HOLD_S = 1.5  # and the sensor is not believed for this long after it
HARD_READINGS = 5  # this many readings in a row tilted well off vertical is a hard move
TILT_COS = 0.64  # ...more than 50 degrees off vertical
JOLT_M_S2 = 4.0  # ...or this far from gravity in size
TURN_RAD_S = 2.5  # ...or the body turning this fast

Angles = Sequence[float | None]


@dataclasses.dataclass(frozen=True)
class Timings:
    """How often the reaction acts and speaks. The defaults are the ones proven on the first bot that ran it."""

    cycle_window_s: float = 120.0  # more than max_cycles motor-off events inside this window means the detector is wrong...
    max_cycles: int = 3
    latch_s: float = 600.0  # ...so the motors are left alone for this long
    carry_gap_s: float = 30.0  # at most one carry line every 30 s, so a body walked around is not chatty
    held_first_s: float = 8.0  # carried this long without being set down: one line about it
    held_every_s: float = 25.0  # ...then another this often, at most held_max in one hold
    held_max: int = 3
    tipped_min_s: float = 2.0  # no tipped line in the first seconds of a lift, while the hand is still finding its grip
    tipped_max: int = 2  # at most this many tipped lines in one hold
    tipped_gap_s: float = 20.0  # ...and at least this apart
    down_min_s: float = 2.0  # a hold shorter than this ends quietly, with no put-down line
    line_gap_s: float = 6.0  # at least this between two held or tipped lines
    down_gap_s: float = 3.0  # a put-down line may follow one after only this


def _thread(fn: Callable[[], Any]) -> None:
    threading.Thread(target=fn, name="handling-reaction", daemon=True).start()


class HandlingReaction:
    """Rests the motors around a hold, asks for help after a fall, says the lines, and logs each change once.

    The seam, all plain callables: ``motors_off()``, ``motors_on()`` and ``wake()`` (each raises when the body refuses),
    ``stop_moves()``, ``set_held(on)`` (tell the rest of the body it is held, for example a flag every mover reads),
    ``choices(pool)`` (the lines that may be said for ``carry``, ``held``, ``tipped``, ``down`` and ``help``), ``play(line)``,
    ``live(event)`` (a line made for this moment, or None), ``busy()`` (another voice may be speaking soon) and ``speaking()``
    (another voice owns the speaker now). ``off_hint`` is added to the log line that says the watch stood down: how to turn it off.
    """

    def __init__(
        self,
        *,
        motors_off: Callable[[], Any],
        motors_on: Callable[[], Any],
        play: Callable[[str], Any],
        choices: Callable[[str], Sequence[str]],
        log: Callable[[str], Any],
        wake: Callable[[], Any] | None = None,
        stop_moves: Callable[[], Any] | None = None,
        set_held: Callable[[bool], Any] = lambda on: None,
        live: Callable[[str], str | None] | None = None,
        busy: Callable[[], bool] = lambda: False,
        speaking: Callable[[], bool] = lambda: False,
        pick: Callable[[list[str]], str] = random.choice,
        clock: Callable[[], float] = time.monotonic,
        run: Callable[[Callable[[], Any]], Any] | None = None,
        timings: Timings | None = None,
        off_hint: str = "",
        felt: BodyFeltTurns | None = None,
    ) -> None:
        self._motors_off, self._motors_on, self._wake, self._stop = motors_off, motors_on, wake, stop_moves
        self._set_held, self._choices_of = set_held, choices
        self.play, self.log, self.live, self.busy, self.speaking = play, log, live, busy, speaking
        self.pick, self.clock = pick, clock
        self.run = run or _thread
        self.timings = timings or Timings()
        self.off_hint = off_hint
        self.felt = felt
        self._prev_on = True
        self._offs: list[float] = []  # when the motors went off, for the cycle limit
        self._latched_until = 0.0
        self._last_line: dict[str, str] = {}  # pool -> the line said last, so the next one differs
        self._said: dict[str, list[str]] = {}  # pool -> what has been said from it, so nothing repeats until the pool is done
        self._carry_at: float | None = None  # when the last carry line was said
        self._was_holding = False
        self._carry_owed = False  # a carry line that could not be said because the speaker was taken
        self._hold_since: float | None = None  # when the hold now running began
        self._held_count = 0  # held lines said in this hold
        self._tipped_count = 0  # tipped lines said in this hold
        self._next_held_at = 0.0  # when the next held line may be said
        self._held_at: float | None = None  # when each of them was last said
        self._tipped_at: float | None = None
        self._down_at: float | None = None
        self.handled = False  # True while the motors are off because this reaction took them off
        self._said_failure: tuple[str, str] | None = None  # one log line per distinct refusal, not one per reading
        self._seen: tuple[Any, Any] | None = None  # (motion, posture) of the last report, so a change is logged once

    def apply(self, report: Any, motors_enabled: bool) -> None:
        """One report from the detector in (``HandlingReport`` or the same fields): act on it, then log what changed."""
        t = self.timings
        motion = getattr(report, "motion", None)
        posture = getattr(report, "posture", None)
        now_on = bool(getattr(report, "motors_on", False))
        now = self.clock()
        if now < self._latched_until:
            return
        went_off = not now_on and self._prev_on
        self._prev_on = now_on
        if went_off:
            self._offs = [at for at in self._offs if now - at < t.cycle_window_s] + [now]
            if len(self._offs) > t.max_cycles:
                self._latched_until = now + t.latch_s
                self._offs = []
                self._set_held(False)
                hint = f" {self.off_hint}" if self.off_hint else ""
                self.log(
                    f"handling: the motors went off {t.max_cycles + 1} times in {t.cycle_window_s:g} s, so the sensor is probably "
                    f"reading the robot's own moves. The watch leaves the motors alone for {t.latch_s / 60:g} minutes.{hint}"
                )
                return
        self._set_held(not now_on)
        if not now_on and motors_enabled:
            self._call("off", self._motors_off, "turn the motors off")
            self.handled = True
        elif now_on and self.handled:
            # the body may refuse (too soon after the last wake): stay "handled" and try again on the next reading
            if self._call("on", self._motors_on, "turn the motors back on") and self._call("wake", self._wake, "start the wake move"):
                self.handled = False
        if getattr(report, "ask_for_help", False):
            self._felt("fell over")
            self.log(f"HELP: the robot fell over ({motion}, {posture}). Stand me up by hand, then check that nothing is catching.")
            self._say("help")
        holding = bool(getattr(report, "holding", False)) and not getattr(report, "fallen", False)
        was = self._was_holding
        self._was_holding = holding
        if holding and not was:
            self._hold_since = now
            self._felt("picked up")
            self._held_count = self._tipped_count = 0
            self._next_held_at = now + t.held_first_s
            if self._carry_at is None or now - self._carry_at >= t.carry_gap_s:
                self._carry_owed = True
        if self._carry_owed and not holding:
            self._carry_owed = False  # put down before the speaker was free: nothing to say any more
        if self._carry_owed and self._say("carry"):
            self._carry_owed = False
            self._carry_at = self.clock()
        if holding and was:
            self._maybe_held(now)
        elif not holding and was and not getattr(report, "fallen", False):
            self._maybe_down(now)
        seen = (motion, posture)
        if seen != self._seen:
            self._seen = seen
            self.log(f"handling: motion {motion}, posture {posture}")

    def _felt(self, event: str) -> None:
        if self.felt is not None:
            self.run(lambda: self.felt.felt(event))

    def first_sign(self) -> None:
        """A hand, most likely: stop what is moving and say the carry line now. The motors stay on, so a moved part is held
        where it is and not dropped; the full detector takes them off if it is a lift."""
        self.run(self._stop_moves)
        now = self.clock()
        if (self._carry_at is None or now - self._carry_at >= self.timings.carry_gap_s) and self._say("carry"):
            self._carry_at = now

    def tipped(self) -> None:
        """The body was moved hard while it was in a hand: one line about it, a few at most per hold."""
        t = self.timings
        now = self.clock()
        if self._was_holding:
            self._felt("shaken")
        if not self._was_holding or self._tipped_count >= t.tipped_max:
            return
        if self.busy():
            return  # like the carry line: it waits for the speaker, but not for another voice to end
        if self._hold_since is not None and now - self._hold_since < t.tipped_min_s:
            return
        if self._tipped_at is not None and now - self._tipped_at < t.tipped_gap_s:
            return
        recent = self._recent_line_at()
        if recent is not None and now - recent < t.line_gap_s:
            return
        self._tipped_count += 1
        self._tipped_at = now
        self.run(lambda: self._event_line("tipped", "tipped"))

    def _recent_line_at(self) -> float | None:
        """When the newest of the held, tipped and down lines was said, so their spacing can be checked."""
        times = [at for at in (self._held_at, self._tipped_at, self._down_at) if at is not None]
        return max(times) if times else None

    def _maybe_held(self, now: float) -> None:
        """Still being carried: one line after held_first_s and then every held_every_s, held_max at most in one hold."""
        t = self.timings
        if self._held_count >= t.held_max or now < self._next_held_at:
            return
        recent = self._recent_line_at()
        if recent is not None and now - recent < t.line_gap_s:
            return
        if self.speaking():
            return
        self._held_count += 1
        self._held_at = now
        self._next_held_at = now + t.held_every_s
        self.run(lambda: self._event_line("held", "held", still=lambda: self._was_holding))

    def _maybe_down(self, now: float) -> None:
        """Put down: one line about it, unless the hold was too short to be worth mentioning."""
        t = self.timings
        if self._hold_since is not None and now - self._hold_since < t.down_min_s:
            return
        if self._down_at is not None and now - self._down_at < t.down_gap_s:
            return
        if self.speaking():
            return
        self._down_at = now
        self.run(lambda: self._event_line("down", "down", still=lambda: not self._was_holding))

    def _choices(self, pool: str) -> list[str]:
        """Every line that may be said for one event, asked for every time because a sync may swap them."""
        return list(self._choices_of(pool))

    def _rotate(self, pool: str, choices: list[str]) -> str:
        """One of choices, never repeating one until the whole set has been said."""
        done = [c for c in self._said.get(pool, []) if c in choices]
        fresh = [c for c in choices if c not in done] or list(choices)
        choice = self.pick(fresh)
        done.append(choice)
        self._said[pool] = done
        return choice

    def _event_line(self, pool: str, event: str, still: Callable[[], bool] | None = None) -> str | None:
        """Say one line for an event: the one made for this moment when there is one, else a stored one, else nothing at all."""
        if still is not None and not still():
            return None
        path = None
        if self.live:
            try:
                path = self.live(event) or None
            except Exception:
                path = None
        if path is None:
            choices = self._choices(pool)
            path = self._rotate(pool, choices) if choices else None
        if path is None:
            return None
        self.play(path)
        return path

    def _stop_moves(self) -> None:
        if self._stop is None:
            return
        try:
            self._stop()
        except Exception as ex:
            if not self._said_failure == ("stop", str(ex)):
                self._said_failure = ("stop", str(ex))
                self.log(f"handling: could not stop the running move: {ex}. New moves are still refused while it is held.")

    def _say(self, pool: str) -> bool:
        """Say one line from the pool, at once. False when the speaker is taken or the pool holds nothing."""
        if pool != "help" and self.busy():
            return False  # a help line is a safety line: it is said over another voice
        choices = self._choices(pool)
        if not choices:
            return False
        if pool == "help":  # the help rule: never the one said last
            clip = self.pick([c for c in choices if c != self._last_line.get(pool)] or list(choices))
            self._last_line[pool] = clip
        else:
            clip = self._rotate(pool, choices)
        self.play(clip)
        return True

    def _call(self, key: str, action: Callable[[], Any] | None, what: str) -> bool:
        if action is None:
            return True
        try:
            action()
            return True
        except Exception as ex:
            if not self._said_failure == (key, str(ex)):
                self._said_failure = (key, str(ex))
                self.log(f"handling: could not {what}: {ex}. Turn the robot off if it is straining.")
            return False


class OwnMotion:
    """Tells the body's own move from a hand: a moved part turning against the body, or a changing target, is its own.

    ``update(motors, angles, target, now)``: ``motors`` is True while they are on, False while off, None when unknown;
    ``angles`` is where the moved part is and ``target`` where it was told to go (any tuple of radians, or None). A body
    reports a target the whole time its motors are on, so a target that only sits there says nothing."""

    def __init__(self, rad_s: float = OWN_MOTION_RAD_S, hold_s: float = OWN_MOTION_HOLD_S) -> None:
        self.rad_s, self.hold_s = rad_s, hold_s
        self.rpy: Angles | None = None
        self.target: Angles | None = None
        self.t = 0.0
        self.until = 0.0
        self.motors: bool | None = None

    def update(self, motors: bool | None, angles: Angles | None, target: Angles | None, now: float) -> bool:
        was = self.motors
        self.motors = motors
        if motors is False:  # motors off: the body cannot move itself, only settle once as the moved part goes limp
            if was is True:
                self.until = now + self.hold_s
            self.rpy, self.target, self.t = None, None, now
            return now < self.until
        moving = False
        for new, old in ((angles, self.rpy), (target, self.target)):
            if new and old and now > self.t and len(new) == len(old) and None not in new and None not in old:
                moving = moving or max(abs(a - b) for a, b in zip(new, old)) / (now - self.t) > self.rad_s
        self.rpy, self.target, self.t = angles, target, now
        if moving:
            self.until = now + self.hold_s
        return now < self.until


class HardMove:
    """The body was moved hard: several readings in a row tilted well off vertical, a jolt away from gravity, or a fast turn."""

    def __init__(self) -> None:
        self.count = 0

    def update(self, reading: Any) -> bool:
        if reading is None:
            self.count = 0
            return False
        accel = tuple(reading.accelerometer)
        size = math.sqrt(sum(a * a for a in accel))
        hard = (
            (size and accel[2] / size < TILT_COS)
            or abs(size - GRAVITY_M_S2) > JOLT_M_S2
            or math.sqrt(sum(g * g for g in reading.gyroscope)) > TURN_RAD_S
        )
        self.count = self.count + 1 if hard else 0
        return self.count >= HARD_READINGS


def without_gyro(reading: Any) -> Any:
    """The same reading with no rotation in it (the shared ImuReading is a pydantic model; a plain dataclass works too)."""
    still = {"gyroscope": (0.0, 0.0, 0.0)}
    return reading.model_copy(update=still) if hasattr(reading, "model_copy") else dataclasses.replace(reading, **still)


class HandlingWatch:
    """One sensor reading in, one report acted on. It never stops reading while the body moves itself.

    A body's own move spoils the gyroscope when the sensor sits in the part that moves, so during one only the size of the
    acceleration counts: a head move makes well under 1 m/s2 of it, a hand lifting the body makes more. The first sign of a
    hand acts at once: nothing new moves, what is moving is held where it is, and the carry line is said. The full detector
    then decides about the motors.

    The seam: ``monitor.update(reading, now)`` gives the report (``presence.handling.HandlingMonitor``), ``to_body`` turns a
    reading into the body's frame, ``held()`` says whether the body is held now, ``set_feel(on)`` tells every mover to hold
    still, ``quiet_until()`` is the time until which a wake or sleep move runs and ``quiet(seconds, now)`` starts such a time.
    """

    def __init__(
        self,
        monitor: Any,
        reaction: Any,
        to_body: Callable[..., Any],
        *,
        held: Callable[[], bool],
        set_feel: Callable[[bool], Any] = lambda on: None,
        quiet_until: Callable[[], float] = lambda: 0.0,
        quiet: Callable[[float, float], Any] = lambda seconds, now: None,
        log: Callable[[str], Any] = lambda message: None,
        loud: Callable[[], bool] = lambda: False,
        feel_s: float = 4.0,
        wake_quiet_s: float = 4.0,
        rate_s: float = 0.05,
    ) -> None:
        self.monitor, self.actions, self.to_body, self.log, self.loud = monitor, reaction, to_body, log, loud
        self._held, self._set_feel, self._quiet_until, self._quiet = held, set_feel, quiet_until, quiet
        self.feel_s, self.wake_quiet_s, self.rate_s = feel_s, wake_quiet_s, rate_s
        self.first = FirstSign()
        self.hard = HardMove()
        self._rpy: Any = None
        self._t: float | None = None
        self._motors: bool | None = None
        self._feel_until = 0.0
        self._signed = False
        self.poll_s = 0.0  # how long the last read of the sensor took, for the latency in the log

    def observe(self, reading: Any, rpy: Any, now: float, *, own: bool, motors: bool | None) -> Any:
        """Act on one reading. ``own`` is True while the body moves itself (``OwnMotion``); ``motors`` is True while they are
        on, False while off, None when unknown. Returns the detector's report, or None during a wake or sleep move."""
        was = self._motors
        self._motors = motors
        if motors is True and was is False:
            self._quiet(self.wake_quiet_s, now)  # the motors came on: a wake move follows
        if reading is not None and rpy is not None and None not in rpy:
            reading = self.to_body(reading, rpy, self._rpy, now - self._t if self._t is not None else 0.0)
            self._rpy, self._t = rpy, now
        else:
            self._rpy, self._t = None, None
        quiet = now < self._quiet_until()
        sign = self.first.update(None if quiet else reading, own, self.loud())
        if sign and not self._held():
            self._feel_until = now + self.feel_s
            self._set_feel(True)  # read by every mover
            if not self._signed:
                self._signed = True
                self.log(
                    f"handling: first sign of a lift after {SIGN_READINGS} readings {self.rate_s * 1000:g} ms apart (the last read "
                    f"took {self.poll_s * 1000:.0f} ms); holding still for {self.feel_s:g} s"
                )
                self.actions.first_sign()
        elif not sign:
            self._signed = False
        if own and now < self._quiet_until():
            return None  # a wake or sleep move: nothing read during it reaches the detector
        if own and reading is not None:
            reading = without_gyro(reading)
        if self._feel_until and now >= self._feel_until:
            self._feel_until = 0.0
            self._set_feel(False)
        report = self.monitor.update(reading, now)
        self.actions.apply(report, motors is True)
        if self.hard.update(reading) and self._held():
            self.actions.tipped()
        return report
