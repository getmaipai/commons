"""The rule: a bot never guilts a person. It never blames them for being away, not talking or not playing, never says it suffered
because of them, and never asks them not to leave. A warm greeting is fine; a reproach is not.

``is_guilt`` checks a line the bot would say on its own (English patterns only). Ordinary facts stay allowed.
"""

from __future__ import annotations

import re

_DOING = r"(talk|play|visit|spend|chat|hang out|pay attention|come|say hi|care)"
_PATTERNS = tuple(
    re.compile(p)
    for p in (
        rf"\byou never (even |ever )?{_DOING}\b",
        rf"\bwhy (don't|do not|didn't|did not|won't) you (ever )?{_DOING}\b",
        rf"\byou (don't|do not|never) (even |ever )?{_DOING} (with |to )?me\b",
        r"\byou (forgot|ignored|abandoned|left|neglected) (about )?me\b",
        r"\b(don't|do not|please don't) (leave|go)( me| yet| away)?[.!]*$",
        r"\b(don't|do not) leave me\b",
        r"\b(lonely|sad|alone|bored|hurt) without you\b",
        r"\byou (made|make) me (so )?(sad|lonely)\b",
    )
)


def is_guilt(line: str) -> bool:
    text = " ".join(line.lower().replace("\u2019", "'").split())
    return any(p.search(text) for p in _PATTERNS)
