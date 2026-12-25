from maipai_bot_host import capabilities
from maipai_bot_host.presence import placement
from maipai_bot_host.presence.placement import PlacementEstimator


def _fed(angles, gap=placement.SAMPLE_GAP_S):
    estimator = PlacementEstimator()
    for index, angle in enumerate(angles):
        estimator.saw_face(index * gap, angle)
    return estimator


def test_faces_far_above_the_camera_mean_a_low_surface():
    found = _fed([38, 41, 36, 44, 39]).placement()
    assert found.surface == "low" and found.confidence == placement.MAX_CONFIDENCE and found.samples == 5


def test_faces_about_level_mean_a_raised_surface():
    found = _fed([4, 7, -2, 6]).placement()
    assert found.surface == "raised" and 0.5 < found.confidence <= placement.MAX_CONFIDENCE


def test_the_overlap_between_floor_and_table_is_unknown():
    found = _fed([18, 22, 15, 24, 20]).placement()
    assert found.surface == "unknown" and found.confidence == 0.0 and not found.known


def test_too_few_looks_say_nothing():
    assert _fed([40, 41, 42]).placement() == placement.Placement(samples=3)


def test_looks_close_together_count_once():
    assert _fed([40, 41, 42, 43, 44, 45], gap=0.2).placement().samples == 1


def test_mixed_looks_are_unknown():
    assert not _fed([40, 3, 41, 2, 39, 4]).placement().known


def test_a_lift_forgets_the_placement():
    estimator = _fed([38, 41, 36, 44])
    assert estimator.placement().known
    estimator.lifted()
    assert estimator.placement() == placement.UNKNOWN


def test_unknown_puts_nothing_on_the_wire_and_known_round_trips():
    assert placement.UNKNOWN.as_query() == ""
    known = _fed([38, 41, 36, 44]).placement()
    fields = dict(part.split("=") for part in known.as_query().split("&"))
    assert placement.parse(fields["placement"], fields["placement_confidence"]) == placement.Placement("low", known.confidence)
    assert placement.parse("floor", "0.9") == placement.UNKNOWN and placement.parse("low", "x") == placement.UNKNOWN
    assert placement.parse("low", 1.0).confidence == placement.MAX_CONFIDENCE


def test_face_elevation_adds_the_head_tilt_and_the_place_in_the_picture():
    assert round(placement.face_elevation_deg(10.0, -1.0, 1.0), 6) == 55.0  # head up 10, face at the top edge of a 90 degree view
    assert round(placement.face_elevation_deg(0.0, 1.0, 1.0), 6) == -45.0  # level head, face at the bottom edge
    assert placement.face_elevation_deg(-4.0, 0.0, 0.7) == -4.0  # a face in the middle is where the head points


def test_capability_is_registered():
    assert "placement" in capabilities.KNOWN and "reply_window" in capabilities.KNOWN
