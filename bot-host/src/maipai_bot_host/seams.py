"""What a bot tells the shared package, in one light module.

A bot calls these once, when its own package is imported. This module imports nothing heavy (no numpy, no requests), so a bot that fills
its seams does not load the speech engines; the shared code reads each answer on first use. Each answer is a callable, so the bot may
import its own heavy modules late.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable, Mapping
from pathlib import Path
from typing import Any

pin_source: Callable[[str, str], Any] | None = None  # (asset_id, unavailable_hint) -> PinnedAsset
spec_resolver: Callable[[], Path] | None = None  # the shared spec directory
command_phrases_source: Callable[[], Iterable[str]] | None = None  # the first phrase of each fixed command
setting_keys_source: Callable[[], Any] | None = None  # the bot's setting-key module
repo_root: Path | None = None  # the bot's repository folder (audio captures are refused inside it)
packaged_robot_assets: Path | None = None  # the robot-assets.json a bot's wheel carries; used when the shared spec directory has none
footer_css: str = ""  # the bot's page footer style (for example its legal notice), added to every wrapped dashboard page
left_top_html: Callable[[], str] | None = None  # markup above the search field on every page (a robot picker); None or "" draws none
footer_html_fn: Callable[[], str] | None = None  # returns the bot's page footer markup; None means no footer
power_source: Callable[[], Mapping[str, Any] | None] | None = None  # () -> the bot's power reading (power_panel); None: unknown
health_source: Callable[[], Mapping[str, Any] | None] | None = None  # () -> measured health fields
power_curve: tuple[tuple[float, float, float], ...] | None = None  # (volts, minutes_left, battery_level), highest volts first
wake_store_reader: Callable[[], Mapping[str, Any] | None] | None = None  # () -> wake setting values
wake_store_writer: Callable[[str, Any], None] | None = None  # (key, value) -> None

time_read: Callable[[str], Mapping[str, Any] | None] | None = None  # (unit) -> source, state, line, supported, zone (time_page.py)
time_save_source: Callable[[str, str], Mapping[str, Any] | None] | None = None  # (unit, source) -> pushed, message
time_save_zone: Callable[[str, str], Mapping[str, Any] | None] | None = None  # (unit, zone) -> pushed, message
network_facts: Callable[[], Mapping[str, Any] | None] | None = None  # () -> extra steps, robots, address, away card (network_page)

wake_descriptions: Mapping[str, str] | None = None  # method id -> what it means on this bot's body

settings_backend_factory: Callable[[], Any] | None = None  # () -> the bot's settings page backend (route_get, route_post, language)
settings_body_limit: Callable[[str], int | None] | None = None  # (path) -> largest POST body in bytes, None = local_guard.MAX_JSON_BODY
settings_prepare_body: Callable[[str, dict, str], None] | None = None  # (path, body, client_ip) -> None; may add server-made fields
data_dir_fn: Callable[[], Path] | None = None  # () -> the data folder; None: MAIPAI_BOT_DATA_DIR, else ~/.local/share/maipai-bot
sensor_settle_s: float = 30.0  # seconds light and camera readings are ignored after a set down (run_loop)
service_env_extra: dict[str, str] = {}  # fixed environment variables the managed service always sets (name -> value)
service_env_pass: tuple[str, ...] = ()  # more variables a hand-started host hands to the service (the settings port variable always is)
settings_table_source: Any = None  # a SettingsTable, or a callable returning one: the page table of the settings engine
expression_hooks: dict[str, Any] = {}  # profile id -> expression.hooks.ExpressionHooks: the motion kit and per-body rules of the engine
dashboard_hooks: Any = None  # a dashboard.hooks.DashboardHooks: the bot's routes, links, extras and body factory for the dashboard server
selftest_checks_source: Callable[[], Iterable[Any]] | None = None  # () -> the bot's list of selftest.core.Check; None means no checks
health_pair_wording: bool = False  # True: an empty robot list says "paired" and names `<command> pair`; False: "connected"
robot_health: Callable[[], tuple[Any, Any]] | None = None  # () -> (checks, events) for the shared health document; None means nothing extra


def set_robot_health(fn: Callable[[], tuple[Any, Any]] | None) -> None:
    """The bot's robot health reader: a function returning ``(checks, events)`` for the shared health document. Read at build time."""
    global robot_health
    robot_health = fn


def set_left_top(fn: Callable[[], str] | None) -> None:
    """The bot's block above the search field, drawn by the dashboard shell and the settings page on every page. Read at render time."""
    global left_top_html
    left_top_html = fn


def set_power_source(fn: Callable[[], Mapping[str, Any] | None] | None) -> None:
    """The bot's power reading for the shared power panel: ``{"state": "plugged" | "battery" | "low", "volts": float, "battery_level":
    0.0 to 1.0, "updated_at": epoch seconds or ISO 8601, "warn_volts": float, "urgent_volts": float}`` (the last two are the body's
    own measured low-battery voltages). Only ``state`` is needed; leave out what is not measured, or return None."""
    global power_source
    power_source = fn


def set_wake_store(read: Callable[[], Mapping[str, Any] | None] | None, write: Callable[[str, Any], None] | None) -> None:
    """Set the store accessors for shared wake settings."""
    global wake_store_reader, wake_store_writer
    wake_store_reader, wake_store_writer = read, write


def set_time_facts(
    read: Callable[[str], Mapping[str, Any] | None] | None,
    save_source: Callable[[str, str], Mapping[str, Any] | None] | None,
    save_zone: Callable[[str, str], Mapping[str, Any] | None] | None,
) -> None:
    """The bot's part of the shared Time page (``time_page``).

    - ``read(unit)``: ``{"source", "state", "line", "supported", "zone": None | {"id", "zones": [{"id", "label"}]}}`` for one robot.
      ``unit`` is the picked robot, "" for a bot with one body; the bot checks it against its own paired robots.
    - ``save_source(unit, source)`` and ``save_zone(unit, zone)``: change it and return ``{"pushed": bool, "message": str}``.
      The source has already passed the shared rule. A refusal raises ``time_page.Refused`` with a plain sentence;
      any other exception is hidden behind one generic sentence.

    Any argument may be None: a robot whose clock this host cannot change passes only ``read`` and the page shows the controls off."""
    global time_read, time_save_source, time_save_zone
    time_read, time_save_source, time_save_zone = read, save_source, save_zone


def set_network_facts(read: Callable[[], Mapping[str, Any] | None] | None) -> None:
    """The bot's part of the shared Network page (``network_page``). ``read()`` returns the bot's own extras:

    - ``checks``: ``[{"state": "ok" | "warn" | "fail", "line": str}]``, steps only this bot can test.
    - ``robots``: ``[{"name", "online"}]``, used when the health document has none.
    - ``address``: this computer's address.
    - ``away``: ``None``, or ``{"phase": "not_set_up" | "joining" | "on" | "off", "line", "address"}``.

    The page only shows the away card; a switch comes back with the first bot that can really turn the away connection on and off."""
    global network_facts
    network_facts = read


def set_wake_descriptions(words: Mapping[str, str] | None) -> None:
    """One plain sentence per wake method id saying what it means on this body, for example what ``physical`` is."""
    global wake_descriptions
    wake_descriptions = dict(words) if words else None


def set_health_source(fn: Callable[[], Mapping[str, Any] | None] | None) -> None:
    """Set the bot's measured health reader. Return only available health fields."""
    global health_source
    health_source = fn


def set_power_curve(curve: Iterable[tuple[float, float, float]] | None) -> None:
    """Set voltage points ``(volts, minutes_left, battery_level)`` in highest-voltage-first order."""
    global power_curve
    power_curve = tuple(curve) if curve is not None else None


def set_pin_source(source: Callable[[str, str], Any] | None) -> None:
    global pin_source
    pin_source = source


def set_spec_resolver(resolver: Callable[[], Path] | None) -> None:
    global spec_resolver
    spec_resolver = resolver


def set_command_phrases(source: Callable[[], Iterable[str]] | None) -> None:
    global command_phrases_source
    command_phrases_source = source


def set_setting_keys(source: Callable[[], Any] | None) -> None:
    global setting_keys_source
    setting_keys_source = source


def set_repo_root(path: Path | None) -> None:
    global repo_root
    repo_root = Path(path).resolve() if path is not None else None


def set_packaged_robot_assets(path: Path | None) -> None:
    """The asset pin file a bot's wheel carries. ``link.assets`` reads it at import, so set it before that module is imported."""
    global packaged_robot_assets
    packaged_robot_assets = Path(path) if path is not None else None


def set_footer(css: str, html_fn: Callable[[], str]) -> None:
    """The bot's footer (its legal notice, for example) for every dashboard page the shell wraps. Default: none."""
    global footer_css, footer_html_fn
    footer_css = css
    footer_html_fn = html_fn


def set_settings_backend_factory(factory: Callable[[], Any] | None) -> None:
    global settings_backend_factory
    settings_backend_factory = factory


def set_settings_body_limit(hook: Callable[[str], int | None] | None) -> None:
    """The bot's per-path cap on a settings POST body. Return None to use the shared default."""
    global settings_body_limit
    settings_body_limit = hook


def set_settings_prepare_body(hook: Callable[[str, dict, str], None] | None) -> None:
    """A step run on each settings POST body after it is parsed and any client "_source" is dropped; it gets the path and the client IP."""
    global settings_prepare_body
    settings_prepare_body = hook


def set_data_dir(fn: Callable[[], Path] | None) -> None:
    """The bot's data folder function. The service, update and handover commands keep their files there."""
    global data_dir_fn
    data_dir_fn = fn


def set_sensor_settle_s(seconds: float) -> None:
    global sensor_settle_s
    sensor_settle_s = float(seconds)


def set_service_env(extra: dict[str, str] | None = None, pass_through: Iterable[str] = ()) -> None:
    """What the managed service sets (``extra``: name -> value) and copies from the starting environment (``pass_through``)."""
    global service_env_extra, service_env_pass
    service_env_extra = dict(extra or {})
    service_env_pass = tuple(pass_through)


def set_health_pair_wording(paired: bool) -> None:
    global health_pair_wording
    health_pair_wording = bool(paired)


def set_settings_table(source: Any) -> None:
    """The bot's page table for the shared settings page engine (``settings_ui``): a ``SettingsTable`` or a callable that returns one."""
    global settings_table_source
    settings_table_source = source


def set_expression_hooks(profile_id: str, hooks: Any) -> None:
    """The per-body rules of the shared expression engine, for the body profile named ``profile_id``: an
    ``expression.hooks.ExpressionHooks`` (its motion kit and its optional renderer factory, device, turn-state render and asleep rule).
    ``None`` removes the entry. The engine reads it when an ``ExpressionEngine`` is built."""
    if hooks is None:
        expression_hooks.pop(profile_id, None)
    else:
        expression_hooks[profile_id] = hooks


def set_dashboard_hooks(hooks: Any) -> None:
    """The bot's additions to the shared dashboard server: a ``dashboard.hooks.DashboardHooks`` (or ``None`` for none)."""
    global dashboard_hooks
    dashboard_hooks = hooks


def set_selftest_checks(source: Callable[[], Iterable[Any]] | None) -> None:
    """The bot's selftest check list: a function returning ``selftest.core.Check`` items, called each time the checks are read."""
    global selftest_checks_source
    selftest_checks_source = source
