"""PERCEPT-40: one attention scorer, modes as values, and the story in Home's robot-attend-and-scan design, section 6."""

import json
from pathlib import Path

from maipai_bot_host.presence.interest import Candidate, InterestScorer, MODES

ROOT = Path(__file__).resolve().parents[2]


def run(scorer, t, seconds, *cands):
    """Feed the same candidates every half second; return (end time, last target id)."""
    target = None
    for _ in range(int(seconds * 2)):
        t += 0.5
        target = scorer.step(t, list(cands))
    return t, target


def you(**kw):
    return Candidate("you", "person", **kw)


def tv(**kw):
    return Candidate("tv", "screen", playing=True, **kw)


def dog(**kw):
    return Candidate("dog", "pet", **kw)


def test_the_story():
    s = InterestScorer(mode="company")
    t, target = run(s, 0.0, 3, you(moving=0.6))
    assert target == "you"  # you sit down and look at it
    t, target = run(s, t, 25, you(), tv())
    assert target == "tv"  # you settle, facing the TV
    t, target = run(s, t, 3, you(moving=0.9, sound=True), tv())
    assert target == "you"  # you move a lot or make a noise
    t, target = run(s, t, 25, you(), tv())
    assert target == "tv"  # you settle again
    t, target = run(s, t, 4, you(), tv(), dog(moving=0.9))
    assert target == "dog"  # the dog walks in
    t, target = run(s, t, 30, you(), tv(), dog())
    assert target == "tv"  # the dog lies down and chews


def test_being_spoken_to_wins_at_once():
    s = InterestScorer(mode="company")
    t, _ = run(s, 0.0, 20, you(), tv())
    assert s.step(t + 0.1, [you(addressing_me=True, sound=True), tv()]) == "you"


def test_no_twitching():
    s = InterestScorer(mode="company")
    t, seen = 0.0, []
    for i in range(40):
        t += 0.5
        a, b = (0.30, 0.34) if i % 2 else (0.34, 0.30)
        seen.append(s.step(t, [Candidate("a", "person", moving=a), Candidate("b", "person", moving=b)]))
    assert sum(1 for x, y in zip(seen, seen[1:]) if x != y) <= 4


def test_nothing_and_modes():
    assert InterestScorer(mode="company").step(1.0, []) is None
    quiet = InterestScorer(mode="quiet")
    assert quiet.step(1.0, [you(moving=1.0), Candidate("door", "sound", sound=True)]) == "door"
    viewing = InterestScorer(mode="viewing")
    assert run(viewing, 0.0, 10, you(moving=1.0), tv())[1] == "tv"
    watch = InterestScorer(mode="watch")
    assert run(watch, 0.0, 60, you(), tv())[1] == "you"  # people do not fade, screens are not watched


def test_modes_match_the_spec_vocabulary():
    spec = json.loads((ROOT / "spec" / "vocab" / "attention-modes.json").read_text())["modes"]
    assert set(MODES) == set(spec)
    for name, values in MODES.items():
        for key in ("looks_for", "fades", "rests_on"):
            assert values[key] == spec[name][key]
