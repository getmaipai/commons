"""The page table: everything a bot tells the settings page engine, in one frozen value.

The engine (``kit``, ``wizard``, ``shell``) names no bot. A bot builds one ``SettingsTable`` and registers it with
``seams.set_settings_table(table)`` (or a callable that returns it, so the bot may import its own heavy modules late).
The left navigation (ids, labels, paths, icons), the brand mark, the brand title and the API prefix come from the
``identity``, never from the table.

``front`` maps a page id to its front page text. A page that is in the navigation but not in ``front`` is skipped; a page that
is in ``front`` but not in the navigation is hidden (reachable by its address, absent from the menu and the search).
"""

from __future__ import annotations

from collections.abc import Callable, Mapping
from dataclasses import dataclass, field
from typing import Any

from maipai_bot_host import seams


@dataclass(frozen=True)
class SettingsTable:
    # page id -> {"title": str, "help": str (at most one sentence), "rows": [SET ids in order], "controls": [one label per row],
    #             "groups": [[title, [SET ids]]] (optional), "grouped": bool (optional, a page made only of titled groups), "text": [more words]}
    front: Mapping[str, Mapping[str, Any]]
    # An old route ("page" or "page/detail") -> its new place ("page/detail", "page/detail:tab" or "/server-page").
    routes: Mapping[str, str] = field(default_factory=dict)
    # Pages that are reachable by address but are not in the menu or the search (the bot draws them with PAGE2[id] or DETAIL).
    hidden_pages: tuple[str, ...] = ()
    # A server page that keeps its own URL and shows the navigation with this item active: "/brain" -> "ai".
    wrapped: Mapping[str, str] = field(default_factory=dict)
    # Ordered page modules: each is an object with a ``CSS`` string and a ``JS`` string (or a ``js()`` function). The bot's own pages
    # first, then the shared ones it opts into (``settings_ui.shared(...)``). A module registers rows with ``SET.push(...)`` and
    # detail pages with ``DETAIL['page/name']=...``.
    page_modules: tuple[Any, ...] = ()
    extra_css: str = ""
    extra_js: str = ""
    # Where a setting lives, shown in gray under a search result: row or page id -> names joined with " > ".
    paths: Mapping[str, tuple[str, ...]] = field(default_factory=dict)
    # The Get started steps ({"id", "label", "to", "optional"}); the bot's Home page reads them as GSTART. Empty when it has none.
    get_started: tuple[Mapping[str, Any], ...] = ()


def set_table(source: SettingsTable | Callable[[], SettingsTable] | None) -> None:
    """Same as ``seams.set_settings_table``."""
    seams.set_settings_table(source)


def current() -> SettingsTable:
    """The registered table, read now (a callable is called each time, so a bot may build it late)."""
    source = seams.settings_table_source
    if source is None:
        raise RuntimeError(
            "No settings page table is set. The bot's package must call maipai_bot_host.seams.set_settings_table(SettingsTable(...)) when it is imported."
        )
    table = source() if callable(source) else source
    if not isinstance(table, SettingsTable):
        raise TypeError(
            "The settings table source must be a SettingsTable or a function that returns one. Fix the bot's set_settings_table call."
        )
    return table
