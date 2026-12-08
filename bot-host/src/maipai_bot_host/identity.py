"""Who this host is: the one place a bot names itself.

Shared code never writes a bot's name. A bot repo calls ``configure`` once, at import time of its own package, with a ``BotIdentity``;
shared modules read it with ``current()``. A host that never configured an identity fails with one plain message, not a silent default.
"""

from __future__ import annotations

from collections.abc import Callable, Mapping
from dataclasses import dataclass, field


@dataclass(frozen=True)
class BotIdentity:
    command: str  # the command a person types, for example in advice text: "Run `<command> pair`"
    api_prefix: str  # where the bot's own HTTP API lives, for example "/api/<command>"
    settings_port_env: str  # the environment variable that overrides the settings page port
    settings_port_default: int = 8051
    # Extra watched-part rows the bot adds to the shared table: name -> (plain sentence, short label on the robot's banner row).
    extra_parts: Mapping[str, tuple[str, str]] = field(default_factory=dict)
    # How the bot is named to a person in spoken and written text ("StackChan"). Empty means use ``command``.
    product_name: str = ""
    # Returns the bot's persona text for the brain's system prompt. None means the brain uses no extra persona text.
    persona_text: Callable[[], str] | None = None

    @property
    def display_name(self) -> str:
        return self.product_name or self.command

    def persona(self) -> str:
        return self.persona_text() if self.persona_text else ""


_current: BotIdentity | None = None


def configure(identity: BotIdentity) -> None:
    """Set this host's identity. Safe to call again with the same value; the last call wins."""
    global _current
    _current = identity
    from maipai_bot_host import part_labels

    part_labels.register(identity.extra_parts)


def current() -> BotIdentity:
    if _current is None:
        raise RuntimeError(
            "No bot identity is set. The bot's package must call maipai_bot_host.identity.configure(BotIdentity(...)) when it is imported."
        )
    return _current
