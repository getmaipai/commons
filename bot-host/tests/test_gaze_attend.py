"""HUM-95b: Attention uses the interest chooser when the setting is on, and the body only performs the cue."""

from __future__ import annotations

import math
import random

from maipai_bot_host.expression.idle import IdleLevel
from maipai_bot_host.hal.seam import AntennaPositions, HeadPose
from maipai_bot_host.presence.attention import Attention
from maipai_bot_host.presence.gaze_attend import GazeInterest
from maipai_bot_host.presence.gaze_interest import SceneObject
from maipai_bot_host.presence.observations import PresenceObservation


class FakeEngine:
    def __init__(self) -> None:
        self.gaze: list[tuple[float, float]] = []
        self.cleared = 0

    def set_gaze(self, pose: HeadPose, body_yaw: float) -> None:
        self.gaze.append((pose.yaw, body_yaw))

    def clear_gaze(self) -> None:
        self.cleared += 1

    def set_idle(self, pose: HeadPose, antennas: AntennaPositions | None) -> None:
        pass

    def clear_idle(self) -> None:
        pass


class Clock:
    t = 100.0

    def __call__(self) -> float:
        return self.t


def _obs(clock: Clock, face: tuple[float, float] | None = None) -> PresenceObservation:
    return PresenceObservation(
        t_received_ns=int(clock.t * 1e9),
        face_detected=face is not None,
        face_x=face[0] if face else None,
        face_y=face[1] if face else None,
        faces=(face,) if face else (),
    )


def _make(enabled: bool, interest_on: bool = True):
    clock = Clock()
    engine = FakeEngine()
    gi = GazeInterest(enabled=lambda: enabled, rng=random.Random(1)) if interest_on else None
    att = Attention(engine, clock=clock, level_provider=lambda: "calm" if True else IdleLevel, rng=random.Random(0), interest=gi)
    return clock, engine, att, gi


def _run(clock, att, seconds, face=None, dt=0.1):
    for _ in range(int(seconds / dt)):
        clock.t += dt
        att.step(_obs(clock, face))


def test_no_face_and_nothing_detected_never_sweeps_when_on():
    clock, engine, att, _ = _make(True)
    _run(clock, att, 40.0)  # nothing ever seen
    assert engine.gaze == [], "no look-around at an empty room"


def test_legacy_look_around_still_runs_when_off():
    clock, engine, att, _ = _make(False)
    _run(clock, att, 2.0, face=(0.4, 0.0))
    _run(clock, att, 15.0)  # face lost: the old ladder, with its one look-around
    assert any(abs(yaw) > math.radians(10) for yaw, _ in engine.gaze)


def test_detected_static_object_gets_a_held_look_then_it_leaves():
    clock, engine, att, gi = _make(True)
    bearing = math.radians(-35)
    for _ in range(300):
        clock.t += 0.1
        gi.note_object(SceneObject(id="art", kind="item", item="family_photo", bearing_rad=bearing, seen_at=clock.t - 3.0))
        att.step(_obs(clock))
    yaws = [yaw for yaw, _ in engine.gaze]
    assert yaws and min(abs(y - bearing) for y in yaws) < math.radians(3)


def test_a_vanished_object_is_not_stared_at():
    clock, engine, att, gi = _make(True)
    bearing = math.radians(40)
    gi.note_object(SceneObject(id="pet", kind="pet", bearing_rad=bearing, seen_at=clock.t))
    _run(clock, att, 0.3)
    mark = len(engine.gaze)
    _run(clock, att, 12.0)  # never seen again
    after = engine.gaze[mark:]
    assert all(abs(yaw - bearing) > math.radians(3) for yaw, _ in after[len(after) // 2 :]) or not after


def test_setting_off_changes_nothing_with_a_chooser_attached():
    c1, e1, a1, _ = _make(False)
    c2, e2, a2, _ = _make(False, interest_on=False)
    for c, a in ((c1, a1), (c2, a2)):
        _run(c, a, 2.0, face=(0.3, 0.1))
        _run(c, a, 12.0)
    assert e1.gaze == e2.gaze


def test_setting_values_turn_it_on_and_off_and_default_is_off():
    gi = GazeInterest()
    assert gi.on is False
    gi.apply_settings({"robot.gaze_interest": True})
    assert gi.on is True
    gi.apply_settings({"other": 1})  # an unrelated frame changes nothing
    assert gi.on is True
    gi.apply_settings({"robot.gaze_interest": "yes"})  # not a boolean: ignored
    assert gi.on is True
    gi.apply_settings({"robot.gaze_interest": False})
    assert gi.on is False
