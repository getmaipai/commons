"""HUM-96: someone facing the robot gets a turn of the head and one small acknowledgment."""

import random

from maipai_bot_host.presence.attention import Attention
from maipai_bot_host.presence.gaze_attend import GazeInterest
from maipai_bot_host.presence.mutual_gaze import FacingFace, MutualGaze
from maipai_bot_host.presence.observations import PresenceObservation


def face(x=0.0, yaw=0.0, pitch=0.0, size=0.2):
    return FacingFace(x=x, y=0.0, yaw_deg=yaw, pitch_deg=pitch, size=size)


def run(gaze, start, end, faces, *, blocked=False, dt=0.1):
    out = []
    t = start
    while t < end - 1e-9:
        out.append((t, gaze.update(t, faces, blocked=blocked)))
        t += dt
    return out


def acks(out):
    return [s.acknowledge for _, s in out if s.acknowledge]


def gaze():
    return MutualGaze(rng=random.Random(1))


def test_a_short_look_does_nothing():
    out = run(gaze(), 0, 0.5, [face()])
    assert all(s.target is None for _, s in out) and acks(out) == []


def test_a_sustained_look_turns_to_the_face_and_acknowledges_once():
    out = run(gaze(), 0, 3.0, [face(x=0.4)])
    assert acks(out) and len(acks(out)) == 1
    assert out[-1][1].target.x == 0.4


def test_a_face_turned_away_is_not_looking():
    out = run(gaze(), 0, 3.0, [face(yaw=40)])
    assert all(s.target is None for _, s in out)


def test_hysteresis_keeps_a_look_through_a_small_turn():
    g = gaze()
    run(g, 0, 2.0, [face()])
    out = run(g, 2.0, 3.0, [face(yaw=20)])
    assert out[-1][1].target is not None and acks(out) == []


def test_no_second_acknowledgment_inside_the_cooldown():
    g = gaze()
    assert acks(run(g, 0, 2.0, [face()]))
    run(g, 2.0, 6.0, [])
    assert acks(run(g, 6.0, 9.0, [face()])) == []
    run(g, 9.0, 100.0, [])
    assert len(acks(run(g, 100.0, 103.0, [face()]))) == 1


def test_blocked_means_no_acknowledgment_even_later_in_the_same_look():
    g = gaze()
    assert acks(run(g, 0, 2.0, [face()], blocked=True)) == []
    assert acks(run(g, 2.0, 4.0, [face()])) == []


def test_two_people_looking_picks_one_and_does_not_swivel():
    g = gaze()
    out = run(g, 0, 3.0, [face(x=-0.6, size=0.15), face(x=0.6, size=0.3)])
    xs = {s.target.x for _, s in out if s.target and not s.away}
    assert xs == {0.6} and len(acks(out)) == 1


def test_it_glances_away_and_comes_back_without_another_acknowledgment():
    g = gaze()
    out = run(g, 0, 20.0, [face()])
    aways = [s.away for _, s in out if s.target]
    assert any(aways) and aways[-1] is False or aways.count(True) < len(aways) / 2
    assert len(acks(out)) == 1


def test_no_tilt_when_the_body_has_no_roll():
    for seed in range(20):
        g = MutualGaze(rng=random.Random(seed), can_tilt=False)
        assert acks(run(g, 0, 2.0, [face()])) == ["nod"]


class Layers:
    def __init__(self):
        self.gaze = []

    def set_gaze(self, pose, body_yaw):
        self.gaze.append(pose.yaw)

    def clear_gaze(self): ...
    def set_idle(self, pose, antennas): ...
    def clear_idle(self): ...


def obs(t):
    return PresenceObservation(t_received_ns=int(t * 1e9), face_detected=True, face_x=0.0, face_y=0.0)


def drive(flag):
    now = [0.0]
    interest = GazeInterest(enabled=lambda: flag)
    layers = Layers()
    attention = Attention(layers, clock=lambda: now[0], interest=interest)
    got = []
    for i in range(120):
        now[0] = i * 0.1
        ack = attention.step(obs(now[0]), seen_at=now[0], facing=[face(x=0.6)])
        if ack:
            got.append(ack)
    return got, layers


def test_attention_turns_to_the_facing_face_and_returns_the_acknowledgment():
    got, layers = drive(True)
    assert len(got) == 1
    assert min(layers.gaze) < 0  # turned right, to the facing person


def test_setting_off_changes_nothing():
    got, layers = drive(False)
    assert got == [] and all(yaw == 0 for yaw in layers.gaze)
