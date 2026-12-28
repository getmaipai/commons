"""Who this host is: the one place a bot names itself.

Shared code never writes a bot's name. A bot repo calls ``configure`` once, at import time of its own package, with a ``BotIdentity``;
shared modules read it with ``current()``. A host that never configured an identity fails with one plain message, not a silent default.
"""

from __future__ import annotations

from collections.abc import Callable, Mapping
from dataclasses import dataclass, field


@dataclass(frozen=True)
class StockBrain:
    """The bot maker's own software as the robot ships: the one brain kind a body declares once, on its identity."""

    label: str  # the kind's name on the Brain page
    description: str  # one plain sentence under the label
    uses_cloud_service: bool  # true: conversations leave the home (shows the notice, counts as an outside-address path)
    needs_account: bool = False  # true: the card adds the account line

    def __post_init__(self) -> None:
        if not self.label.strip() or not self.description.strip():
            raise ValueError("A stock brain needs a label and a description. Give both when you declare BotIdentity.stock_brain.")


@dataclass(frozen=True)
class BotIdentity:
    command: str  # the command a person types, for example in advice text: "Run `<command> pair`"
    api_prefix: str  # where the bot's own HTTP API lives, for example "/api/<command>"
    settings_port_env: str  # the environment variable that overrides the settings page port
    settings_port_default: int = 8051
    # Extra watched-part rows the bot adds to the shared table: name -> (plain sentence, short label on the robot's banner row).
    extra_parts: Mapping[str, tuple[str, str]] = field(default_factory=dict)
    # How the bot is named to a person in spoken and written text ("Bot"). Empty means use ``command``.
    product_name: str = ""
    # Returns the bot's persona text for the brain's system prompt. None means the brain uses no extra persona text.
    persona_text: Callable[[], str] | None = None
    # The dashboard's brand mark (one file for both themes; an optional "{theme}" becomes light or dark) and the name beside it.
    # Empty means the shared default. A bot sets these in its package ``__init__``; the dashboard shell reads them on every call.
    brand_icon: str = "/assets/brand/maipai-icon-light.png"
    brand_title: str = "MaiPai"
    # The dashboard's sidebar and bottom bar: (id, label, path, icon path) items. None or empty means the shared six
    # (``shell_style.NAV``). Read on every call through ``shell_style.nav()``.
    nav: tuple[tuple[str, str, str, str], ...] | None = None
    # The shared capabilities this bot's body implements (names in ``capabilities.KNOWN``). Shared code asks
    # ``capabilities.supports(name)``; a bot adds a name when it gains the skill.
    capabilities: frozenset[str] = frozenset()
    # The maker's own software as the robot ships, offered as the brain kind ``stock`` next to Home, Own and Local Mini.
    # None means this bot has no stock kind and the kind is not listed.
    stock_brain: StockBrain | None = None
    # The host services (release check, update, managed service, health). Each is optional; an empty value takes the derived default
    # filled in below, so ``identity.current().service_label`` is always the final text.
    repo: str = ""  # the GitHub "owner/name" releases are fetched from; empty means this bot has no release channel
    service_label: str = ""  # the macOS launchd label; default "com.maipai.<command>"
    service_unit: str = ""  # the Linux systemd user unit; default "<command>.service"
    service_task: str = ""  # the Windows task name and the service description ("<task> host"); default "MaiPai <display name>"
    dist_name: str = ""  # the installed distribution name, for version lookups; default "maipai-<command>"
    package: str = "maipai_body"  # the bot's importable Python package: `python -m <package>.cli`, and the install check of an update
    # Camera horizontal field of view in degrees. None uses the shared camera default.
    hfov_deg: float | None = None

    def __post_init__(self) -> None:
        # frozen dataclass: fill the derived defaults once, at construction
        if not self.service_label:
            object.__setattr__(self, "service_label", f"com.maipai.{self.command}")
        if not self.service_unit:
            object.__setattr__(self, "service_unit", f"{self.command}.service")
        if not self.service_task:
            object.__setattr__(self, "service_task", f"MaiPai {self.display_name}")
        if not self.dist_name:
            object.__setattr__(self, "dist_name", f"maipai-{self.command}")

    @property
    def display_name(self) -> str:
        return self.product_name or self.command

    def persona(self) -> str:
        return self.persona_text() if self.persona_text else ""


DEFAULT_BRAND_ICON = "/assets/brand/maipai-icon-light.png"
DEFAULT_BRAND_TITLE = "MaiPai"

_current: BotIdentity | None = None


def configure(identity: BotIdentity) -> None:
    """Set this host's identity. Safe to call again with the same value; the last call wins."""
    global _current
    from maipai_bot_host import capabilities

    capabilities.validate(identity.capabilities)
    _current = identity
    from maipai_bot_host import part_labels

    part_labels.register(identity.extra_parts)


def declared_capabilities() -> frozenset[str]:
    """The configured bot's capabilities; empty when no identity is configured."""
    return frozenset() if _current is None else frozenset(_current.capabilities)


def current() -> BotIdentity:
    if _current is None:
        raise RuntimeError(
            "No bot identity is set. The bot's package must call maipai_bot_host.identity.configure(BotIdentity(...)) when it is imported."
        )
    return _current


def current_or_none() -> BotIdentity | None:
    """Configured identity, if any; shared defaults may be used before a bot configures itself."""
    return _current


BOT_TOKEN = "@@bot@@"
COMMAND_TOKEN = "@@command@@"
GENERIC_BOT = "robot"
GENERIC_COMMAND = "robot"


def fill_tokens(text: str, *, for_format: bool = False) -> str:
    """Replace ``@@bot@@`` with the bot's display name and ``@@command@@`` with its command, read from the identity on every call
    (nothing is cached, so a changed identity shows at once). With no identity configured: "robot" and "robot". Run it before
    ``str.format``; ``for_format=True`` doubles braces in the inserted names so the format call turns them back."""
    if "@@" not in text:
        return text
    if _current is None:
        bot, command = GENERIC_BOT, GENERIC_COMMAND
    else:
        bot, command = _current.display_name, _current.command
    if for_format:
        bot, command = bot.replace("{", "{{").replace("}", "}}"), command.replace("{", "{{").replace("}", "}}")
    return text.replace(BOT_TOKEN, bot).replace(COMMAND_TOKEN, command)
