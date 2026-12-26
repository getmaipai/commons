import pytest

from maipai_bot_host import capabilities
from maipai_bot_host.link import urgent_cues as uc
from maipai_bot_host.link.pairing_flow import Reply


def test_capability_is_known():
    assert "urgent_cues" in capabilities.KNOWN
    assert capabilities.validate(["urgent_cues"]) == frozenset({"urgent_cues"})


def test_kinds_are_the_fixed_seven():
    assert uc.URGENT_KINDS == ("smoke", "child_danger", "fall", "crying", "stranger", "self_harm", "injury")


def test_wire_shape_has_only_known_fields():
    cue = uc.Cue(
        "child_danger",
        0.7,
        "camera",
        "cam-1",
        area="the kitchen",
        subject_person_id="p1",
        look=(True, "frames"),
        scene=frozenset({"alone"}),
    )
    assert cue.to_wire() == {
        "kind": "child_danger",
        "score": 0.7,
        "source": {"type": "camera", "id": "cam-1"},
        "area": "the kitchen",
        "subject_person_id": "p1",
        "look": {"confirmed": True, "method": "frames"},
        "scene": {"alone": True},
    }


@pytest.mark.parametrize(
    "cue,words",
    [
        (uc.Cue("stolen_bike", 0.5, "camera", "c"), "not an urgent kind"),
        (uc.Cue("smoke", 1.5, "microphone", "m"), "0 to 1"),
        (uc.Cue("smoke", 0.5, "radio", "m"), "source type"),
        (uc.Cue("smoke", 0.5, "microphone", ""), "source_id"),
        (uc.Cue("smoke", 0.5, "microphone", "m", scene=frozenset({"transcript"})), "scene flag"),
        (uc.Cue("fall", 0.5, "camera", "c", look=(True, "guess")), "look method"),
    ],
)
def test_bad_cues_are_refused_with_what_to_change(cue, words):
    with pytest.raises(uc.CueError, match=words):
        cue.to_wire()


def test_calls_go_to_the_urgent_routes():
    seen = []

    def send(method, url, *, body=None, params=None, timeout=10.0):
        seen.append((method, url, body))
        return Reply(200, {"event_id": "urgent-1"})

    uc.send_cue(send, "https://hub.example.com/", uc.Cue("smoke", 0.9, "microphone", "mic"))
    uc.send_answer(send, "https://hub.example.com", "urgent-1", "yes")
    uc.send_adult_arrived(send, "https://hub.example.com", "urgent-1")
    assert [(m, u) for m, u, _ in seen] == [
        ("POST", "https://hub.example.com/api/urgent/cues"),
        ("POST", "https://hub.example.com/api/urgent/events/urgent-1/answer"),
        ("POST", "https://hub.example.com/api/urgent/events/urgent-1/adult-arrived"),
    ]
    with pytest.raises(uc.CueError):
        uc.send_answer(send, "https://hub.example.com", "urgent-1", "maybe")
