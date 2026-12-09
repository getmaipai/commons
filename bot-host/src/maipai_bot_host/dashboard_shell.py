"""One layout for every host dashboard page, the same as the settings page (``shell_style``): a narrow sidebar of six items, a wide search
field on top, one column of content. A phone gets the six items as a bar at the foot. Each page keeps its own content; ``apply`` wraps it.

The bot's footer (its legal notice) comes from ``seams.set_footer``; the brand mark and title come from ``identity``. Both are read on every
call. This module never imports a bot package.
"""

from __future__ import annotations

from maipai_bot_host import seams, shell_style

# The tabs are the six sidebar items of the settings page (shell_style.NAV); a wrapped page names the item it belongs to
# (Brain sits in AI; Status, On my robot, About and the legal page sit in System).
TABS = tuple((ident, label, path) for ident, label, path, _icon in shell_style.NAV)
ACTIVE = {"health": "system", "installed": "system", "brain": "ai", "settings": "home", "about": "system", "legal": "system"}
CSS = shell_style.CSS + shell_style.WRAPPED_CSS
labels = {ident: label for ident, label, _path in TABS}  # nav id -> the words on the sidebar item


def apply(page: str, active: str) -> str:
    """Wrap a page shaped `<style>..</style></head><body><main>..</main>..` in the shared layout: sidebar, wide search field, six items."""
    item = ACTIVE.get(active, active)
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
    page = page.replace("<body><main>", head + "<main>", 1)
    footer = seams.footer_html_fn() if seams.footer_html_fn else ""
    page = page.replace("</style>", seams.footer_css + "</style>", 1)
    page = page.replace(
        "</main>",
        footer + f'<p class="foot2">{shell_style.SPONSOR_LINE}</p></main></div></div></div>' + shell_style.bottom_html(item),
        1,
    )
    return page
