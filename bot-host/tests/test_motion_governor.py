"""The one motion governor: every declared actuator has a speed and an acceleration limit that no sequence of calls can break."""

import math
import random

import pytest

from maipai_bot_host.motion_governor import CONDITIONS, Actuator, Coupled, MotionGovernor, Profile

ACTUATORS = (Actuator("neck", 60.0, 300.0, group="head"), Actuator("tilt", 30.0, 150.0, group="head"), Actuator("arm", 90.0, 200.0))


class Clock:
    def __init__(self):
        self.now = 100.0

    def __call__(self):
        return self.now


def make(**kwargs):
    clock = Clock()
    return MotionGovernor(ACTUATORS, default_speed=45.0, default_accel=100.0, clock=clock, **kwargs), clock


def test_first_step_holds_where_the_robot_is():
    gov, _ = make()
    assert gov.step({"neck": 90.0}, {"neck": 5.0}) == {"neck": 5.0}


def drive(gov, clock, name, target=1000.0, ticks=100, at=0.0):
    """Stream one target at 50 Hz and return the fastest speed of the last tick and where it got."""
    speed = 0.0
    for _ in range(ticks):
        new = gov.step({name: target}, {name: at})[name]
        speed, at = abs(new - at) / 0.02, new
        clock.now += 0.02
    return speed, at


def test_an_actuator_nobody_listed_gets_the_bot_wide_maximum():
    gov, clock = make()
    speed, _ = drive(gov, clock, "tail")
    assert speed == pytest.approx(45.0)


def test_an_override_may_be_lower_or_higher_than_the_bot_wide_maximum():
    gov, clock = make()
    assert drive(gov, clock, "tilt")[0] == pytest.approx(30.0)
    assert drive(gov, clock, "arm")[0] == pytest.approx(90.0)


LOOK = Profile("riding", "the bot rides in a moving vehicle", 60.0, {"neck": 120.0})


def test_a_named_exception_changes_only_its_actuator_and_ends_by_itself():
    gov, clock = make(profiles=(LOOK,))
    assert gov.active() == []
    gov.enter("riding", seconds=10.0)
    assert gov.active() == ["riding"]
    speed, at = drive(gov, clock, "neck")
    assert speed == pytest.approx(120.0)
    assert drive(gov, clock, "tail")[0] == pytest.approx(45.0)
    clock.now += 10.0
    assert gov.active() == []
    assert drive(gov, clock, "neck", at=at)[0] == pytest.approx(60.0)


def test_an_exception_cannot_outlast_its_declared_time():
    gov, clock = make(profiles=(LOOK,))
    gov.enter("riding", seconds=1e9)
    clock.now += 60.1
    assert gov.active() == []
    gov.enter("riding")
    gov.leave("riding")
    assert gov.speed("neck") == 60.0


def test_only_declared_exceptions_exist():
    gov, _ = make(profiles=(LOOK,))
    with pytest.raises(ValueError, match="party"):
        gov.enter("party")
    with pytest.raises(ValueError, match="nek"):
        make(profiles=(Profile("typo", "never", 1.0, {"nek": 10.0}),))
    for bad in (math.inf, 0.0, math.nan):
        with pytest.raises(ValueError):
            make(profiles=(Profile("x", "never", bad, {"neck": 1.0}),))
        with pytest.raises(ValueError):
            make(profiles=(Profile("x", "never", 1.0, {"neck": bad}),))


def test_of_two_exceptions_on_one_actuator_the_lower_limit_wins():
    gov, _ = make(profiles=(LOOK, Profile("child", "a child is near", 60.0, {"neck": 20.0})))
    gov.enter("riding")
    gov.enter("child")
    assert gov.speed("neck") == 20.0


@pytest.mark.parametrize("bad", [math.nan, math.inf])
def test_a_target_that_is_not_a_number_is_refused(bad):
    gov, _ = make()
    with pytest.raises(ValueError):
        gov.step({"neck": bad}, {"neck": 0.0})


def test_a_first_step_without_a_measured_position_is_refused():
    gov, _ = make()
    with pytest.raises(ValueError, match="neck"):
        gov.step({"neck": 1.0}, {})


@pytest.mark.parametrize("limits", [(0.0, 1.0), (1.0, 0.0), (math.inf, 1.0), (1.0, math.nan)])
def test_every_declaration_needs_real_limits(limits):
    with pytest.raises(ValueError):
        MotionGovernor([Actuator("x", *limits)], default_speed=1.0, default_accel=1.0)
    with pytest.raises(ValueError):
        MotionGovernor(default_speed=limits[0], default_accel=limits[1])


def test_it_arrives_and_stays_without_overshoot():
    gov, clock = make()
    at = 0.0
    seen = []
    for _ in range(300):
        at = gov.step({"arm": 40.0}, {"arm": at})["arm"]
        seen.append(at)
        clock.now += 0.02
    assert at == pytest.approx(40.0, abs=0.01)
    assert max(seen) <= 40.01
    assert gov.settled


def test_a_group_moves_together():
    gov, clock = make()
    out = {"neck": 0.0, "tilt": 0.0}
    for _ in range(50):
        out = gov.step({"neck": 40.0, "tilt": 40.0}, out)
        assert out["neck"] == pytest.approx(out["tilt"], abs=1e-6)
        clock.now += 0.02


@pytest.mark.parametrize("seed", range(40))
def test_no_sequence_of_calls_exceeds_a_limit(seed):
    """Random targets, call rates, stalls, subsets and resets: speed and acceleration stay within the declaration."""
    rng = random.Random(seed)
    gov, clock = make()
    position = {a.name: 0.0 for a in ACTUATORS}
    velocity = {a.name: 0.0 for a in ACTUATORS}
    stamp = dict.fromkeys(position, None)
    targets = dict.fromkeys(position, 0.0)
    for _ in range(3000):
        clock.now += rng.choice([0.0, 0.0001, 0.002, 0.02, 0.02, 0.05, 0.3, 5.0])
        if rng.random() < 0.01:
            gov.reset()
            stamp = dict.fromkeys(position, None)
        names = rng.sample(sorted(position), rng.randint(1, 3))
        for name in names:
            if rng.random() < 0.15:
                targets[name] = rng.choice([-1e6, -180.0, -1.0, 0.0, 1.0, 180.0, 1e6])
        out = gov.step({n: targets[n] for n in names}, position)
        for a in ACTUATORS:
            if a.name not in out:
                continue
            moved = out[a.name] - position[a.name]
            if stamp[a.name] is None:
                assert moved == 0.0
                velocity[a.name], stamp[a.name] = 0.0, clock.now
                continue
            gap = clock.now - stamp[a.name]
            dt = min(gap, 0.1)
            assert abs(moved) <= a.max_speed * dt + 1e-9
            if dt > 0:
                before = 0.0 if gap > 0.1 else velocity[a.name]
                assert abs(moved / dt - before) <= a.max_accel * dt + 1e-6
                velocity[a.name], stamp[a.name] = moved / dt, clock.now
            position[a.name] = out[a.name]


def test_a_coupled_limit_slows_the_whole_set():
    """A limit on what several actuators do together (a head turned by several motors) scales them as one."""
    together = Coupled("head", ("neck", "tilt"), measure=lambda a, b: 3.0 * abs(b["neck"] - a["neck"]), max_speed=60.0)
    gov, clock = make(coupled=(together,))
    out = {"neck": 0.0, "tilt": 0.0}
    for _ in range(200):
        new = gov.step({"neck": 100.0, "tilt": 50.0}, out)
        assert together.measure(out, new) <= 60.0 * 0.02 + 1e-9
        out = new
        clock.now += 0.02
    assert out["neck"] > 0.0


def test_the_top_speed_seen_is_reported_and_cleared():
    gov, clock = make()
    at = 0.0
    for _ in range(100):
        at = gov.step({"arm": 1000.0}, {"arm": at})["arm"]
        clock.now += 0.02
    assert gov.take_peaks()["arm"] == pytest.approx(90.0)
    assert gov.take_peaks() == {}


def test_a_standing_condition_halves_every_speed_until_it_is_cleared():
    gov, clock = make()
    assert gov.conditions() == {}
    gov.set_condition("low_battery")
    assert gov.conditions() == {"low_battery": 0.5}
    speed, at = drive(gov, clock, "neck")
    assert speed == pytest.approx(30.0)
    assert drive(gov, clock, "tail")[0] == pytest.approx(22.5)
    clock.now += 1e6
    assert gov.conditions() == {"low_battery": 0.5}
    gov.clear_condition("low_battery")
    gov.clear_condition("low_battery")
    assert gov.conditions() == {}
    assert drive(gov, clock, "neck", at=at)[0] == pytest.approx(60.0)


def test_a_condition_with_scale_zero_holds_every_actuator_where_it_is():
    gov, clock = make()
    _, at = drive(gov, clock, "arm", ticks=20)
    gov.set_condition("held")
    assert gov.speed("arm") == 0.0
    for _ in range(20):
        assert gov.step({"arm": 1000.0, "tail": 50.0}, {"arm": at, "tail": 3.0}) == {"arm": at, "tail": 3.0}
        clock.now += 0.02
    assert not gov.settled
    gov.clear_condition("held")
    assert drive(gov, clock, "arm", at=at)[1] > at


def test_only_the_shared_condition_names_exist_and_a_scale_is_zero_to_one():
    gov, _ = make()
    assert CONDITIONS == {
        "low_battery": 0.5,
        "critical_battery": 0.0,
        "held": 0.0,
        "fallen": 0.0,
        "leaning": 0.4,
        "hot": 0.5,
        "quiet_hours": 0.6,
    }
    with pytest.raises(ValueError, match="sleepy"):
        gov.set_condition("sleepy")
    with pytest.raises(ValueError, match="sleepy"):
        gov.clear_condition("sleepy")
    for bad in (-0.1, 1.1, math.nan, math.inf):
        with pytest.raises(ValueError):
            gov.set_condition("hot", bad)
    gov.set_condition("hot", 0.25)
    assert gov.conditions() == {"hot": 0.25}


def test_of_several_conditions_and_a_timed_exception_the_lowest_wins():
    gov, clock = make(profiles=(LOOK,))
    gov.enter("riding")
    gov.set_condition("quiet_hours")
    assert gov.speed("neck") == pytest.approx(72.0)
    gov.set_condition("leaning")
    assert gov.speed("neck") == pytest.approx(48.0)
    assert drive(gov, clock, "neck")[0] == pytest.approx(48.0)
    gov.leave("riding")
    assert gov.speed("neck") == pytest.approx(24.0)


def test_a_condition_slows_a_coupled_limit_too():
    together = Coupled("head", ("neck", "tilt"), measure=lambda a, b: 3.0 * abs(b["neck"] - a["neck"]), max_speed=60.0)
    gov, clock = make(coupled=(together,))
    gov.set_condition("low_battery")
    assert gov.speed("head") == 30.0
    out = {"neck": 0.0, "tilt": 0.0}
    for _ in range(200):
        new = gov.step({"neck": 100.0, "tilt": 50.0}, out)
        assert together.measure(out, new) <= 30.0 * 0.02 + 1e-9
        out = new
        clock.now += 0.02
    assert out["neck"] > 0.0
