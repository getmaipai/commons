"""The loop reports how a wake ended to the scorer's bar, and works with a scorer that has none."""

import types

from maipai_bot_host import run_loop


def loop_with(wake):
    loop = object.__new__(run_loop.ConversationLoop)
    loop._wake = wake
    return loop


def result(kind, text=""):
    return types.SimpleNamespace(kind=kind, text=text)


def test_a_scorer_without_a_bar_is_left_alone():
    loop_with(object())._report_wake_outcome(result("final", "hello"))
    loop_with(object())._report_wake_outcome(result("no_speech"))


def test_a_scorer_with_a_bar_hears_both_outcomes():
    said = []
    bar = types.SimpleNamespace(heard_speech=lambda: said.append("h"), silent_session=lambda: said.append("s"))
    loop = loop_with(types.SimpleNamespace(bar=bar))
    for outcome in (result("final", "hello"), result("final"), result("timeout"), result("error")):
        loop._report_wake_outcome(outcome)
    assert said == ["h", "s", "s"]
