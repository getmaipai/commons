"""One move per spoken sentence: what a sentence asks for, and how close two moves may sit.

A reply reaches the body as sentences (``speech.reply_stream``). This module names the one move each sentence asks for, taken from
the primitive vocabulary (``expression.primitives``), so the same words get the same move whatever wrote the reply. A motion model
may list which of those moves it has clips for: the list narrows the choice only when the manifest that ships with it states a
license, since an unlicensed set cannot be shipped. Pure: it keeps the last move and its time, and touches no robot.
"""

from __future__ import annotations

import re
import time
from collections.abc import Callable, Mapping, Sequence
from dataclasses import dataclass
from typing import Any

from maipai_bot_host.expression.primitives import PRIMITIVE_NAMES

# The moves a sentence may ask for, in the order a repeat is replaced by the next one.
ORDER: tuple[str, ...] = tuple(name for name in ("nod", "tilt", "glance", "perk", "settle") if name in PRIMITIVE_NAMES)
GAP_S = 0.6  # two moves this close together read as a shiver, so the second one is held
MIN_WORDS = 3  # fewer words than this and a sentence carries no move at all
LONG_WORDS = 14  # a sentence at least this long gets a glance while it is told
GREETINGS = frozenset({"hi", "hello", "hey", "welcome", "thanks", "thank"})
EMPHATIC = frozenset({"amazing", "beautiful", "great", "love", "nice", "perfect", "wonderful", "wow", "yay"})
_WORD = re.compile(r"[a-z']+")


def classify(sentence: str) -> str | None:
    """The move this sentence asks for on its own, or None when it is too short to carry one."""
    text = sentence.strip()
    words = _WORD.findall(text.lower())
    if words and words[0] in GREETINGS:
        return "nod"  # a greeting is formulaic, so it carries a move however few words it has
    if text.endswith("?"):
        return "tilt"
    if "!" in text or any(word in EMPHATIC for word in words):
        return "perk"
    if len(words) < MIN_WORDS:
        return None
    return "glance" if len(words) >= LONG_WORDS else "nod"


@dataclass(frozen=True)
class GesturePack:
    """The moves a motion model has clips for, read from the manifest that ships beside it."""

    name: str
    license: str = ""
    gestures: tuple[str, ...] = ()

    @property
    def licensed(self) -> bool:
        """Whether this set may ship: a manifest with no license says nothing about where the clips came from."""
        return bool(self.license.strip())


def pack_from_manifest(raw: Any) -> GesturePack | None:
    """Read one manifest mapping into a pack, or None when it names no model."""
    if not isinstance(raw, Mapping):
        return None
    name = raw.get("name") or raw.get("model")
    if not isinstance(name, str) or not name.strip():
        return None
    listed = raw.get("gestures") or ()
    gestures = tuple(item.strip() for item in listed if isinstance(item, str) and item.strip()) if isinstance(listed, Sequence) else ()
    license_text = raw.get("license") or raw.get("licence") or ""  # older manifests spell it both ways
    return GesturePack(name.strip(), license_text if isinstance(license_text, str) else "", gestures)


class SentenceGesture:
    """Names the move for each sentence of a reply: never the same one twice in a row, and none inside ``GAP_S`` of the last."""

    def __init__(
        self,
        pack: GesturePack | None = None,
        *,
        clock: Callable[[], float] = time.monotonic,
        gap_s: float = GAP_S,
    ) -> None:
        self.pack = pack
        self.clock = clock
        self.gap_s = gap_s
        self.previous: str | None = None
        self.last_at: float | None = None

    def allowed(self) -> tuple[str, ...]:
        """The moves this body may play: those a licensed pack lists, else all the built-in ones."""
        pack = self.pack
        if pack is None or not pack.licensed:
            return ORDER
        named = tuple(name for name in ORDER if name in frozenset(pack.gestures))
        return named or ORDER

    def reset(self) -> None:
        """Forget the last move, so a new reply starts clean."""
        self.previous = None
        self.last_at = None

    def next(self, sentence: str, *, now: float | None = None) -> tuple[str | None, str | None]:
        """``(gesture, None)`` when the sentence plays one, else ``(gesture_or_None, why_held)``.

        Reasons, first match wins: the sentence is too short to carry a move, the move is the one just played and no other fits,
        or the last move is less than ``gap_s`` old. A held move is still named, so the caller knows what it would have played.
        """
        at = self.clock() if now is None else now
        wanted = classify(sentence)
        if wanted is None:
            return None, "too short"
        pool = [name for name in self.allowed() if name != self.previous]
        if not pool:
            return None, "one move left"
        chosen = wanted if wanted in pool else _after(wanted, pool)
        if chosen is None:
            return None, "no move fits"
        if self.last_at is not None and at - self.last_at < self.gap_s:
            return wanted, "too soon"
        self.previous, self.last_at = chosen, at
        return chosen, None


def _after(wanted: str, pool: list[str]) -> str | None:
    """The first move after ``wanted`` in ``ORDER`` that the pool still holds."""
    start = ORDER.index(wanted) if wanted in ORDER else 0
    for offset in range(len(ORDER)):
        candidate = ORDER[(start + offset) % len(ORDER)]
        if candidate in pool:
            return candidate
    return None
