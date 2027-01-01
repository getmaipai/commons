"""What a body shows for a reply, and the few things a person can ask of it out loud. Pure: no robot, no clock.

A bot switches each on by calling it; nothing here moves anything or runs by itself.

* ``MOOD_PRIMITIVE``: the shared mood vocabulary (``reply_tags.MOODS``) rendered with the shared primitive names
  (``expression.primitives``), for a bot that has no clip of its own for a mood.
* ``split_tags``: a reply line with its square-bracket tags taken out, and the moods they named.
* ``cut_with_ease``: a recorded move shortened to a few seconds, gliding back to rest at the end.
* ``spoken_request``: a whole sentence that asks for the body game or for teaching a move. Whole sentences only, so talk
  about a game never starts one.
"""

from __future__ import annotations

import math
import re
from collections.abc import Callable, Sequence

from maipai_bot_host.reply_tags import parse_tag

MOOD_PRIMITIVE: dict[str, str | None] = {
    "happy": "perk", "funny": "perk", "surprised": "perk", "confident": "perk", "delicious": "perk",
    "sad": "settle", "crying": "settle", "sleepy": "settle", "relaxed": "settle",
    "doubt": "tilt", "confused": "tilt", "embarrassed": "tilt", "love": "tilt", "loving": "tilt", "kissy": "tilt",
    "angry": "shake", "cool": "nod", "neutral": None,
}  # fmt: skip

_TAG = re.compile(r"\[([^\[\]\n]{1,60})\]")


def split_tags(text: str) -> tuple[str, list[str]]:
    """The line as a person reads it, with every bracketed tag removed, and the moods its tags named, in order."""
    moods = [tag.name for tag in map(parse_tag, _TAG.findall(text)) if tag.kind == "mood"]
    return re.sub(r"\s{2,}", " ", _TAG.sub("", text)).strip(), moods


def cut_with_ease(
    sample: Callable[[float], Sequence[float]],
    duration: float,
    rest: Sequence[float],
    *,
    limit: float = 3.0,
    ease: float = 0.6,
    step: float = 0.25,
) -> list[tuple[float, tuple[float, ...]]]:
    """``(time, values)`` points every ``step`` seconds of a move of ``duration`` seconds, never past ``limit``.

    The last ``ease`` seconds blend into ``rest`` on a curve that stops gently, and the last point is exactly ``rest``.
    """
    end = min(max(float(duration), 0.0), limit)
    if end <= 0.0:
        return []
    ease = min(ease, end)
    points = []
    for index in range(1, math.ceil(end / step - 1e-9) + 1):
        t = min(index * step, end)
        into = max(0.0, (t - (end - ease)) / ease) if ease > 0 else float(t >= end)
        blend = 1.0 - (1.0 - min(into, 1.0)) ** 2  # ease out
        values = sample(t)
        points.append((t, tuple(float(v) + (float(r) - float(v)) * blend for v, r in zip(values, rest, strict=True))))
    return points


_LEAD = r"(?:(?:hey|ok|okay)\s+)?(?:(?:reachy|robot)\s+)?(?:(?:can|could|will)\s+(?:you|we)\s+)?(?:please\s+)?"
_TAIL = r"(?:\s+(?:with\s+me|now|please))*"
_REQUESTS: tuple[tuple[str, str], ...] = (
    ("stop_game", r"(?:stop|end|quit)\s+(?:the\s+)?game"),
    ("game", r"(?:let'?s\s+)?play\s+(?:the\s+|a\s+)?(?:tilt|head|antenna)\s+(?:game|quiz)"),
    ("teach", r"(?:learn|watch)\s+(?:a\s+|this\s+)?(?:new\s+)?move|let\s+me\s+teach\s+you\s+a\s+move"),
    ("replay", r"(?:do|show\s+me)\s+(?:my|the|that)\s+move"),
)


def spoken_request(text: str) -> str | None:
    """``"game"``, ``"stop_game"``, ``"teach"``, ``"replay"`` or None."""
    line = re.sub(r"[^a-z' ]+", " ", str(text).lower()).strip()
    line = re.sub(r"\s+", " ", line)
    for name, pattern in _REQUESTS:
        if re.fullmatch(_LEAD + "(?:" + pattern + ")" + _TAIL, line):
            return name
    return None
