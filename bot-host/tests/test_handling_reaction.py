"""What a body does about being picked up, carried, tipped, put down or knocked over (capability motors_off_held)."""

from types import SimpleNamespace

from maipai_bot_host.presence.handling import HandlingMonitor, ImuReading, to_body_frame
from maipai_bot_host.presence.handling_reaction import (
    HARD_READINGS,
    HandlingReaction,
    HandlingWatch,
    HardMove,
    OwnMotion,
    Timings,
    without_gyro,
)

G = 9.81


def report(holding=False, fallen=False, motors_on=None, ask_for_help=False):
    return SimpleNamespace(
        motion="carried" if holding else "resting",
        posture="lying" if fallen else "upright",
        holding=holding,
        fallen=fallen,
        motors_on=not (holding or fallen) if motors_on is None else motors_on,
        ask_for_help=ask_for_help,
    )


class Rig:
    def __init__(self, pool=4, live=None, busy=False, speaking=False, refuse=(), **more):
        self.t = 100.0
        self.calls, self.said, self.logs, self.held = [], [], [], []
        self.busy, self.speaking, self.refuse = busy, speaking, set(refuse)
        lines = {event: [f"{event}-{n}" for n in range(1, pool + 1)] for event in ("carry", "held", "tipped", "down", "help")}
        self.acts = HandlingReaction(
            motors_off=lambda: self._do("off"),
            motors_on=lambda: self._do("on"),
            wake=lambda: self._do("wake"),
            stop_moves=lambda: self._do("stop"),
            set_held=self.held.append,
            choices=lambda name: lines.get(name, []),
            play=self.said.append,
            log=self.logs.append,
            live=live,
            busy=lambda: self.busy,
            speaking=lambda: self.speaking,
            clock=lambda: self.t,
            run=lambda fn: fn(),
            pick=lambda choices: choices[0],
            **more,
        )

    def _do(self, what):
        if what in self.refuse:
            raise RuntimeError(f"{what} refused")
        self.calls.append(what)

    def step(self, seconds, holding, enabled=None, every=0.5):
        end = self.t + seconds
        while self.t < end:
            self.t += every
            self.acts.apply(report(holding=holding), (not holding) if enabled is None else enabled)


def test_the_motors_rest_while_held_and_come_back_with_a_wake_move_after():
    rig = Rig()
    rig.acts.apply(report(holding=True), True)
    assert rig.calls == ["off"] and rig.acts.handled and rig.held[-1] is True
    rig.acts.apply(report(holding=False), False)
    assert rig.calls == ["off", "on", "wake"] and not rig.acts.handled and rig.held[-1] is False


def test_motors_someone_else_turned_off_are_never_turned_on():
    rig = Rig()
    rig.acts.apply(report(holding=True), False)  # already off when the hold began: not ours
    rig.acts.apply(report(holding=False), False)
    assert rig.calls == []


def test_a_refused_wake_is_tried_again_on_the_next_reading_and_logged_once():
    rig = Rig(refuse={"on"})
    rig.acts.apply(report(holding=True), True)
    rig.acts.apply(report(holding=False), False)
    rig.acts.apply(report(holding=False), False)
    assert rig.acts.handled
    assert len([line for line in rig.logs if "could not turn the motors back on" in line]) == 1
    rig.refuse.clear()
    rig.acts.apply(report(holding=False), False)
    assert rig.calls == ["off", "on", "wake"] and not rig.acts.handled


def test_too_many_motor_offs_stand_the_watch_down_and_the_log_says_how_to_turn_it_off():
    rig = Rig(timings=Timings(max_cycles=2, latch_s=60.0), off_hint="Set HANDLING=0 to turn it off.")
    for _ in range(3):
        rig.t += 1
        rig.acts.apply(report(holding=True), True)
        rig.t += 1
        rig.acts.apply(report(holding=False), False)
    assert rig.calls.count("off") == 2  # the third one was not acted on
    assert any("went off 3 times" in line and line.endswith("Set HANDLING=0 to turn it off.") for line in rig.logs)
    assert rig.held[-1] is False
    rig.t += 30
    rig.acts.apply(report(holding=True), True)
    assert rig.calls.count("off") == 2  # still standing down
    rig.t += 60
    rig.acts.apply(report(holding=False), False)
    rig.acts.apply(report(holding=True), True)
    assert rig.calls.count("off") == 3


def test_one_carry_line_when_picked_up_and_no_second_within_the_gap():
    rig = Rig()
    rig.step(1, holding=True)
    assert rig.said == ["carry-1"]
    rig.step(3, holding=False)
    rig.step(1, holding=True)
    assert [s for s in rig.said if s.startswith("carry")] == ["carry-1"]


def test_a_carry_line_waits_for_the_speaker_and_is_dropped_when_put_down_first():
    rig = Rig(busy=True)
    rig.step(1, holding=True)
    assert rig.said == []
    rig.busy = False
    rig.step(0.5, holding=True)
    assert rig.said == ["carry-1"]
    other = Rig(busy=True)
    other.step(1, holding=True)
    other.step(1, holding=False)
    other.busy = False
    other.step(1, holding=False)
    assert [s for s in other.said if s.startswith("carry")] == []


def test_held_lines_come_after_a_while_then_now_and_then_and_stop_at_the_limit():
    rig = Rig()
    rig.step(7, holding=True)
    assert [s for s in rig.said if s.startswith("held")] == []
    rig.step(200, holding=True)
    held = [s for s in rig.said if s.startswith("held")]
    assert held == ["held-1", "held-2", "held-3"]  # three at most, never one twice


def test_no_held_line_over_another_voice():
    rig = Rig(speaking=True)
    rig.step(60, holding=True)
    assert [s for s in rig.said if s.startswith("held")] == []


def test_a_put_down_line_after_a_real_hold_and_none_after_a_short_one():
    rig = Rig()
    rig.step(5, holding=True)
    rig.step(1, holding=False)
    assert rig.said[-1] == "down-1"
    short = Rig()
    short.step(1, holding=True)
    short.step(1, holding=False)
    assert [s for s in short.said if s.startswith("down")] == []


def test_a_tipped_line_only_in_a_hold_not_at_once_and_two_at_most():
    rig = Rig()
    rig.acts.tipped()
    assert rig.said == []  # not held
    rig.step(1, holding=True)
    rig.acts.tipped()
    assert "tipped-1" not in rig.said  # the hand is still finding its grip
    for _ in range(5):
        rig.step(21, holding=True)
        rig.acts.tipped()
    assert [s for s in rig.said if s.startswith("tipped")] == ["tipped-1", "tipped-2"]


def test_a_line_made_for_the_moment_is_said_before_a_stored_one_and_a_failed_one_falls_back():
    rig = Rig(live=lambda event: f"live-{event}")
    rig.step(5, holding=True)
    rig.step(1, holding=False)
    assert rig.said[-1] == "live-down"

    def broken(event):
        raise OSError("no answer")

    other = Rig(live=broken)
    other.step(5, holding=True)
    other.step(1, holding=False)
    assert other.said[-1] == "down-1"


def test_the_help_line_is_said_over_another_voice_and_never_the_same_twice_running():
    rig = Rig(busy=True, pool=2)
    rig.acts.apply(report(fallen=True, ask_for_help=True), True)
    rig.acts.apply(report(fallen=True, ask_for_help=True), False)
    assert rig.said == ["help-1", "help-2"]
    assert any(line.startswith("HELP: the robot fell over") for line in rig.logs)


def test_the_first_sign_stops_what_is_moving_and_says_the_carry_line():
    rig = Rig()
    rig.acts.first_sign()
    assert rig.calls == ["stop"] and rig.said == ["carry-1"]
    rig.acts.first_sign()
    assert rig.said == ["carry-1"]  # the gap holds


def test_a_move_that_cannot_be_stopped_is_logged_once():
    rig = Rig(refuse={"stop"})
    rig.acts.first_sign()
    rig.acts.first_sign()
    assert len([line for line in rig.logs if "could not stop the running move" in line]) == 1


def test_a_change_of_motion_or_posture_is_logged_once():
    rig = Rig()
    rig.step(3, holding=True)
    assert len([line for line in rig.logs if line == "handling: motion carried, posture upright"]) == 1


def test_own_motion_a_changing_target_or_a_turning_head_is_the_bodys_own_move():
    own = OwnMotion()
    assert own.update(True, (0, 0, 0), (0, 0, 0), 1.0) is False
    assert own.update(True, (0, 0, 0), (0, 0, 0.2), 1.1) is True  # the target moved
    assert own.update(True, (0, 0, 0), (0, 0, 0.2), 2.0) is True  # still inside the hold
    assert own.update(True, (0, 0, 0), (0, 0, 0.2), 3.0) is False
    assert own.update(True, (0, 0, 0.1), (0, 0, 0.2), 3.1) is True  # the head itself turned


def test_own_motion_motors_going_off_settle_once_and_then_nothing_is_its_own():
    own = OwnMotion()
    own.update(True, (0, 0, 0), None, 1.0)
    assert own.update(False, (0, 0, 0.5), None, 1.1) is True  # the head goes limp
    assert own.update(False, (0, 0, 0.9), None, 3.0) is False


def test_hard_move_needs_several_readings_in_a_row():
    hard = HardMove()
    tilted = SimpleNamespace(accelerometer=(G, 0.0, 0.0), gyroscope=(0.0, 0.0, 0.0))
    level = SimpleNamespace(accelerometer=(0.0, 0.0, G), gyroscope=(0.0, 0.0, 0.0))
    assert [hard.update(tilted) for _ in range(HARD_READINGS)][-1] is True
    assert hard.update(level) is False
    assert [hard.update(tilted) for _ in range(HARD_READINGS - 1)][-1] is False
    assert hard.update(None) is False


def imu(accel, gyro=(0.0, 0.0, 0.0)):
    return ImuReading(accelerometer=accel, gyroscope=gyro, quaternion=(1.0, 0.0, 0.0, 0.0), temperature_c=30.0)


def lift(z=G + 3.0):
    return imu((0.0, 0.0, z))


def test_without_gyro_keeps_the_acceleration():
    reading = imu((0.0, 0.0, G), (1.0, 2.0, 3.0))
    still = without_gyro(reading)
    assert tuple(still.gyroscope) == (0.0, 0.0, 0.0) and tuple(still.accelerometer) == (0.0, 0.0, G)


class WatchRig:
    def __init__(self):
        self.rig = Rig()
        self.feel, self.logs, self.quiet_until = [], [], 0.0
        self.is_held = False
        self.watch = HandlingWatch(
            HandlingMonitor(),
            self.rig.acts,
            to_body_frame,
            held=lambda: self.is_held,
            set_feel=self.feel.append,
            quiet_until=lambda: self.quiet_until,
            quiet=self._quiet,
            log=self.logs.append,
        )

    def _quiet(self, seconds, now):
        self.quiet_until = now + seconds


def test_the_watch_holds_still_at_the_first_sign_and_says_so_once():
    w = WatchRig()
    for i in range(6):
        w.watch.observe(lift(), None, 1.0 + i * 0.05, own=False, motors=True)
    assert w.feel[0] is True
    assert w.rig.calls[0] == "stop" and w.rig.said[0] == "carry-1"
    assert len([line for line in w.logs if "first sign of a lift" in line]) == 1


def test_the_watch_reads_nothing_during_a_wake_move_and_starts_one_when_the_motors_come_on():
    w = WatchRig()
    w.watch.observe(lift(G), None, 1.0, own=False, motors=False)
    out = w.watch.observe(lift(), None, 1.05, own=True, motors=True)
    assert w.quiet_until > 1.05 and out is None
    for i in range(6):
        w.watch.observe(lift(), None, 1.1 + i * 0.05, own=True, motors=True)
    assert w.feel == [] and w.rig.said == []


def test_the_watch_lets_the_feel_hold_go_after_its_time():
    w = WatchRig()
    for i in range(4):
        w.watch.observe(lift(), None, 1.0 + i * 0.05, own=False, motors=True)
    w.watch.observe(lift(G), None, 1.3, own=False, motors=True)
    w.watch.observe(lift(G), None, 6.0, own=False, motors=True)
    assert w.feel[0] is True and w.feel[-1] is False


def test_the_watch_says_a_tipped_line_for_a_hard_move_in_a_hand():
    w = WatchRig()
    w.is_held = True
    w.watch.monitor = SimpleNamespace(update=lambda reading, now: report(holding=True))
    w.rig.step(3, holding=True, enabled=False)  # in a hand for a while already
    tilted = imu((G, 0.0, 0.0))
    for i in range(HARD_READINGS):
        w.watch.observe(tilted, None, 50.0 + i * 0.05, own=False, motors=False)
    assert "tipped-1" in w.rig.said
