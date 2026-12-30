"""The governor's learned holding error: a joint that carries a load gets the error it needs, a released joint cannot whip.

The motor here is a position-only (P) servo: it moves only while its goal is further ahead than the error its load needs, so
position error is its only torque."""

from maipai_bot_host.motion_governor import Actuator, MotionGovernor

TICK = 0.02
SPARE, HOLD_MAX = 5.0, 20.0


class Rig:
    def __init__(self, need=None, names=("a",), hold_max=HOLD_MAX, group="head"):
        self.now = 0.0
        self.names = names
        self.gov = MotionGovernor(
            [Actuator(n, 120.0, 700.0, group, SPARE, 0.1, hold_max, 5.0 if hold_max else 0.0) for n in names],
            default_speed=120.0,
            default_accel=700.0,
            clock=lambda: self.now,
        )
        self.need = {n: 0.0 for n in names} | (need or {})
        self.pos = {n: 0.0 for n in names}
        self.goal = dict(self.pos)
        self.held: set = set()

    def tick(self, target):
        self.now += TICK
        self.goal = self.gov.step({n: target for n in self.names}, dict(self.pos))
        for n in self.names:
            if n in self.held:
                continue
            error = self.goal[n] - self.pos[n]
            drive = abs(error) - self.need[n]
            if drive > 0.0:  # about 19 degrees a second for each degree of spare error
                step = min(drive * 19.0, 250.0) * TICK
                self.pos[n] += min(step, drive) * (1 if error > 0 else -1)

    def run(self, seconds, target=40.0):
        for _ in range(int(seconds / TICK)):
            self.tick(target)


def test_a_loaded_joint_gets_as_far_as_with_no_limiter():
    for need in (13.0, 16.0, 20.0):
        rig = Rig({"a": need})
        rig.run(10.0)
        assert rig.pos["a"] >= 40.0 - need - 1.0, (need, rig.pos["a"])


def _caught_up_after_hold(seconds):
    rig = Rig()
    rig.run(0.15)
    rig.held = {"a"}
    rig.run(seconds)
    gap = rig.goal["a"] - rig.pos["a"]
    return gap, rig


def test_a_short_grab_leaves_only_the_spare_error():
    gap, _ = _caught_up_after_hold(0.5)
    assert 0.0 < gap <= SPARE + 0.1, gap


def test_a_long_block_leaves_at_most_spare_plus_the_cap():
    gap, _ = _caught_up_after_hold(30.0)
    assert SPARE + 1.0 < gap <= SPARE + HOLD_MAX + 0.1, gap


def test_it_learns_nothing_while_sensed_as_held():
    rig = Rig()
    rig.run(0.15)
    rig.held = {"a"}
    rig.gov.set_condition("held")
    rig.run(20.0)
    rig.gov.clear_condition("held")
    rig.held = set()
    start = rig.pos["a"]
    rig.tick(40.0)
    assert rig.goal["a"] - start <= SPARE + 0.5


def test_the_holding_error_falls_away_once_the_joint_follows_freely():
    rig = Rig({"a": 18.0})
    rig.run(10.0)
    rig.need["a"] = 0.0
    rig.run(10.0)
    rig.held = {"a"}
    rig.run(0.5, target=0.0)
    assert abs(rig.goal["a"] - rig.pos["a"]) <= SPARE + 0.1


def test_a_joint_with_no_holding_allowance_behaves_as_before():
    rig = Rig({"a": 13.0}, hold_max=0.0)
    rig.run(10.0)
    assert rig.pos["a"] < 2.0


def test_a_load_past_the_cap_does_not_make_the_command_saw():
    rig = Rig({"a": 40.0})
    rig.run(20.0)
    seen = []
    for _ in range(100):
        rig.tick(40.0)
        seen.append(rig.goal["a"])
    assert max(seen) - min(seen) <= 0.05, (min(seen), max(seen))


def test_a_hand_push_and_a_reversed_target_never_throw_a_command():
    rig = Rig(names=("a", "b"))
    rig.run(10.0)
    for targets in ({"a": 40.01, "b": 0.0}, {"a": 40.0, "b": 30.0}, {"a": -40.0, "b": 40.0}):
        rig.pos["a"] -= 20.0
        for _ in range(200):
            rig.now += TICK
            out = rig.gov.step(targets, dict(rig.pos))
            assert all(-45.0 <= v <= 45.0 for v in out.values()), out  # a reversal may overshoot a little, as the acceleration limit allows


def test_a_blocked_joint_with_a_reversed_target_stays_within_spare_and_the_cap():
    rig = Rig()
    rig.run(0.15)
    rig.held = {"a"}
    rig.run(30.0)
    for target in (-40.0, 40.0, -40.0, 40.0):
        for _ in range(100):
            rig.tick(target)
            assert abs(rig.goal["a"] - rig.pos["a"]) <= SPARE + HOLD_MAX + 0.5, rig.goal


def test_unequal_targets_in_a_group_still_get_there_under_load():
    rig = Rig({"a": 16.0, "b": 9.0}, names=("a", "b", "c"))
    goals = {"a": 40.0, "b": 30.0, "c": -20.0}
    for _ in range(int(15.0 / TICK)):
        rig.now += TICK
        out = rig.gov.step(goals, dict(rig.pos))
        for n in rig.names:
            error = out[n] - rig.pos[n]
            drive = abs(error) - rig.need[n]
            if drive > 0.0:
                rig.pos[n] += min(min(drive * 19.0, 250.0) * TICK, drive) * (1 if error > 0 else -1)
    assert rig.pos["a"] >= 23.0 and rig.pos["b"] >= 20.0 and rig.pos["c"] <= -19.0, rig.pos


def test_hold_is_dropped_when_held_even_for_a_joint_not_commanded_then():
    rig = Rig(names=("a", "b"))
    rig.run(0.15)
    rig.held = {"a"}
    rig.run(10.0)
    rig.gov.set_condition("held")
    assert all(state.hold == 0.0 for state in rig.gov._state.values())


def test_only_a_joint_that_is_not_following_is_reported_as_stalled():
    """A late position read makes a healthy motor look far behind: the command is pulled back, but nobody is holding the joint."""
    rig = Rig()
    reads = [0.0] * 7  # 0.12 s old
    for _ in range(100):
        rig.now += TICK
        out = rig.gov.step({"a": 60.0}, {"a": reads[-7]})["a"]
        reads.append(reads[-1] + (out - reads[-1]) * TICK / 0.08)
    assert rig.gov.take_rebased(), "this motor is pulled back, or the test proves nothing"
    assert rig.gov.take_stalled() == {}


def test_a_held_joint_is_reported_as_stalled_and_taken_once():
    _, rig = _caught_up_after_hold(2.0)
    assert rig.gov.take_stalled()["a"] >= SPARE
    assert rig.gov.take_stalled() == {}


def test_a_joint_pushed_back_is_reported_as_stalled():
    rig = Rig()
    rig.run(0.3)
    rig.held = {"a"}  # the hand moves it; the motor itself does not
    for _ in range(50):
        rig.pos["a"] -= 1.0
        rig.tick(40.0)
    assert rig.gov.take_stalled()["a"] >= SPARE
