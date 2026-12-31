"""Two faces, one voice: the direction agreement decides which face the link goes to."""

from __future__ import annotations

import math

import numpy as np

from maipai_bot_host.presence.voice_face_tie import FaceSpot, VoiceFaceTie


class Clock:
    def __init__(self, now: float = 1000.0) -> None:
        self.now = now

    def __call__(self) -> float:
        return self.now


def _unit(i: int) -> np.ndarray:
    v = np.zeros(128, dtype=np.float32)
    v[i] = 1.0
    return v


def test_two_faces_and_the_voice_bearing_matching_one_make_the_link():
    from maipai_bot_host.vision.gallery import FaceGallery, FacePrint

    MODEL, SHA = "sface-2021dec", "0ba9fbfa" + "0" * 56
    gallery = FaceGallery(MODEL, SHA)
    gallery.replace_all(
        [
            FacePrint(id="print-sage", person_id="person-sage01", model_id=MODEL, model_sha256=SHA, embedding=_unit(3)),
            FacePrint(id="print-nova", person_id="person-nova02", model_id=MODEL, model_sha256=SHA, embedding=_unit(7)),
        ]
    )
    # The array reads the voice from the left; sage stands at -14 degrees, nova at +38.
    faces = [FaceSpot("person-sage01", -14.0), FaceSpot("person-nova02", 38.0)]
    tie = VoiceFaceTie()
    clock = Clock()

    assert tie.tie(clock.now, faces).face_id is None  # one reading links nothing yet
    tie.hear(clock.now, -12.0)
    first = tie.tie(clock.now, faces)
    assert first.face_id is None  # a single reading is not enough on its own

    clock.now += 0.5
    tie.hear(clock.now, -10.0)
    second = tie.tie(clock.now, faces)
    assert second.face_id == "person-sage01"
    assert second.weight > 0.5

    # The nearer the face sits to the bearing, the stronger the link.
    close = VoiceFaceTie()
    close.hear(0.0, 0.0)
    close.hear(0.4, 0.0)
    strong = close.tie(0.4, [FaceSpot("person-sage01", 2.0)])
    assert strong.face_id == "person-sage01" and strong.weight > second.weight

    # A voice far off every face links nothing.
    away = VoiceFaceTie()
    away.hear(0.0, 150.0)
    away.hear(0.4, 150.0)
    assert away.tie(0.4, faces).face_id is None

    # Readings that have aged out no longer build the link.
    stale = VoiceFaceTie()
    stale.hear(0.0, -12.0)
    stale.hear(10.0, -10.0)
    assert stale.tie(10.0, faces).face_id is None


def test_a_repeated_direction_beats_a_lone_close_reading():
    tie = VoiceFaceTie()
    faces = [FaceSpot("person-sage01", -5.0), FaceSpot("person-nova02", 20.0)]
    tie.hear(0.0, -4.0)
    tie.hear(1.0, -6.0)
    best = tie.tie(1.0, faces)
    assert best.face_id == "person-sage01"
    # Both readings agree with sage closely; nova only earns from the second.
    assert best.weight > 0.7
    # Wrapping across straight ahead changes nothing.
    wrapped = VoiceFaceTie()
    wrapped.hear(0.0, 178.0)
    wrapped.hear(0.5, -178.0)
    edge = wrapped.tie(0.5, [FaceSpot("person-sage01", 180.0)])
    assert edge.face_id == "person-sage01" and not math.isnan(edge.weight)


def test_one_agreeing_reading_among_two_links_nothing():
    tie = VoiceFaceTie()
    tie.hear(0.0, 0.0)
    tie.hear(0.5, 150.0)
    assert tie.tie(0.5, [FaceSpot("person-sage01", 0.0)]).face_id is None
