"""How much one person is holding the robot's attention, counted frame by frame."""

from __future__ import annotations

import pytest

from maipai_bot_host.presence.engagement import EngagementScores
from maipai_bot_host.presence.mutual_gaze import FacingFace


def face(x=0.0, yaw=0.0, pitch=0.0, size=0.3):
    return FacingFace(x=x, y=0.0, yaw_deg=yaw, pitch_deg=pitch, size=size)


def feed(scores, start, end, faces_at, dt=0.1):
    """Step the scorer over [start, end); faces_at(t) gives the faces for that tick."""
    out = []
    steps = int(round((end - start) / dt))
    for i in range(steps):
        t = start + i * dt
        out.append((t, scores.update(t, faces_at(t))))
    return out


def row_score(standings, key):
    for row in standings:
        if row.key == key:
            return row.score
    raise AssertionError(f"no standing for {key}")


def test_three_seconds_facing_and_close_outranks_a_passer_by():
    scores = EngagementScores()

    def room(t):
        walker_x = -0.9 + 1.8 * ((t % 6.0) / 6.0)  # crosses the picture every six seconds
        return [face(x=-0.2, size=0.3), face(x=walker_x, yaw=22.0, size=0.12)]

    rows = feed(scores, 0.0, 3.0, room)[-1][1]
    assert len(rows) == 2
    assert row_score(rows, "p1") > 0.9
    assert row_score(rows, "p2") < row_score(rows, "p1")
    assert rows[0].facing and rows[0].near and rows[0].held_s == 2.9
    assert not rows[1].near
    assert scores.score_of("p1", 2.9) == pytest.approx(rows[0].score, abs=1e-4)


def test_the_score_builds_over_the_window_and_fades_after_they_leave():
    scores = EngagementScores()
    early = row_score(feed(scores, 0.0, 1.0, lambda t: [face()])[-1][1], "p1")
    late = row_score(feed(scores, 1.0, 3.0, lambda t: [face()])[-1][1], "p1")
    assert late > early
    gone = feed(scores, 3.0, 7.0, lambda t: [])
    assert row_score(gone[-1][1], "p1") == 0.0 < late
    back = feed(scores, 7.0, 7.5, lambda t: [face()])[-1][1]
    assert [row.key for row in back] == ["p1"] and back[0].held_s < 1.0


def test_two_people_are_counted_separately_and_the_better_one_comes_first():
    scores = EngagementScores()
    rows = feed(scores, 0.0, 3.0, lambda t: [face(x=-0.5, size=0.3), face(x=0.4, yaw=10.0, size=0.25)])[-1][1]
    assert len(rows) == 2 and rows[0].score >= rows[1].score
    assert row_score(rows, "p1") > row_score(rows, "p2")


def test_a_head_turned_past_the_robot_stops_earning():
    scores = EngagementScores()
    feed(scores, 0.0, 3.0, lambda t: [face()])
    turned = feed(scores, 3.0, 6.0, lambda t: [face(yaw=50.0, pitch=40.0)])
    assert row_score(turned[-1][1], "p1") < 0.4
    assert not turned[-1][1][0].facing


def test_a_face_across_the_room_earns_less_than_one_at_arm_length():
    scores = EngagementScores()
    near = row_score(feed(scores, 0.0, 3.0, lambda t: [face(size=0.4)])[-1][1], "p1")
    far = row_score(feed(EngagementScores(), 0.0, 3.0, lambda t: [face(size=0.1)])[-1][1], "p1")
    assert near > far


def test_a_blink_does_not_reset_the_running_score():
    scores = EngagementScores()
    feed(scores, 0.0, 3.0, lambda t: [face()])
    blinks = feed(scores, 3.0, 3.4, lambda t: [] if int(t * 10) % 2 else [face()])
    assert row_score(blinks[-1][1], "p1") > 0.8


def test_no_faces_at_all_is_an_empty_room():
    scores = EngagementScores()
    assert feed(scores, 0.0, 2.0, lambda t: [])[-1][1] == ()
