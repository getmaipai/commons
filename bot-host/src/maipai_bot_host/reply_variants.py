"""Canned spoken replies come from variant pools, never one fixed string (owner rule, 2026-11-25).

Each reply kind (dance start, look left, okay ...) has 4 to 8 short natural lines. ``pick(kind)``
returns one at random but never the same line twice in a row for that kind. ``seed(n)`` makes the
picks repeatable for tests. The lines go through the normal text-to-speech path; nothing is
precomputed, and no clip cache is keyed by these lines.

To add a variant: append a line to the kind's tuple in ``POOLS`` (under 8 words, plain, friendly,
no em dash). To add a kind: add a key with at least ``MIN_VARIANTS`` lines.
``tests/test_reply_variants.py`` fails when a kind has fewer than ``MIN_VARIANTS`` lines.
A line may hold ``{name}`` fields; pass them as keyword arguments to ``pick``.
"""

from __future__ import annotations

import random
import threading

MIN_VARIANTS = 4
MAX_VARIANTS = 8
MAX_WORDS = 8

POOLS: dict[str, tuple[str, ...]] = {
    "dance_start": (
        "Let's dance.",
        "Okay, watch this.",
        "Time to dance.",
        "Here I go.",
        "Let's move.",
        "Dance time.",
    ),
    "look_left": (
        "Looking left.",
        "Okay, left.",
        "Over to the left.",
        "Checking left.",
        "Left it is.",
    ),
    "look_right": (
        "Looking right.",
        "Okay, right.",
        "Over to the right.",
        "Checking right.",
        "Right it is.",
    ),
    "turn_left": (
        "Turning left.",
        "Okay, turning left.",
        "Turning to the left.",
        "Heading left.",
    ),
    "turn_right": (
        "Turning right.",
        "Okay, turning right.",
        "Turning to the right.",
        "Heading right.",
    ),
    "look_up": (
        "Looking up.",
        "Okay, up.",
        "Checking up high.",
        "Up we go.",
    ),
    "look_around": (
        "Looking around.",
        "Let me look around.",
        "Taking a look around.",
        "Having a look.",
        "Okay, looking around.",
    ),
    "look_away": (
        "Looking away.",
        "Okay, looking away.",
        "Eyes elsewhere.",
        "Looking somewhere else.",
    ),
    "sequence": (
        "Looking {steps}.",
        "Okay, {steps}.",
        "Sure, {steps}.",
        "Here goes, {steps}.",
    ),
    # The AI could not be reached (what went wrong, then what to do). Spoken by the own-LLM brain and the turn's model_failed path.
    "ai_down": (
        "I can't reach my AI. Check its settings.",
        "My AI is not answering. Check its settings.",
        "No answer from my AI. Check its settings.",
        "My brain is offline. Check the AI settings.",
    ),
    # The link to home returned after a lost turn.
    "back_online": (
        "I'm back in touch with home.",
        "Home is back. Thanks for waiting.",
        "I can reach home again.",
        "I'm connected to home again.",
    ),
    "thinking": (
        "Let me think.",
        "One moment.",
        "Let me check.",
        "Give me a second.",
        "Let me see.",
        "Hang on a sec.",
    ),
    "ack": (
        "Okay.",
        "Sure.",
        "You got it.",
        "Done.",
        "Okay, done.",
        "Sure thing.",
    ),
    "clock_time": (
        "It's {time}.",
        "Right now it's {time}.",
        "The time is {time}.",
        "It's {time} right now.",
    ),
    "clock_date": (
        "It's {weekday}, {month} {day}.",
        "Today is {weekday}, {month} {day}.",
        "It's {month} {day}, {weekday}.",
        "Today is {month} {day}, {weekday}.",
    ),
    "tool_answer": (
        "The answer is {answer}.",
        "That comes to {answer}.",
        "I get {answer}.",
        "It works out to {answer}.",
    ),
    "tool_error": (
        "That did not work. Try another way.",
        "Calculation failed. Check numbers and retry.",
        "I cannot convert those units. Name both units.",
        "Date not clear. Say month, day, and year.",
    ),
    "web_search_child": (
        "Child active. I will not search the web.",
        "A child is active. Search stays off.",
        "Search is blocked while a child is near.",
        "I cannot search while a child is near.",
    ),
    "web_search_rate": (
        "Too many searches. Wait, then try again.",
        "Search limit reached. Try again later.",
        "Many searches in one hour. Wait and retry.",
        "Search limit reached for now. Wait a while.",
    ),
    "web_search_cooldown": (
        "I just searched. Wait a few seconds.",
        "Wait a few seconds before searching again.",
        "Wait a few seconds before the next search.",
        "Give search a moment, then ask again.",
    ),
    "web_search_timeout": (
        "Search timed out. Check your internet.",
        "Search took too long. Check your connection.",
        "The search engine timed out. Check your connection.",
        "Search stalled. Check your internet and retry.",
    ),
    "web_search_no_date": (
        "I found pages, but none gave a date.",
        "The results did not say when.",
        "I could not find a date.",
        "No date turned up. I will not guess.",
    ),
    "web_search_failed": (
        "Search failed. Check your internet and retry.",
        "No results arrived. Check your connection.",
        "Search did not work. Check your connection.",
        "Results unavailable. Check your internet and retry.",
    ),
    "chat_memory_skip": (
        "Okay, I will not keep your next words.",
        "Got it. I will skip your next words.",
        "Sure. Your next words stay unsaved.",
        "Okay. I will not remember the next thing.",
    ),
    "chat_memory_forgot": (
        "Done. I forgot what I learned about you.",
        "Okay. I cleared everything I kept about you.",
        "All forgotten. I start fresh.",
        "Done. Nothing is kept about you now.",
    ),
    "voice_test": (
        "Hi, I'm your robot. I sound like this.",
        "Hello. This is my voice.",
        "Hi there. How do I sound?",
        "Hello, this is how I sound.",
        "Hi. This is what my voice sounds like.",
    ),
    "web_search_missing": (
        "Web search is not installed. Install its extra.",
        "Search package missing. Install the web-search extra.",
        "Cannot search. Install the web-search extra first.",
        "Install the web-search extra, then try again.",
    ),
}

_rng = random.Random()
_last: dict[str, str] = {}
_lock = threading.Lock()


def seed(value: int | None) -> None:
    """Make later picks repeatable (tests); also forgets each kind's last pick."""
    with _lock:
        _rng.seed(value)
        _last.clear()


def pick(kind: str, **fields: str) -> str:
    """One variant of ``kind``, never the one used last for that kind."""
    pool = POOLS[kind]
    with _lock:
        previous = _last.get(kind)
        choices = [line for line in pool if line != previous] or list(pool)
        line = _rng.choice(choices)
        _last[kind] = line
    return line.format(**fields) if fields else line


def variants(kind: str, **fields: str) -> tuple[str, ...]:
    """Every line a kind can say (tests and docs)."""
    return tuple(line.format(**fields) if fields else line for line in POOLS[kind])
