import pytest

from maipai_bot_host.expression.primitives import PRIMITIVE_NAMES
from maipai_bot_host.presence import reply_shows as shows
from maipai_bot_host.reply_tags import MOODS


def test_every_mood_has_a_known_primitive_or_none():
    assert set(shows.MOOD_PRIMITIVE) == set(MOODS)
    assert {p for p in shows.MOOD_PRIMITIVE.values() if p} <= set(PRIMITIVE_NAMES)


def test_split_tags_removes_every_tag_and_keeps_the_moods():
    assert shows.split_tags("[happy] Nice one. [rain]It rains[/rain] [sad] Oh.") == ("Nice one. It rains Oh.", ["happy", "sad"])
    assert shows.split_tags("No tags here.") == ("No tags here.", [])


def test_cut_with_ease_stops_at_the_limit_on_the_rest_pose():
    points = shows.cut_with_ease(lambda t: (10.0, t), 9.0, (0.0, 0.0))
    assert points[-1] == (3.0, (0.0, 0.0))
    assert points[0] == (0.25, (10.0, 0.25))
    assert all(a[1][0] >= b[1][0] for a, b in zip(points, points[1:]))
    assert shows.cut_with_ease(lambda t: (1.0,), 1.0, (0.0,))[-1] == (1.0, (0.0,))
    assert shows.cut_with_ease(lambda t: (1.0,), 0.0, (0.0,)) == []


@pytest.mark.parametrize(
    ("text", "want"),
    [
        ("Let's play the tilt game!", "game"),
        ("can we play a head quiz with me", "game"),
        ("stop the game", "stop_game"),
        ("Learn a new move.", "teach"),
        ("watch this move", "teach"),
        ("Okay Reachy, do my move", "replay"),
        ("I used to play a tilt game as a kid", None),
        ("how do I learn a move in chess", None),
        ("", None),
    ],
)
def test_only_a_whole_request_counts(text, want):
    assert shows.spoken_request(text) == want
