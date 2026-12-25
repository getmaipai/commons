"""Shared motor fault rule (capability motor_fault) and restart backoff: moved from the Reachy agent, its tests with it."""

from maipai_bot_host.presence import motor_fault as mf


class Clock:
    t = 100.0

    def __call__(self):
        return self.t


def guard():
    clock, stops, asks = Clock(), [], []
    g = mf.MotorFault(
        lambda ids: stops.append(ids), lambda motors: asks.append(motors), clock=clock, light_motors=("right_antenna", "left_antenna")
    )
    return g, clock, stops, asks


def run(g, clock, seconds, motor="right_antenna"):
    for _ in range(seconds):
        clock.t += 1
        g.seen(motor)
        g.tick()


def test_it_stops_a_light_motor_at_once_and_asks_only_if_it_stays_stuck():
    g, clock, stops, asks = guard()
    g.seen("right_antenna")
    assert stops == [["right_antenna"]] and asks == []
    run(g, clock, 12)
    assert asks == [["right_antenna"]] and g.faulted


def test_thirteen_minutes_of_errors_never_loops():
    g, clock, stops, asks = guard()
    run(g, clock, 806)
    assert len(asks) == 1
    assert len(stops) <= 806 // mf.RESTOP_S + 1


def test_it_asks_again_after_half_an_hour_and_clears_when_the_errors_stop():
    g, clock, stops, asks = guard()
    run(g, clock, 12)
    run(g, clock, mf.HELP_EVERY_S)
    assert len(asks) == 2
    clock.t += mf.QUIET_S + 1
    g.tick()
    assert not g.faulted


def test_a_fault_that_stops_by_itself_asks_for_nothing():
    g, clock, stops, asks = guard()
    g.seen("right_antenna")
    for _ in range(int(mf.QUIET_S) + 5):
        clock.t += 1
        g.tick()
    assert asks == [] and not g.faulted


def test_any_other_motor_turns_every_motor_off_and_a_bot_with_no_light_motors_always_does():
    g, _, stops, _ = guard()
    g.seen("stewart_3")
    assert stops == [None]
    stops2 = []
    plain = mf.MotorFault(stops2.append, lambda m: None, clock=Clock())
    plain.seen("right_antenna")
    assert stops2 == [None]


def test_a_stopped_motor_loop_is_restarted_and_a_loop_that_keeps_stopping_is_tried_less_often():
    now, report, restarts, lines = [0.0], [{"state": "error", "error": "Motor communication error!"}], [], []
    guard = mf.RestartBackoff(lambda: report[0], lambda: restarts.append(now[0]), lines.append, clock=lambda: now[0])
    for second in range(0, 200):
        now[0] = float(second)
        guard.down()
    assert restarts == [5.0, 10.0, 20.0, 40.0, 80.0, 160.0]
    assert "Motor communication error!" in lines[0] and "try 1" in lines[0]
    report[0] = {"state": "running"}
    for second in range(200, 400):
        now[0] = float(second)
        guard.well()
    report[0] = {"state": "error", "error": "again"}
    for second in range(400, 410):
        now[0] = float(second)
        guard.down()
    assert restarts[-1] == 405.0


def test_a_supervisor_that_is_starting_or_away_is_left_alone():
    now, restarts = [0.0], []

    def away():
        raise OSError("connection refused")

    for status in (lambda: {"state": "starting"}, away):
        guard = mf.RestartBackoff(status, lambda: restarts.append(1), lambda line: None, clock=lambda: now[0])
        for second in range(60):
            now[0] = float(second)
            guard.down()
    assert restarts == []
