"""Overheard, then addressed: the policy that turns speech heard before a look into a turn start."""

from __future__ import annotations

import math

from maipai_bot_host.presence.overheard import Overheard, OverheardRing

FACE = math.radians(10.0)


def _speech(ring, cid, start, end, bearing=FACE, voiced=True, media=False):
    ring.push(cid, start, end, voiced, bearing, media)


def test_speech_ended_3s_before_look_is_taken():
    ring = OverheardRing()
    _speech(ring, "a", 10.0, 12.0)
    got = ring.choose(look_started_s=15.0, face_bearing_rad=FACE)
    assert got == Overheard(("a",), started_ms_ago=5000, ended_ms_ago=3000)


def test_speech_ended_6s_before_look_is_not_taken():
    ring = OverheardRing()
    _speech(ring, "a", 6.0, 8.0)
    assert ring.choose(look_started_s=14.0, face_bearing_rad=FACE) is None


def test_wrong_bearing_is_not_taken():
    ring = OverheardRing()
    _speech(ring, "a", 10.0, 12.0, bearing=FACE + math.radians(90))
    assert ring.choose(look_started_s=13.0, face_bearing_rad=FACE) is None


def test_bearing_wraps_around():
    ring = OverheardRing()
    _speech(ring, "a", 10.0, 12.0, bearing=math.radians(-175))
    assert ring.choose(13.0, math.radians(175)) is not None


def test_unknown_bearing_needs_the_voice_to_match():
    ring = OverheardRing()
    _speech(ring, "a", 10.0, 12.0, bearing=None)
    assert ring.choose(13.0, FACE) is None
    assert ring.choose(13.0, FACE, speaker_matches_face=True) is not None
    assert ring.choose(13.0, FACE, speaker_matches_face=False) is None


def test_media_is_not_taken():
    ring = OverheardRing()
    _speech(ring, "a", 10.0, 12.0, media=True)
    assert ring.choose(13.0, FACE) is None


def test_media_breaks_the_run():
    ring = OverheardRing()
    _speech(ring, "a", 8.0, 9.0)
    _speech(ring, "tv", 9.0, 10.0, media=True)
    _speech(ring, "b", 10.0, 11.0)
    got = ring.choose(12.0, FACE)
    assert got is not None and got.chunk_ids == ("b",)


def test_quiet_is_not_taken():
    ring = OverheardRing()
    _speech(ring, "a", 10.0, 12.0)
    assert ring.choose(13.0, FACE, quiet=True) is None


def test_speech_still_going_is_taken():
    ring = OverheardRing()
    _speech(ring, "a", 10.0, 14.0)
    got = ring.choose(look_started_s=12.0, face_bearing_rad=FACE)
    assert got == Overheard(("a",), started_ms_ago=2000, ended_ms_ago=0)


def test_clip_is_capped_keeping_the_latest_part():
    ring = OverheardRing(capacity_s=30.0)
    for i in range(15):
        _speech(ring, f"c{i}", float(i), float(i + 1))
    got = ring.choose(look_started_s=15.0, face_bearing_rad=FACE, max_clip_s=10.0)
    assert got is not None
    assert got.chunk_ids == tuple(f"c{i}" for i in range(5, 15))
    assert got.started_ms_ago == 10000


def test_only_the_latest_run_is_taken():
    ring = OverheardRing()
    _speech(ring, "a", 8.0, 9.0)
    _speech(ring, "gap", 9.0, 10.0, voiced=False, bearing=None)
    _speech(ring, "b", 10.0, 11.0)
    got = ring.choose(12.0, FACE)
    assert got is not None and got.chunk_ids == ("b",)


def test_clear_empties_and_reports_the_audio_to_free():
    ring = OverheardRing()
    _speech(ring, "a", 10.0, 11.0)
    ring.clear()
    assert ring.choose(12.0, FACE) is None
    assert ring.dropped() == ["a"]


def test_expired_stretches_are_reported_once():
    ring = OverheardRing(capacity_s=12.0)
    _speech(ring, "old", 0.0, 1.0)
    _speech(ring, "new", 20.0, 21.0)
    assert ring.dropped() == ["old"]
    assert ring.dropped() == []
