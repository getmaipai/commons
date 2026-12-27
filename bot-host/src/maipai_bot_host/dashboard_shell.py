"""One layout for every host dashboard page, the same as the settings page (``shell_style``): a narrow sidebar (six items by default),
a wide search field on top, one column of content. A phone gets a bar at the foot. Each page keeps its own content; ``apply`` wraps it.

The bot's footer (its legal notice) comes from ``seams.set_footer``; the brand mark and title come from ``identity``. Both are read on every
call. This module never imports a bot package.
"""

from __future__ import annotations

import html

from maipai_bot_host import capabilities, seams, shell_style

# The tabs are the sidebar items of the settings page (``shell_style.nav()``: six by default, or the bot's own); a wrapped page names the
# item it belongs to (Brain sits in AI; Status, On my robot, About and the legal page sit in System).
ACTIVE = {"health": "system", "installed": "system", "brain": "ai", "settings": "home", "about": "system", "legal": "system"}
CSS = shell_style.CSS + shell_style.WRAPPED_CSS


def tabs() -> tuple[tuple[str, str, str], ...]:
    """(id, label, path) of each nav item, read now."""
    items = tuple((ident, label, path) for ident, label, path, _icon in shell_style.nav())
    if capabilities.supports("mind_view") and not any(ident == "mind" for ident, _, _ in items):
        items += (("mind", "Mind", "/mind"),)
    return items


def nav_labels() -> dict[str, str]:
    """nav id -> the words on the sidebar item, read now."""
    return {ident: label for ident, label, _path in tabs()}


def __getattr__(name: str):  # ``TABS`` and ``labels`` stay readable as attributes, but are computed from the current nav on each access
    if name == "TABS":
        return tabs()
    if name == "labels":
        return nav_labels()
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")


def wrapped_active() -> dict[str, str]:
    """page key -> nav id from the bot's settings table (its ``wrapped`` entry "/brain" -> "ai" gives "brain" -> "ai")."""
    source = seams.settings_table_source
    try:
        table = source() if callable(source) else source
    except Exception:  # a table that cannot be built yet must not break a wrapped page
        return {}
    wrapped = getattr(table, "wrapped", None) or {}
    return {str(url).lstrip("/"): ident for url, ident in wrapped.items()}


def resolve_active(key: str) -> str:
    """The nav id a page key lights up. The mapped id wins when this bot's nav has it (the bot's table first, then ``ACTIVE``); else the
    first item whose id equals the key; else "home". Never raises (a nav without "home" still returns "home", which then marks no item)."""
    ids = [item[0] for item in tabs()]
    if key in ids:  # a page that is a nav item lights itself, whatever the tables say
        return key
    mapped = wrapped_active().get(key) or ACTIVE.get(key, key)
    if mapped in ids:
        return mapped
    return key if key in ids else "home"


def parent_of(key: str) -> str | None:
    """The nav id a page with no item of its own sits under (the bot's table, then ``ACTIVE``), or None when the page is an item."""
    ids = [item[0] for item in tabs()]
    if key in ids:
        return None
    parent = wrapped_active().get(key) or ACTIVE.get(key)
    return parent if parent in ids and parent != key else None


def crumb_html(key: str) -> str:
    """The one way back from a page that has no sidebar item: a link to the item it sits under. Empty for a page that is an item."""
    parent = parent_of(key)
    if parent is None:
        return ""
    for ident, label, path in tabs():
        if ident == parent:
            return f'<a class="crumb" href="{path}">\u2039 {html.escape(label)}</a>'
    return ""


def apply(page: str, active: str) -> str:
    """Wrap a page shaped `<style>..</style></head><body><main>..</main>..` in the shared layout: sidebar, wide search field, nav items."""
    item = resolve_active(active)
    icon = shell_style.brand_icon().replace("{theme}", "light")
    page = page.replace("</style>", CSS + "</style>", 1)
    page = page.replace("<head>", f"<head><link rel='icon' href='{icon}'>", 1)
    head = (
        '<body class="a2"><div class="app">'
        + shell_style.sidebar_html(item)
        + '<div class="pane"><div class="col"><div class="bar">'
        + shell_style.search_html()
        + "</div>"
    )
    page = page.replace("<body><main>", head + "<main>" + crumb_html(active), 1)
    footer = seams.footer_html_fn() if seams.footer_html_fn else ""
    page = page.replace("</style>", seams.footer_css + "</style>", 1)
    page = page.replace(
        "</main>",
        footer
        + f'<p class="foot2">{shell_style.SPONSOR_LINE}</p></main></div></div></div>'
        + shell_style.bottom_html(item)
        + shell_style.CHROME_JS,
        1,
    )
    return page
