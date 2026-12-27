"""What a bot adds to the shared dashboard server, registered once with ``seams.set_dashboard_hooks(DashboardHooks(...))``.

The server serves the body page, the primitive buttons, the live state and the settings routes. Everything else (a bot's pairing routes,
its own links, its page files, how its body client is built) comes through these hooks. Nothing here imports a bot or the server.
"""

from __future__ import annotations

import argparse
from collections.abc import Callable, Mapping
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from maipai_bot_host.hal.seam import BodyProfile
from maipai_bot_host.mind import MindSource


@dataclass(frozen=True)
class DashboardBody:
    """What ``DashboardHooks.body_factory`` returns for the command line launcher: the pieces of one ``DashboardServer``."""

    client: Any  # whatever the body's HAL seam gives (actuator, state feed, presence)
    profile: BodyProfile
    settings: Any = None  # the bot's settings page backend; None: ``make_settings`` or ``seams.settings_backend_factory``
    extras: Mapping[str, Any] = field(
        default_factory=dict
    )  # the bot's own server parts (for example a pairing store); None-like empty: ``make_extras``


@dataclass(frozen=True)
class DashboardHooks:
    """The bot's additions. Every field is optional; ``static_dir`` is needed for the page itself."""

    # The folder holding dashboard.html, dashboard.js and dashboard.css. None: those three addresses answer 404 "not found".
    static_dir: Path | None = None
    # More GET path prefixes that go to the settings backend, besides "/settings" and "<identity.api_prefix>/settings".
    settings_prefixes: tuple[str, ...] = ()
    # (label, href) links put before "Settings" in the nav bar added to the index page.
    nav_links: tuple[tuple[str, str], ...] = ()
    # (handler, path) -> True when the bot answered the GET itself. Runs first. The handler offers
    # ``_send(status, bytes, content_type)``, ``_json(status, payload)``, ``_error(status, message)``, ``_local_admin()``,
    # ``client_address`` and ``server`` (the DashboardServer: ``.extras``, ``.profile``, ``.settings``).
    get_route: Callable[[Any, str], bool] | None = None
    # (handler, path, body) -> True when the bot answered the POST itself. Runs after the settings routes, inside the server's
    # BodyLost / OutOfEnvelope / NotSupported handling, before the shared /api/muted and /api/primitive routes.
    post_route: Callable[[Any, str, dict[str, Any]], bool] | None = None
    # () -> the bot's own server parts, used when DashboardServer is given no ``extras``: for example {"pairing_store": PairingStore()}.
    make_extras: Callable[[], dict[str, Any]] | None = None
    # (extras) -> the settings backend, used when DashboardServer is given none; None: ``seams.settings_backend_factory``.
    make_settings: Callable[[dict[str, Any]], Any] | None = None
    # (args) -> DashboardBody for ``python -m <package>.dashboard``; args has fake, daemon_host, daemon_port, host and port.
    body_factory: Callable[[argparse.Namespace], DashboardBody] | None = None
    # (server) -> optional bot-neutral live mind source.
    mind_source: Callable[[Any], MindSource] | None = None
