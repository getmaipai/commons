"""HUM-91: a question from the robot reopens the stream for longer."""

from maipai_bot_host.speaker_evidence import speaker_evidence
from maipai_bot_host.speech.follow_up import MAX_SECONDS, FollowUpPolicy, PeopleDirectory


def _policy(seconds: float) -> FollowUpPolicy:
    directory = PeopleDirectory()
    directory.update("person-abc123", band="adult")
    return FollowUpPolicy(directory, seconds=seconds)


EVIDENCE = speaker_evidence("person-abc123", "voice", "confirmed")


def test_question_adds_seven_seconds() -> None:
    policy = _policy(5.0)
    assert policy.window(EVIDENCE) == 5.0
    assert policy.window(EVIDENCE, after_question=True) == 12.0


def test_question_window_is_capped() -> None:
    assert _policy(MAX_SECONDS).window(EVIDENCE, after_question=True) == MAX_SECONDS


def test_off_stays_off_after_a_question() -> None:
    assert _policy(0.0).window(EVIDENCE, after_question=True) == 0.0
