"""A two-choice quiz answered with the body (capability ``body_games``).

The bot says the lines this returns and calls ``feed`` with what its sensors read. A head tilt, or a push on one antenna, picks
the choice on that side. Left and right are the robot's own. Nothing here moves a motor.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from typing import Literal

Side = Literal["left", "right"]

TILT_RAD = 0.25  # about 14 degrees of head roll; design default, not measured on a robot
PUSH_RAD = 0.35  # an antenna moved this far from where it rests


@dataclass(frozen=True)
class Question:
    ask: str
    left: str
    right: str
    answer: Side


QUESTIONS: tuple[Question, ...] = (
    Question("Which is bigger?", "a whale", "a mouse", "left"),
    Question("Which one can fly?", "a turtle", "a robin", "right"),
    Question("What color do blue and yellow make?", "green", "purple", "left"),
    Question("Which comes first?", "Tuesday", "Monday", "right"),
    Question("How many legs does a spider have?", "eight", "six", "left"),
)


def picked(roll: float = 0.0, left_antenna: float = 0.0, right_antenna: float = 0.0) -> Side | None:
    """The side the body points to, or None. ``roll`` is head roll in radians, positive toward the robot's right; the antenna
    values are how far each one is from rest. A tilt wins over an antenna."""
    if abs(roll) >= TILT_RAD:
        return "right" if roll > 0 else "left"
    left, right = abs(left_antenna), abs(right_antenna)
    if max(left, right) < PUSH_RAD or left == right:
        return None
    return "left" if left > right else "right"


class TiltQuiz:
    def __init__(self, questions: Sequence[Question] = QUESTIONS) -> None:
        self._questions = tuple(questions)
        self._at = self._score = 0
        self._ready = False
        self.playing = False

    def start(self) -> str:
        self._at = self._score = 0
        self._ready = False
        self.playing = bool(self._questions)
        return "Tilt your head, or push one of my antennas, to answer. " + self._prompt()

    def stop(self) -> None:
        self.playing = False

    def feed(self, roll: float = 0.0, left_antenna: float = 0.0, right_antenna: float = 0.0) -> str | None:
        """Give the latest reading. Returns the next line to say when it answers the question, else None. The body has to go
        back to rest before it can answer again."""
        if not self.playing:
            return None
        side = picked(roll, left_antenna, right_antenna)
        if side is None:
            self._ready = True
            return None
        if not self._ready:
            return None
        self._ready = False
        question = self._questions[self._at]
        if side == question.answer:
            self._score += 1
            line = "Right!"
        else:
            line = f"Not quite, it was {getattr(question, question.answer)}."
        self._at += 1
        if self._at < len(self._questions):
            return f"{line} {self._prompt()}"
        self.playing = False
        return f"{line} You got {self._score} out of {len(self._questions)}."

    def _prompt(self) -> str:
        q = self._questions[self._at]
        return f"{q.ask} Left for {q.left}, right for {q.right}."
