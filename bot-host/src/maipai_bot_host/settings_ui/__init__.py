"""The settings page engine every bot shares: ``render_page`` builds the whole page from the kit, the dialogs, the shell and the bot's page table.

A bot registers a ``table.SettingsTable`` with ``seams.set_settings_table`` and serves ``render_page(lang)`` for ``/settings``. Shared page modules a bot
may opt into are listed in ``SHARED``; ``shared("dashlang", "web_search")`` returns them in order, ready for ``SettingsTable.page_modules``.
This package imports no heavy module and names no bot.
"""

from __future__ import annotations

import html
import importlib
import json
from typing import Any

from maipai_bot_host import identity, seams, shell_style
from maipai_bot_host.i18n import catalog, normalize
from maipai_bot_host.settings_ui import kit, shell, wizard
from maipai_bot_host.settings_ui.table import SettingsTable, current

__all__ = ["SHARED", "SettingsTable", "assemble", "render_page", "shared"]

# name -> importable module with a CSS and a JS string (or a js() function). Opt in by listing the name in SettingsTable.page_modules through shared().
# Order matters where one page calls another: "system" (the shared locks) before the pages that use pkgLock, "brainwiz" before "aipaths".
SHARED = {
    "qr": "maipai_bot_host.settings_ui_p_qr",
    "system": "maipai_bot_host.settings_ui.p_system",
    "dashlang": "maipai_bot_host.settings_ui.p_dashlang",
    "web_search": "maipai_bot_host.settings_ui.p_web_search",
    "interpreter": "maipai_bot_host.settings_ui.p_interpreter",
    "language_coach": "maipai_bot_host.settings_ui.p_language_coach",
    "brainwiz": "maipai_bot_host.settings_ui.p_brainwiz",
    "aipaths": "maipai_bot_host.settings_ui.p_aipaths",
    "wake": "maipai_bot_host.settings_ui.p_wake",
    "network": "maipai_bot_host.settings_ui.p_network",
    "time": "maipai_bot_host.settings_ui.p_time",
    "voice": "maipai_bot_host.settings_ui.p_voice",
    "minichip": "maipai_bot_host.settings_ui.p_minichip",
}


def shared(*names: str) -> tuple[Any, ...]:
    """The shared page modules named, in the order given. An unknown name raises one plain error naming the known ones."""
    unknown = [name for name in names if name not in SHARED]
    if unknown:
        raise ValueError(f"Unknown shared settings page module: {', '.join(unknown)}. Known: {', '.join(SHARED)}.")
    return tuple(importlib.import_module(SHARED[name]) for name in names)


def _module_js(module: Any) -> str:
    js = getattr(module, "js", None)
    return js() if callable(js) else str(module.JS)


def assemble(table: SettingsTable, lang: str | None = None) -> tuple[str, str]:
    """(CSS, JS) of the page for one language: the kit, the shell, the dialogs, the table's modules, then its own extras. Tokens are filled."""
    code = normalize(lang)
    values = shell.tokens(table, code)
    css = kit.CSS + shell.CSS + wizard.CSS + "".join(str(getattr(m, "CSS", "")) for m in table.page_modules) + table.extra_css
    js = kit.JS + shell.JS + wizard.JS + "\n".join(_module_js(m) for m in table.page_modules) + table.extra_js
    return shell.fill(css, values), shell.fill(js, values).replace("</script", "<\\/script")


def _boot() -> str:
    """The chrome as plain markup, so the sidebar and the search box are in the first HTML; the script replaces it with the live one."""
    return (
        '<div id="boot"><div class="app">'
        + shell_style.sidebar_html("")
        + '<div class="pane"><div class="col"><div class="bar">'
        + shell_style.search_html()
        + "</div></div></div></div>"
        + shell_style.bottom_html("")
        + "</div>"
    )


def render_page(lang: str | None = None) -> bytes:
    """The whole page for one language: one HTML document with its own style and script, no outside file."""
    table = current()
    code = normalize(lang)
    strings = catalog(code)
    css, js = assemble(table, code)
    page = shell.fill(
        kit.PAGE,
        {
            "CODE": code,
            "ICON": html.escape(shell_style.brand_icon().replace("{theme}", "light"), quote=True),
            "TITLE": html.escape(strings.get("settings.title") or identity.current().display_name),
            "BOOT": _boot(),
            "CSS": css,
            "JS": js,
            "STRINGS": json.dumps(strings).replace("</", "<\\/"),
        },
    )
    footer = seams.footer_html_fn() if seams.footer_html_fn else ""
    if footer or seams.footer_css:
        page = page.replace("</body>", f"<style>{seams.footer_css}</style>{footer}</body>", 1)
    return page.encode("utf-8")
