"""A quiz answered with the head or an antenna."""

from maipai_bot_host.games.tilt_quiz import Question, TiltQuiz


def test_a_head_tilt_or_antenna_push_answers_the_prompt():
    quiz = TiltQuiz((Question("Is ice cold?", "yes", "no", "left"), Question("Do fish walk?", "yes", "no", "right")))
    assert "Is ice cold?" in quiz.start()
    assert quiz.feed() is None
    said = quiz.feed(roll=-0.4)  # tilted to the left
    assert said.startswith("Right!") and "Do fish walk?" in said
    assert quiz.feed(roll=-0.4) is None  # still tilted: not a second answer
    assert quiz.feed() is None
    said = quiz.feed(left_antenna=0.6)
    assert said.startswith("Not quite") and "1 out of 2" in said
    assert not quiz.playing and quiz.feed(roll=0.4) is None
