"""HUM-91 (rest): the run loop asks for the longer window after a question and marks the follow-up cue."""

from __future__ import annotations

import threading
from types import SimpleNamespace

import pytest

from maipai_bot_host import run_loop
from maipai_bot_host.cue import Cue, Phase


@pytest.mark.parametrize(
    "reply,expected",
    [
        ("Sure, I can do that. Want tea?", True),
        ("Want tea? ", True),
        ("Möchtest du Tee？", True),
        ('She said "really?"', True),
        ("Sure, tea is on.", False),
        ("Is it ready? Yes it is.", False),
        ("", False),
        (None, False),
    ],
)
def test_a_reply_ending_in_a_question_is_a_question(reply, expected):
    assert run_loop.ends_with_question(reply) is expected


class _Policy:
    def __init__(self):
        self.calls = []

    def window(self, evidence, after_question=False):
        self.calls.append(after_question)
        return 15.0 if after_question else 8.0


def _loop(policy):
    loop = object.__new__(run_loop.ConversationLoop)
    loop._follow_up = policy
    loop._speak_cut = False
    loop._report = SimpleNamespace(holding=False)
    loop._is_muted = lambda: False
    loop._in_outage = lambda: False
    loop._is_asleep = None
    return loop


def test_the_window_is_longer_when_the_robots_reply_asked_something():
    policy = _Policy()
    loop = _loop(policy)
    stop = threading.Event()
    assert loop._follow_up_window(None, stop, lost=False, reply_text="Want tea?") == 15.0
    assert loop._follow_up_window(None, stop, lost=False, reply_text="Tea is on.") == 8.0
    assert loop._follow_up_window(None, stop, lost=False) == 8.0
    assert policy.calls == [True, False, False]


def test_the_follow_up_cue_is_marked_and_sent_once():
    loop = object.__new__(run_loop.ConversationLoop)
    seen = []
    loop._render = seen.append
    loop._next_cue_seq = lambda: 7
    loop._render_follow_up_cue()
    assert len(seen) == 1
    cue = seen[0]
    assert isinstance(cue, Cue) and cue.phase is Phase.HEARD and cue.follow_up is True and cue.cue_seq == 7


def test_the_ordinary_heard_cue_is_not_marked():
    assert Cue(phase=Phase.HEARD, cue_seq=1).follow_up is False
