"""A fake head tilt answers a game prompt."""

from maipai_bot_host.games.body_input import feed_body
from maipai_bot_host.games.tilt_quiz import Question, TiltQuiz
from maipai_bot_host.hal.seam import AntennaPositions, HeadPose


def test_a_head_pose_and_an_antenna_reading_answer_the_quiz():
    quiz = TiltQuiz((Question("Is ice cold?", "yes", "no", "left"), Question("Do fish walk?", "yes", "no", "right")))
    quiz.start()
    rest = AntennaPositions(left=0.2, right=0.2)
    assert feed_body(quiz, HeadPose(), rest, rest) is None
    assert feed_body(quiz, HeadPose(roll=-0.4), rest, rest).startswith("Right!")
    assert feed_body(quiz, None, None, None) is None
    assert feed_body(quiz, HeadPose(), rest, AntennaPositions(left=0.2, right=0.8)).startswith("Right!")
