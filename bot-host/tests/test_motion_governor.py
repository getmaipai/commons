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


# --- a hand on the actuator, and the log of what was slowed (bot-host 0.94.0) -------------------------------------------------

HAND = (Actuator("antenna", 40.0, 150.0, max_lead=8.0),)


def hand_gov():
    clock = Clock()
    return MotionGovernor(HAND, default_speed=120.0, default_accel=700.0, clock=clock), clock


def test_a_command_never_runs_ahead_of_a_held_actuator_so_it_cannot_whip_when_let_go():
    gov, clock = hand_gov()
    at, held, sent = 0.0, 0.0, []
    gov.step({"antenna": 0.0}, {"antenna": 0.0})
    for tick in range(200):  # the caller asks for 90 degrees; a hand holds the antenna at 5
        clock.now += 0.02
        held = 5.0
        sent.append(gov.step({"antenna": 90.0}, {"antenna": held})["antenna"])
    assert max(abs(s - held) for s in sent) <= 8.0 + 40.0 * 0.02 + 1e-6  # the command stayed within its lead of the hand
    assert gov.take_rebased()["antenna"] > 0.0
    # the hand lets go: the antenna is where the command is, and from there it goes at the limit, not in one jump
    last, at = sent[-1], sent[-1]
    for _ in range(40):
        clock.now += 0.02
        new = gov.step({"antenna": 90.0}, {"antenna": at})["antenna"]
        assert abs(new - last) / 0.02 <= 40.0 + 1e-6
        last = at = new


def test_an_actuator_with_no_lead_is_not_pulled_back():
    gov, clock = make()
    gov.step({"arm": 0.0}, {"arm": 0.0})
    for _ in range(20):
        clock.now += 0.02
        gov.step({"arm": 50.0}, {"arm": 0.0})
    assert gov.take_rebased() == {}


def test_a_move_that_was_stretched_is_reported_with_the_speed_asked_and_the_limit():
    gov, clock = hand_gov()
    gov.step({"antenna": 0.0}, {"antenna": 0.0})
    clock.now += 0.02
    gov.step({"antenna": 90.0}, {"antenna": 0.0})  # 90 degrees in one 20 ms tick: 4500 degrees a second
    asked, limit = gov.take_limited()["antenna"]
    assert asked == pytest.approx(4500.0) and limit == 40.0
    assert gov.take_limited() == {}  # taken once
    for _ in range(50):  # a request inside the limit is not reported
        clock.now += 0.02
        gov.step({"antenna": 0.0}, {"antenna": 0.0})
    gov.take_limited()
    clock.now += 0.02
    gov.step({"antenna": 0.0}, {"antenna": 0.0})
    assert gov.take_limited() == {}


def test_a_clock_that_jumps_forward_cannot_make_a_move_shorter():
    gov, clock = hand_gov()
    gov.step({"antenna": 0.0}, {"antenna": 0.0})
    clock.now += 0.02
    gov.step({"antenna": 90.0}, {"antenna": 0.0})
    clock.now += 3600.0  # an hour in one tick
    new = gov.step({"antenna": 90.0}, {"antenna": 0.0})["antenna"]
    assert new <= 40.0 * 0.1 + 1e-6 + 1.0  # one tick of at most max_tick (0.1 s) at the limit, no more


def test_a_limit_without_a_real_number_is_refused():
    with pytest.raises(ValueError):
        MotionGovernor((Actuator("a", max_lead=0.0),), default_speed=1.0, default_accel=1.0)


def follow(gov, clock, lag_s, seconds, target=165.0, hold_after=None):
    """A motor that trails its command by a first-order lag, as a real one does. Returns (time to arrive, measured, rebased gaps)."""
    measured, arrived, rebased = 0.0, None, {}
    gov.step({"a": target}, {"a": 0.0})
    for i in range(int(seconds / 0.02)):
        command = gov.step({"a": target}, {"a": measured})["a"]
        rebased.update(gov.take_rebased())
        if hold_after is None or i * 0.02 < hold_after:
            measured += (command - measured) * 0.02 / lag_s
        clock.now += 0.02
        if arrived is None and abs(target - measured) < 2.0:
            arrived = i * 0.02
    return arrived, measured, rebased


def test_a_motor_that_trails_its_command_is_not_taken_for_a_hand():
    """The sleep move took 32 s instead of 3: tracking lag at 60 deg/s beat a 4 degree lead, so the command was reset to the motor every tick."""
    clock = Clock()
    gov = MotionGovernor((Actuator("a", 60.0, 240.0, max_lead=4.0, lead_lag=0.2),), default_speed=60.0, default_accel=240.0, clock=clock)
    arrived, _, rebased = follow(gov, clock, lag_s=0.1, seconds=8.0)
    assert not rebased
    assert arrived is not None and arrived < 5.0  # 165 degrees at 60 deg/s is 2.75 s, plus the motor's lag


def test_without_lead_lag_the_same_motor_is_reset_over_and_over():
    clock = Clock()
    gov = MotionGovernor((Actuator("a", 60.0, 240.0, max_lead=4.0),), default_speed=60.0, default_accel=240.0, clock=clock)
    arrived, _, rebased = follow(gov, clock, lag_s=0.1, seconds=8.0)
    assert rebased  # the old behaviour, kept when lead_lag is 0


def test_a_held_moving_actuator_still_cannot_run_ahead_by_more_than_the_lead_and_its_lag():
    clock = Clock()
    gov = MotionGovernor((Actuator("a", 60.0, 240.0, max_lead=4.0, lead_lag=0.2),), default_speed=60.0, default_accel=240.0, clock=clock)
    _, measured, rebased = follow(gov, clock, lag_s=0.1, seconds=6.0, hold_after=1.0)
    assert rebased and max(rebased.values()) <= 4.0 + 60.0 * 0.2 + 3.0
    command = gov.step({"a": 165.0}, {"a": measured})["a"]
    assert abs(command - measured) <= 4.0 + 60.0 * 0.2 + 1.0


@pytest.mark.parametrize("bad", [-0.1, math.nan, math.inf])
def test_an_invalid_lead_lag_is_refused(bad):
    with pytest.raises(ValueError, match="lead_lag"):
        MotionGovernor((Actuator("a", 60.0, 240.0, max_lead=4.0, lead_lag=bad),), default_speed=60.0, default_accel=240.0)


def test_a_hand_that_holds_an_actuator_from_the_start_leaves_it_only_the_still_lead():
    """The allowance for tracking lag counts only the speed the motor really moves at: a held one moves at none."""
    clock = Clock()
    gov = MotionGovernor((Actuator("a", 60.0, 240.0, max_lead=4.0, lead_lag=0.2),), default_speed=60.0, default_accel=240.0, clock=clock)
    _, measured, rebased = follow(gov, clock, lag_s=0.1, seconds=3.0, hold_after=0.0)
    assert rebased and max(rebased.values()) <= 4.0 + 240.0 * 0.2 * 0.5 * 0.2 + 2.0
    assert abs(gov.step({"a": 165.0}, {"a": measured})["a"] - measured) <= 4.0 + 240.0 * 0.2 * 0.5 * 0.2 + 1.0


# --- a motor with real tracking lag, and a hand: the rebase must never fire on the first and always on the second -----------------------

TICK = 0.02
LIMITS = {"antenna": (60.0, 240.0, 4.0), "head": (120.0, 700.0, 10.0)}


def lagged(kind, lead_lag=0.2):
    speed, accel, lead = LIMITS[kind]
    clock = Clock()
    gov = MotionGovernor(
        (Actuator("a", speed, accel, max_lead=lead, lead_lag=lead_lag),), default_speed=speed, default_accel=accel, clock=clock
    )
    return gov, clock, speed, accel


def drive_motor(gov, clock, target, seconds, lag_s=0.1, hand=None, start=0.0):
    """Stream a target at 50 Hz to a first-order motor. hand(t, measured) may return a position the joint is forced to (a hand), or None.
    Returns rows (t, command, measured) and the rebased gaps."""
    measured = start
    gov.step({"a": start}, {"a": measured})
    rows, rebased = [], {}
    for i in range(int(seconds / TICK)):
        t = i * TICK
        command = gov.step({"a": target(t) if callable(target) else target}, {"a": measured})["a"]
        for k, v in gov.take_rebased().items():
            rebased[k] = max(rebased.get(k, 0.0), v)
        forced = hand(t, measured) if hand else None
        measured = forced if forced is not None else measured + (command - measured) * TICK / lag_s
        rows.append((t, command, measured))
        clock.now += TICK
    return rows, rebased


def window_speed(rows, column, window=0.25, since=0.0):
    pts = (
        [(t, r[column]) for t, *r in ((r[0], r[1], r[2]) for r in rows) if t >= since]
        if False
        else [(r[0], r[column]) for r in rows if r[0] >= since]
    )
    gap = max(1, round(window / TICK))
    return max((abs(b[1] - a[1]) / (b[0] - a[0]) for a, b in zip(pts, pts[gap:])), default=0.0)


@pytest.mark.parametrize("kind, travel, longest", [("antenna", 165.0, 5.0), ("head", 20.0, 1.0), ("head", 60.0, 1.6)])
def test_real_tracking_lag_never_triggers_the_rebase_and_a_move_takes_the_time_the_limits_allow(kind, travel, longest):
    """The 165 degree antenna sleep, a 20 degree head nod and a 60 degree head turn: no hand is reported, and each arrives in time."""
    gov, clock, speed, accel = lagged(kind)
    rows, rebased = drive_motor(gov, clock, travel, 8.0)
    assert not rebased, f"tracking lag was taken for a hand: {rebased}"
    arrived = next(t for t, _, m in rows if abs(travel - m) < 2.0)
    assert arrived <= longest
    assert window_speed(rows, 1) <= speed * 1.05  # the command never beats the limit


@pytest.mark.parametrize("hold_from, hold_for", [(0.0, 1.0), (0.0, 4.0), (0.6, 1.0), (1.2, 0.5), (1.2, 3.0), (2.0, 2.0)])
@pytest.mark.parametrize("kind", ["antenna", "head"])
def test_a_hand_that_holds_a_joint_stops_the_command_and_the_joint_cannot_exceed_its_limits_on_release(kind, hold_from, hold_for):
    """Holds that start at rest and mid-move, short and long. While held the command stays within the still lead of the joint; after the
    release the command's speed and acceleration stay inside the limits, and the joint comes home."""
    gov, clock, speed, accel = lagged(kind)
    lead = LIMITS[kind][2]
    floor = accel * 0.2 * 0.5 * 0.2  # the start-of-move allowance: half a lag of full acceleration, times the lag
    held_at = {}

    def hand(t, measured):
        if hold_from <= t < hold_from + hold_for:
            held_at.setdefault("p", measured)
            return held_at["p"]
        return None

    rows, rebased = drive_motor(gov, clock, 165.0 if kind == "antenna" else 240.0, 12.0, hand=hand)
    travel = 165.0 if kind == "antenna" else 240.0
    if hold_from < travel / speed - 0.3:
        assert rebased, "a hand held a joint that was still being commanded, and nothing noticed"
    held = [(c, m) for t, c, m in rows if hold_from + 0.5 <= t < hold_from + hold_for]
    assert all(abs(c - m) <= lead + floor + 2.0 for c, m in held), "the command ran ahead of a held joint"
    after = hold_from + hold_for
    assert window_speed(rows, 1, since=after) <= speed * 1.05
    assert window_speed(rows, 2, since=after + 0.25) <= speed * 1.1
    joint = [(rows[i + 1][2] - rows[i][2]) / TICK for i in range(len(rows) - 1) if rows[i][0] >= after + 0.1]
    assert max((abs(b - a) / TICK for a, b in zip(joint, joint[1:])), default=0.0) <= accel * 1.1  # the joint's own acceleration
    assert abs(rows[-1][2] - (165.0 if kind == "antenna" else 240.0)) < 2.0


@pytest.mark.parametrize("along", [False, True])
def test_a_joint_pushed_against_its_motion_or_along_it_is_rebased_and_cannot_whip(along):
    """A hand pushes the joint at 40 deg/s against the move, or 40 deg/s further along it: the command follows the joint, not the other way."""
    gov, clock, speed, accel = lagged("antenna")
    sign = 1.0 if along else -1.0
    start = {}

    def hand(t, measured):
        if 1.0 <= t < 2.5:
            start.setdefault("p", measured)
            return start["p"] + sign * 40.0 * (t - 1.0)
        return None

    rows, rebased = drive_motor(gov, clock, 165.0, 9.0, hand=hand)
    assert rebased
    pushed = [(c, m) for t, c, m in rows if 1.3 <= t < 2.5]
    assert all(
        abs(c - m) <= LIMITS["antenna"][2] + (12.0 if along else 6.0) for c, m in pushed
    )  # a moving hand: the command trails it by about a step
    assert window_speed(rows, 1, since=2.5) <= speed * 1.05
    assert abs(rows[-1][2] - 165.0) < 2.0


def saturating_motor(gov, clock, target, seconds, top=55.0, lag_s=0.1, hand=None):
    """A motor that cannot follow the limit: speed is the gap over lag_s but never above `top` (the robot's head measured 44 to 104 deg/s
    against a 120 deg/s command on 2026-12-25 and trailed it by 13 to 16 degrees). Returns (rows, rebased)."""
    measured = 0.0
    gov.step({"a": 0.0}, {"a": 0.0})
    rows, rebased = [], {}
    for i in range(int(seconds / TICK)):
        t = i * TICK
        command = gov.step({"a": target}, {"a": measured})["a"]
        for k, v in gov.take_rebased().items():
            rebased[k] = max(rebased.get(k, 0.0), v)
        forced = hand(t, measured) if hand else None
        if forced is not None:
            measured = forced
        else:
            speed = max(-top, min(top, (command - measured) / lag_s))
            measured += speed * TICK
        rows.append((t, command, measured))
        clock.now += TICK
    return rows, rebased


@pytest.mark.parametrize("kind, travel, top", [("head", 60.0, 55.0), ("head", 20.0, 55.0), ("head", 100.0, 80.0), ("antenna", 165.0, 45.0)])
def test_a_motor_that_cannot_keep_up_with_the_limit_is_followed_at_its_own_speed_not_restarted_from_rest(kind, travel, top):
    """The 25 s sleep stop: the head motors trailed a 120 deg/s command by 13 to 16 degrees, the rebase fired every tick and zeroed the
    command's speed, so the move crawled. The command must instead hold its lead over the motor and let the motor run at its own best."""
    gov, clock, speed, accel = lagged(kind, 0.1)
    lead = LIMITS[kind][2]
    rows, rebased = saturating_motor(gov, clock, travel, 12.0, top=top)
    arrived = next((t for t, _, m in rows if abs(travel - m) < 2.0), None)
    assert arrived is not None and arrived <= travel / (top * 0.8) + 1.0, f"arrived after {arrived}"  # near the motor's own best time
    assert max(abs(c - m) for _, c, m in rows) <= lead + 0.1 * speed + 1.0  # and the command never ran away from it
    assert window_speed(rows, 1) <= speed * 1.05


def test_a_hand_holding_a_saturated_motor_still_stops_the_command():
    gov, clock, speed, accel = lagged("head", 0.1)
    held = {}

    def hand(t, measured):
        if 0.5 <= t < 3.0:
            held.setdefault("p", measured)
            return held["p"]
        return None

    rows, rebased = saturating_motor(gov, clock, 100.0, 8.0, top=55.0, hand=hand)
    assert rebased
    assert all(abs(c - m) <= 10.0 + 0.1 * 35.0 + 1.5 for t, c, m in rows if 0.8 <= t < 3.0)
    assert abs(rows[-1][2] - 100.0) < 2.0 and window_speed(rows, 1, since=3.0) <= speed * 1.05 + 22.0


def delayed_motor(gov, clock, target, seconds, top, lag_s=0.08, dead_s=0.12):
    """A motor whose position reaches the governor `dead_s` late (the read is old by then) and follows its goal with `lag_s`."""
    from collections import deque

    pos = 0.0
    history = deque([0.0] * (round(dead_s / TICK) + 1))
    gov.step({"a": 0.0}, {"a": 0.0})
    rows = []
    for i in range(int(15.0 / TICK)):
        command = gov.step({"a": target}, {"a": history[0]})["a"]
        pos += max(-top, min(top, (command - pos) / lag_s)) * TICK
        history.append(pos)
        history.popleft()
        rows.append((i * TICK, command, pos))
        clock.now += TICK
    return rows


@pytest.mark.parametrize(
    "kind, travel, top, longest", [("antenna", 165.0, 70.0, 6.0), ("head", 60.0, 110.0, 1.5), ("head", 60.0, 60.0, 2.0)]
)
def test_a_motor_whose_reading_arrives_late_does_not_make_the_move_crawl(kind, travel, top, longest):
    """The 25 s sleep stop (2026-12-25): with a late reading the gap at the limit beat the lead at the start of every ramp, the command was
    snapped back and its speed zeroed, and the move never got going (this antenna never arrived in 15 s)."""
    gov, clock, speed, accel = lagged(kind, 0.1)
    rows = delayed_motor(gov, clock, travel, 15.0, top)
    arrived = next((t for t, _, m in rows if abs(travel - m) < 2.0), None)
    assert arrived is not None and arrived <= longest, f"arrived after {arrived}"
