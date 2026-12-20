"""HUM-82: when a person's look becomes a thing the robot may glance at.

SharedLook only decides and emits candidates; the one scorer (presence/interest.py)
decides what the head does with them.
"""

from __future__ import annotations

import math
import random

from maipai_bot_host.presence.interest import Candidate, InterestScorer
from maipai_bot_host.presence.shared_look import SharedLook

TICK = 0.05
YAW_30 = math.radians(30.0)
BEARING = math.radians(40.0)


def _hold(look: SharedLook, start: float, seconds: float, yaw: float = YAW_30, bearing: float = BEARING, **kw):
    """Feed one held look; return [(time, candidate)] for every candidate seen."""
    out = []
    steps = int(round(seconds / TICK))
    for i in range(steps + 1):
        t = start + i * TICK
        cand = look.step(t, (yaw, bearing), False, **kw)
        if cand is not None:
            out.append((t, cand))
    return out


def _first_hit(seconds: float = 3.0):
    """A seed whose first held look qualifies, with its first hit."""
    for seed in range(200):
        look = SharedLook(rng=random.Random(seed))
        hits = _hold(look, 100.0, seconds)
        if hits:
            return seed, look, hits
    raise AssertionError("no seed qualified in 200 tries")


def test_a_short_look_gives_nothing() -> None:
    for seed in range(40):
        look = SharedLook(rng=random.Random(seed))
        assert _hold(look, 0.0, 0.4) == []


def test_a_held_thirty_degree_look_qualifies_between_0_9_and_1_6_seconds() -> None:
    times = []
    for seed in range(60):
        hits = _hold(SharedLook(rng=random.Random(seed)), 100.0, 3.0)
        if hits:
            times.append(hits[0][0] - 100.0)
    assert times, "some looks must qualify"
    assert all(0.85 <= t <= 1.65 for t in times), times


def test_the_candidate_names_the_bearing_and_lives_1_2_to_2_5_seconds() -> None:
    _, _, hits = _first_hit()
    cand = hits[0][1]
    assert cand.bearing_rad == BEARING
    assert 1.2 <= cand.lifetime_s <= 2.5


def test_a_twenty_degree_look_never_qualifies() -> None:
    for seed in range(40):
        look = SharedLook(rng=random.Random(seed))
        assert _hold(look, 0.0, 10.0, yaw=math.radians(20.0)) == []


def test_a_look_held_a_minute_gives_at_most_two() -> None:
    for seed in range(40):
        look = SharedLook(rng=random.Random(seed))
        assert len(_hold(look, 0.0, 60.0)) <= 2


def test_the_same_direction_ten_seconds_later_gives_none() -> None:
    seed, look, hits = _first_hit()
    end = hits[-1][0]
    look.step(end + 0.1, None, False)  # the look ends
    assert _hold(look, end + 10.0, 5.0) == []


def test_busy_gives_none_and_resets_the_look() -> None:
    for seed in range(40):
        look = SharedLook(rng=random.Random(seed))
        for i in range(80):
            assert look.step(i * TICK, (YAW_30, BEARING), True) is None


def test_the_share_that_qualifies_is_about_sixty_percent() -> None:
    n = 1000
    hit = sum(1 for seed in range(n) if _hold(SharedLook(rng=random.Random(seed)), 0.0, 2.0))
    assert 0.55 <= hit / n <= 0.65


def test_a_second_person_looking_the_same_way_raises_it_to_ninety_percent() -> None:
    n = 600
    hit = sum(1 for seed in range(n) if _hold(SharedLook(rng=random.Random(seed)), 0.0, 2.0, others_same_way=1))
    assert 0.85 <= hit / n <= 0.95


# the one scorer ---------------------------------------------------------


def _face(**kw) -> Candidate:
    return Candidate(id="face", kind="person", **kw)


def _shared() -> Candidate:
    return Candidate(id="shared_look", kind="shared_look")


def test_scorer_picks_a_shared_look_over_an_idle_face_then_returns_to_the_face() -> None:
    s = InterestScorer("company")
    assert s.step(0.0, [_face()]) == "face"
    s.step(2.5, [_face(), _shared()])  # the switch is made on this tick and shows on the next
    assert s.step(2.6, [_face(), _shared()]) == "shared_look"
    assert s.step(4.5, [_face()]) == "face"


def test_scorer_keeps_a_speaking_person_over_a_shared_look() -> None:
    s = InterestScorer("company")
    s.step(0.0, [_face()])
    assert s.step(2.5, [_face(addressing_me=True), _shared()]) == "face"


def test_scorer_keeps_a_person_moving_a_lot_over_a_shared_look() -> None:
    s = InterestScorer("company")
    s.step(0.0, [_face(moving=1.0)])
    assert s.step(2.5, [_face(moving=1.0), _shared()]) == "face"
