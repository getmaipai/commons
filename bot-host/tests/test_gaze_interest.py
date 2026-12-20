"""HUM-95: the robot looks only at things worth looking at, for as long as a person would.

The chooser is pure and clock-injected. Objects are things the vision part has
actually detected; a bearing with nothing detected is never a target.
"""

from __future__ import annotations

import math
import random

from maipai_bot_host.presence.gaze_interest import (
    GazeChooser,
    SceneObject,
)

B = math.radians


def _chooser(seed: int = 1, enabled: bool = True) -> GazeChooser:
    return GazeChooser(rng=random.Random(seed), enabled=lambda: enabled)


def _run(ch: GazeChooser, objs_at, start: float, seconds: float, dt: float = 0.25):
    """Step the chooser; objs_at(t) gives the objects for that tick. Returns [(t, decision)]."""
    out = []
    for i in range(int(seconds / dt) + 1):
        t = start + i * dt
        out.append((t, ch.step(t, objs_at(t))))
    return out


def _person(t, bearing=B(20), **kw):
    return SceneObject(id="p1", kind="person", bearing_rad=bearing, seen_at=t, **kw)


def test_off_by_default_setting_returns_off_and_reads_nothing():
    ch = GazeChooser(rng=random.Random(1))
    assert ch.step(0.0, [_person(0.0)]).kind == "off"
    assert _chooser(enabled=False).step(0.0, [_person(0.0)]).kind == "off"


def test_no_candidates_is_calm_rest_never_a_stare():
    ch = _chooser()
    for _, d in _run(ch, lambda t: [], 0.0, 40.0):
        assert d.kind in ("rest", "scan")
        assert d.bearing_rad is None or d.kind == "scan"


def test_person_beats_everything_else():
    ch = _chooser()

    def objs(t):
        return [
            SceneObject(id="tv", kind="screen", bearing_rad=B(-40), seen_at=t, playing=True, content_interest=0.5),
            SceneObject(id="lamp", kind="light", bearing_rad=B(60), seen_at=t),
            _person(t),
        ]

    d = ch.step(0.0, objs(0.0))
    assert d.kind == "look" and d.target_id == "p1"


def test_stale_detection_is_never_held():
    """A person who left the frame: the look ends, it does not stay on the spot."""
    ch = _chooser()
    seen_until = 3.0
    got = _run(ch, lambda t: [_person(min(t, seen_until))] if t < seen_until + 0.1 else [_person(seen_until)], 0.0, 12.0)
    after = [d for t, d in got if t > seen_until + 2.0]
    assert after and all(d.kind != "look" for d in after)


def test_painting_is_a_few_seconds_then_leaves():
    ch = _chooser(seed=3)

    def painting(t):
        return [SceneObject(id="art", kind="item", item="painting", bearing_rad=B(-30), seen_at=t - 5.0)]

    got = _run(ch, painting, 0.0, 30.0)
    looking = [t for t, d in got if d.kind == "look"]
    assert looking, "a painting worth a glance gets one"
    held = looking[-1] - looking[0]
    assert 2.0 <= held <= 6.5


def test_family_photo_is_held_longer_than_a_painting():
    def hold(item):
        ch = _chooser(seed=5)

        def objs(t):
            return [SceneObject(id="x", kind="item", item=item, bearing_rad=B(10), seen_at=t - 5.0)]

        looks = [t for t, d in _run(ch, objs, 0.0, 40.0) if d.kind == "look"]
        return looks[-1] - looks[0]

    assert hold("family_photo") > hold("painting")


def test_boredom_then_return_to_a_static_item():
    ch = _chooser(seed=2)

    def objs(t):
        return [SceneObject(id="art", kind="item", item="painting", bearing_rad=B(-30), seen_at=t - 5.0)]

    got = _run(ch, objs, 0.0, 400.0)
    spans, prev = [], False
    for t, d in got:
        now = d.kind == "look"
        if now and not prev:
            spans.append(t)
        prev = now
    assert len(spans) >= 2, "it comes back to the painting after it recovered"
    assert spans[1] - spans[0] >= 30.0, "but not right away"


def test_screen_glance_when_nobody_there_is_short():
    ch = _chooser(seed=4)

    def objs(t):
        return [SceneObject(id="pc", kind="screen", bearing_rad=B(15), seen_at=t, playing=False)]

    looks = [t for t, d in _run(ch, objs, 0.0, 30.0) if d.kind == "look"]
    assert looks, "an unattended screen earns a glance"
    end = looks[0]
    for t in looks:
        if t - end > 1.0:
            break
        end = t
    assert end - looks[0] <= 5.0


def test_typing_person_and_screen_alternate():
    ch = _chooser(seed=6)

    def objs(t):
        return [
            _person(t, bearing=B(10), at_screen=True),
            SceneObject(id="pc", kind="screen", bearing_rad=B(14), seen_at=t, playing=False),
        ]

    got = _run(ch, objs, 0.0, 120.0)
    seq = []
    for _, d in got:
        if d.kind == "look" and (not seq or seq[-1] != d.target_id):
            seq.append(d.target_id)
    assert "pc" in seq and seq.count("p1") >= 2, seq
    assert seq[0] == "p1"


def test_interesting_tv_is_held_a_long_time_and_dull_tv_is_not():
    def hold(interest):
        ch = _chooser(seed=7)

        def objs(t):
            return [SceneObject(id="tv", kind="screen", bearing_rad=B(-20), seen_at=t, playing=True, content_interest=interest)]

        looks = [t for t, d in _run(ch, objs, 0.0, 400.0, dt=0.5) if d.kind == "look"]
        first = looks[0]
        end = first
        for t in looks:
            if t - end > 1.0:
                break
            end = t
        return end - first

    assert hold(0.9) >= 60.0
    assert hold(0.1) < hold(0.9)


def test_moving_thing_interrupts_a_dwell_on_a_static_item():
    ch = _chooser(seed=2)
    ids = []
    for t, d in _run(
        ch,
        lambda t: (
            [SceneObject(id="art", kind="item", item="painting", bearing_rad=B(-30), seen_at=t - 5.0)]
            + ([SceneObject(id="dog", kind="pet", bearing_rad=B(50), seen_at=t, moving=0.8)] if t >= 1.5 else [])
        ),
        0.0,
        8.0,
    ):
        if d.kind == "look":
            ids.append(d.target_id)
    assert ids[0] == "art" and "dog" in ids


def test_shared_look_candidate_is_a_short_glance():
    ch = _chooser(seed=2)
    ch.note_shared_look(0.0, bearing_rad=B(70), lifetime_s=2.0)
    got = _run(ch, lambda t: [], 0.0, 10.0)
    looks = [d for _, d in got if d.kind == "look"]
    assert looks and looks[0].target_id == "shared_look"
    assert got[-1][1].kind != "look"


def test_scan_never_holds_and_is_rare():
    ch = _chooser(seed=9)
    got = _run(ch, lambda t: [], 0.0, 300.0)
    scans = [t for t, d in got if d.kind == "scan"]
    assert 1 <= len({int(t // 20) for t in scans}) <= 10
    assert all(d.hold_s == 0.0 for _, d in got if d.kind == "scan")


def test_busy_or_quiet_returns_rest():
    ch = _chooser()
    assert ch.step(0.0, [_person(0.0)], busy=True).kind == "rest"
