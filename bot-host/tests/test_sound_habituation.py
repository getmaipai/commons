"""A sound that keeps coming from the same side stops drawing a glance."""

import math

from maipai_bot_host.presence.attention import Attention
from maipai_bot_host.presence.observations import PresenceObservation


class Engine:
    def set_gaze(self, pose, body_yaw):
        pass

    def clear_gaze(self):
        pass

    def set_idle(self, pose, antennas):
        pass

    def clear_idle(self):
        pass


class Clock:
    def __init__(self):
        self.now = 1000.0

    def __call__(self):
        return self.now


def hear(attention, clock, at, side=0.8):
    """Step once with a non-speech sound from `side` radians in the room; True when the head was sent to look."""
    angle = math.pi / 2 - (side - attention.gaze.head_yaw)  # the array reads relative to the head
    clock.now = 1000.0 + at
    looks = []
    real = attention.gaze.look_at
    attention.gaze.look_at = lambda now, **kw: (looks.append(kw), real(now, **kw))
    attention.step(PresenceObservation(t_received_ns=int(clock.now * 1e9), face_detected=False, doa_angle_rad=angle))
    attention.gaze.look_at = real
    return bool(looks)


def test_plan_p73_the_fourth_sound_from_one_side_gets_no_glance():
    clock = Clock()
    attention = Attention(Engine(), clock=clock)
    assert hear(attention, clock, 0)
    hear(attention, clock, 20)
    hear(attention, clock, 40)
    assert not hear(attention, clock, 70)  # fourth within 180 s: past the look gap, still ignored
    assert hear(attention, clock, 140, side=-0.8)  # the other side is news
    assert hear(attention, clock, 400)  # long quiet: the first side is news again
