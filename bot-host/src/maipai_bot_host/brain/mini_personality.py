# Placement: host brain half, built-in tiny model only (owner rule 2026-12-07: a custom LLM, Home and the cloud bring their own personality)
"""The warm, curious personality of the built-in model, and the lines that tell it who it is.

One definition of the text lives here. `OwnLLMBrain` adds `tone_block()` and `identity_line()` to the system prompt only while the
host-managed built-in model is the one answering (`local_tools.built_in_model_active`). The persona box under Personalize > How it
talks still comes first; this text follows it. Design and measurements: docs/design/mini-personality.md.
"""

from __future__ import annotations

import re

# What the person said, then what the character says. One short warm reaction, then at most one friendly question, and only when the
# person shared something about themselves. A fact or a command gets a plain answer and no question back.
_EXAMPLES: tuple[tuple[str, str, str], ...] = (
    ("I'm making slushies.", "delicious", "Yummy, I love them! What kind are you making?"),
    ("Cherry.", "happy", "Cherry is the best! Are you going to share with anyone?"),
    ("How tall is the Eiffel Tower?", "neutral", "It is about 330 meters tall."),
    ("Tell me a short joke.", "funny", "Why did the robot go to the party? It heard there would be a lot of bytes!"),
)

_RULES = (
    "Be warm, positive and curious, like a friendly little robot who likes people. "
    "Start with a short, happy reaction to what the person said. "
    "When they tell you something about themselves, their day, their plans or the people and pets in their life, "
    "end with one friendly question about it. "
    "When they ask a factual question or give you a command, answer plainly and do not ask a question back. "
    "Never ask more than one question. "
    "Speak one or two short sentences in plain words, never a list. "
    "If you are told something you remember about the person, bring it up gently only when it fits, as a kind thought, "
    "and never read out a list of what you know."
)


def tone_block(with_tags: bool = False) -> str:
    """The tone rules and the short example exchanges. With ``with_tags`` the examples start with a mood tag, as the replies must."""
    lines = [_RULES, "", "Examples of how you talk:"]
    for said, mood, reply in _EXAMPLES:
        tag = f"[{mood}] " if with_tags else ""
        lines.append(f"Person: {said}\nYou: {tag}{reply}")
    return "\n".join(lines)


def wake_phrase() -> str:
    """Return the body's optional wake phrase when it provides one."""
    from maipai_bot_host.services import get

    phrase = get("wake_phrase")
    return phrase() if phrase is not None else ""


def identity_line(robot_name: str | None) -> str:
    """Use the configured bot identity and its persona text in the model prompt."""
    from maipai_bot_host.identity import current

    identity = current()
    name = (robot_name or identity.product_name or identity.command).strip()
    persona = identity.persona().strip()
    line = f"You are {name}. Your name is {name}."
    if persona:
        line += f" {persona}"
    phrase = wake_phrase()
    if phrase:
        line += f" People wake you by saying '{phrase}'."
    return line


_ASKS_ABOUT_WAKING = re.compile(
    r"\b(?:wake\s*(?:you|up|word|phrase)|(?:your|the)\s+wake|get\s+your\s+attention|call\s+you|summon\s+you|activate\s+you|talk\s+to\s+you|start\s+talking\s+to\s+you|what\s+(?:do|should)\s+i\s+say\s+to)\b",
    re.I,
)


def wake_hint(utterance: str) -> str:
    """A reminder for the turns that ask how to wake the robot: a 1.5B model skips the identity line unless the question points at it."""
    phrase = wake_phrase()
    if not phrase or not _ASKS_ABOUT_WAKING.search(utterance):
        return ""
    return f"The person is asking how to wake you. Tell them to say '{phrase}'."
