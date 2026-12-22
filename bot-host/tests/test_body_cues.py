"""Home's silent body cues: the message is read once for every body, and the turn stream hands the cue to the body."""

from __future__ import annotations

import json
from types import SimpleNamespace

from maipai_bot_host.presence import body_cues
from maipai_bot_host.presence.body_cues import CUE_GAP_S, CueGate, HomeCue
from maipai_bot_host.speech.turn_client import TurnClient


def test_only_a_body_cue_is_read_and_a_bad_bearing_is_left_out():
    assert body_cues.parse({"type": "cue", "cue": "notice"}) == HomeCue("notice")
    assert body_cues.parse({"type": "cue", "cue": "offer", "bearing_rad": 0.5}) == HomeCue("offer", 0.5)
    assert body_cues.parse({"type": "cue", "cue": "relax", "bearing_rad": 0.5}) == HomeCue("relax")
    assert body_cues.parse({"type": "cue", "cue": "notice", "bearing_rad": float("nan")}) == HomeCue("notice")
    assert body_cues.parse({"type": "cue", "cue": "notice", "bearing_rad": True}) == HomeCue("notice")
    for other in ({"type": "cue", "cue": "thinking"}, {"type": "status", "cue": "notice"}, {"type": "cue"}, "cue", None):
        assert body_cues.parse(other) is None


def test_never_two_cues_inside_the_gap_and_relax_only_ends_an_offer():
    gate = CueGate()
    assert gate.allow("wave", 0.0) == "unknown cue"
    assert gate.allow("relax", 0.0) == "nothing to relax"
    assert gate.allow("notice", 0.0, busy=True) == "busy"
    assert gate.allow("notice", 0.0) is None
    assert gate.allow("offer", CUE_GAP_S - 0.1) == "too soon"
    assert gate.allow("offer", CUE_GAP_S) is None
    assert gate.allow("relax", CUE_GAP_S + 0.1) is None  # relax is never held back by the gap
    assert gate.allow("relax", CUE_GAP_S + 0.2) == "nothing to relax"


class _Response:
    def __init__(self, lines):
        self.status_code, self._lines = 200, lines

    def iter_lines(self, decode_unicode=True):
        return iter(json.dumps(line) for line in self._lines)

    def raise_for_status(self):
        pass

    def close(self):
        pass

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False


def test_the_turn_stream_hands_the_cue_to_the_body_between_the_other_events():
    lines = [
        {"type": "turn_meta", "conversation_id": "c1", "turn_id": "t1"},
        {"type": "status", "text": "thinking"},
        {"type": "cue", "cue": "thinking"},
        {"type": "cue", "cue": "notice"},
        {"type": "delta", "text": "Hi"},
        {"type": "done", "value": {"reply": {"text": "Hi"}}},
    ]
    session = SimpleNamespace(post=lambda *a, **k: _Response(lines))
    events = list(TurnClient("http://hub.example.com", "abc", session=session).stream("hello"))
    cues = [e.body_cue for e in events if e.body_cue is not None]
    assert cues == [HomeCue("notice")]
    assert [e.delta_text for e in events if e.delta_text] == ["Hi"]
    assert events[-1].reply_text == "Hi" and events[-1].body_cue is None
    cue_event = next(e for e in events if e.body_cue is not None)
    assert cue_event.cue is None and cue_event.delta_text is None and cue_event.turn_id == "t1"
