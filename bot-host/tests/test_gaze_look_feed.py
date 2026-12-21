"""HUM-95d: the Stack's Look objects, a sound bearing and a shared look become gaze candidates, only where something was detected."""

from __future__ import annotations

import math
import random

from maipai_bot_host.presence.gaze_attend import GazeInterest
from maipai_bot_host.presence.look_feed import LookFeed

B = math.radians


def _obj(label, cx, cy=0.5, w=0.2, h=0.2, count=1):
    return {
        "label": label,
        "count": count,
        "score": 0.8,
        "uncertain": False,
        "box": [cx - w / 2, cy - h / 2, w, h],
    }  # the Stack sends [x, y, width, height]


def test_labels_map_to_kinds_and_bearing_comes_from_the_box_and_head_yaw():
    feed = LookFeed(hfov_rad=1.2)
    objs = feed.from_look(10.0, head_yaw=0.0, objects=[_obj("cat", 0.75), _obj("tv", 0.5), _obj("lamp", 0.1), _obj("picture frame", 0.9)])
    by = {o.id: o for o in objs}
    assert by["cat"].kind == "pet" and by["cat"].bearing_rad < 0  # right of centre is a negative yaw
    assert by["tv"].kind == "screen" and abs(by["tv"].bearing_rad) < 1e-9
    assert by["lamp"].kind == "light" and by["lamp"].bearing_rad > 0
    assert by["picture frame"].kind == "item" and by["picture frame"].item == "painting"


def test_people_unknown_labels_and_boxless_objects_are_dropped():
    feed = LookFeed()
    out = feed.from_look(
        1.0,
        head_yaw=0.0,
        objects=[_obj("person", 0.5), _obj("toaster", 0.5), {"label": "cat", "count": 1, "score": 0.9, "uncertain": False}],
    )
    assert out == []


def test_a_box_that_moved_between_looks_is_a_moving_thing():
    feed = LookFeed()
    feed.from_look(0.0, head_yaw=0.0, objects=[_obj("sports ball", 0.3)])
    out = feed.from_look(1.0, head_yaw=0.0, objects=[_obj("sports ball", 0.6)])
    assert out[0].kind == "moving"


def test_the_stacks_own_playing_reading_is_used():
    feed = LookFeed()
    tv = dict(_obj("tv", 0.5), playing=True, engagement=0.7)
    out = feed.from_look(0.0, head_yaw=0.0, objects=[tv])[0]
    assert out.playing is True and out.content_interest == 0.7
    still = dict(_obj("tv", 0.5), playing=False)
    assert feed.from_look(1.0, head_yaw=0.0, objects=[still])[0].playing is False


def test_screen_playing_comes_only_from_the_caller():
    feed = LookFeed()
    quiet = feed.from_look(0.0, head_yaw=0.0, objects=[_obj("tv", 0.5)])[0]
    assert quiet.playing is False
    on = feed.from_look(1.0, head_yaw=0.0, objects=[_obj("tv", 0.5)], playing={"tv": 0.9})[0]
    assert on.playing is True and on.content_interest == 0.9


def test_sound_and_shared_look_need_a_detected_thing_near_the_bearing():
    feed = LookFeed()
    feed.from_look(0.0, head_yaw=0.0, objects=[_obj("cat", 0.5)])
    sound = feed.sound(1.0, bearing_rad=B(5))
    assert sound is not None and sound.kind == "sound" and abs(sound.bearing_rad) < 1e-9  # snaps to the cat, not the raw bearing
    assert feed.sound(1.0, bearing_rad=B(90)) is None
    assert feed.shared_bearing(1.0, B(70)) is None
    assert feed.shared_bearing(1.0, B(8)) is not None


def test_end_to_end_empty_corner_is_never_looked_at_and_a_cat_is():
    gi = GazeInterest(enabled=lambda: True, rng=random.Random(1))
    gi.note_shared_look(0.0, bearing_rad=B(70), lifetime_s=2.0)  # nothing detected there: dropped
    gi.note_sound(0.0, bearing_rad=B(-60))
    assert gi.decide(0.5, [], 0.0).kind != "look"
    gi.note_look(1.0, head_yaw=0.0, objects=[_obj("cat", 0.75)])
    d = gi.decide(1.5, [], 0.0)
    assert d.kind == "look" and d.target_id == "cat"
