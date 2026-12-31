from maipai_bot_host.presence import body_cues
from maipai_bot_host.presence.group_manners import GroupManners


def test_plan_p19_a_second_face_mid_reply_sends_a_glance():
    manners = GroupManners()
    assert manners.see(10.0, {"a": 0.0}, speaking=True) is None
    cue = manners.see(11.0, {"a": 0.0, "b": 0.6}, speaking=True)
    assert body_cues.parse(cue) is not None and cue["bearing_rad"] == 0.6
    assert manners.see(11.5, {"a": 0.0, "b": 0.6}, speaking=True) is None


def test_plan_p19_the_body_turns_before_speaking_to_another_person():
    manners = GroupManners()
    faces = {"a": 0.0, "b": 0.6}
    assert manners.address("b", faces)["bearing_rad"] == 0.6
    assert manners.address("b", faces) is None
    assert manners.address("a", faces)["bearing_rad"] == 0.0
