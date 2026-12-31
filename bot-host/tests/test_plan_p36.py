from maipai_bot_host import run_loop
from maipai_bot_host.speech.barge import talk_over


def test_plan_p36_the_same_overlap_trails_alone_and_holds_in_a_crowd():
    assert talk_over(0.1, 0.1, 1.0) is True
    assert talk_over(0.1, 0.1, 1.0, other_voices=1) is True
    assert talk_over(0.1, 0.1, 1.0, other_voices=2) is False


def test_plan_p36_the_loop_counts_the_other_voices_it_heard():
    class Voices:
        def present(self, *, now):
            return [{"person": "person-sage01"}, {"person": "person-marlow2"}, {"person": "person-nova003"}]

    loop = object.__new__(run_loop.ConversationLoop)
    loop._voice, loop._identity_clock, loop.last_evidence = Voices(), lambda: 0.0, {"person": "person-sage01"}
    assert loop._other_voices() == 2
