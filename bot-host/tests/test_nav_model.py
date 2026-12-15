"""The dashboard navigation model (docs/design/dashboard-navigation.md): every sidebar item is its own address and lights itself, Home is
``/``, the search box is in the first HTML, and a page reaches another page only through the sidebar."""

from __future__ import annotations

import re

import pytest

from maipai_bot_host import brain_page, dashboard_shell, identity, seams, settings_ui, shell_style
from maipai_bot_host.settings_ui.table import SettingsTable

PAGE = "<html><head><style>body{}</style></head><body><main><h1>Status</h1></main></body></html>"
HREF = re.compile(r'<a\b[^>]*?href="([^"]+)"')


@pytest.fixture(autouse=True)
def _restore():
    old = (identity._current, seams.settings_table_source, seams.footer_css, seams.footer_html_fn)
    identity._current = None
    yield
    identity._current, seams.settings_table_source, seams.footer_css, seams.footer_html_fn = old


def _configure(nav=None) -> None:
    identity.configure(identity.BotIdentity(command="bot", api_prefix="/api/bot", settings_port_env="BOT_PORT", nav=nav))


def _sidebar_hrefs(out: str) -> list[str]:
    side = out[out.index('<nav class="side"') : out.index("</nav>", out.index('<nav class="side"'))]
    return HREF.findall(side)


def test_every_item_has_its_own_address_and_home_is_the_root():
    paths = {ident: path for ident, _label, path, _icon in shell_style.nav()}
    assert paths["home"] == "/"
    assert all(path == f"/settings/{ident}" for ident, path in paths.items() if ident != "home")
    assert len(set(paths.values())) == len(paths)
    assert not any("#" in path for path in paths.values())


def test_an_older_bot_nav_with_hash_paths_is_read_as_real_addresses():
    _configure(
        (("home", "Home", "/settings#home", "M0 0"), ("voice", "Voice", "/settings#voice", "M0 0"), ("other", "Other", "/other", "M0 0"))
    )
    assert [item[2] for item in shell_style.nav()] == ["/", "/settings/voice", "/other"]


def test_the_brand_logo_goes_home_and_no_link_uses_a_hash():
    out = dashboard_shell.apply(PAGE, "health")
    assert 'class="brand" href="/"' in out
    assert not [h for h in HREF.findall(out) if h.startswith("/settings#")]


@pytest.mark.parametrize("ident", ["home", "personalize", "ai", "network", "control", "system"])
def test_a_page_in_the_nav_lights_its_own_item_only(ident):
    out = dashboard_shell.apply(PAGE, ident)
    assert out.count('aria-current="page"') == 1  # the sidebar (the phone bar writes it without quotes)
    assert f'data-nav="{ident}" aria-current="page"' in out
    assert f'data-nav="{ident}" aria-current=page' in out


def test_health_lights_its_own_item_when_the_bot_has_one():
    _configure((("home", "Home", "/", "M0 0"), ("health", "Health", "/health", "M0 0"), ("system", "System", "/settings/system", "M0 0")))
    out = dashboard_shell.apply(PAGE, "health")
    assert 'data-nav="health" aria-current="page"' in out
    assert 'data-nav="system" aria-current' not in out


def test_a_page_with_no_item_names_its_parent_with_one_back_link():
    out = dashboard_shell.apply(PAGE, "health")  # the default nav has no Health item
    assert 'data-nav="system" aria-current="page"' in out
    assert out.count('class="crumb"') == 1
    assert '<a class="crumb" href="/settings/system">' in out


def test_the_settings_page_has_the_search_box_in_its_first_html():
    seams.set_settings_table(
        SettingsTable(front={"home": {"title": "Home", "rows": [], "controls": []}, "ai": {"title": "AI", "rows": [], "controls": []}})
    )
    _configure()
    page = settings_ui.render_page("en").decode()
    markup = page.split("<script", 1)[0]
    assert 'role="search"' in markup and 'name="q"' in markup


def test_the_settings_page_routes_by_path_not_by_hash():
    seams.set_settings_table(SettingsTable(front={"home": {"title": "Home", "rows": [], "controls": []}}))
    _configure()
    js = settings_ui.render_page("en").decode()
    assert "location.pathname" in js and "history.pushState" in js and "popstate" in js
    assert "hashchange" not in js  # an old #address is read once and rewritten to the path


def test_the_old_brain_address_lands_on_the_ai_page_address():
    assert "/settings/ai" in brain_page.PAGE and "/settings#" not in brain_page.PAGE


def test_the_shared_pages_link_only_through_the_sidebar():
    out = dashboard_shell.apply(PAGE, "system")
    sidebar = set(_sidebar_hrefs(out)) | {"/"}
    in_main = out[out.index("<main>") : out.index("</main>")]
    assert not HREF.findall(in_main.replace(shell_style.SPONSOR_LINE, ""))  # a bare page body links nowhere
    assert {h for h in HREF.findall(out) if h.startswith("/")} <= sidebar


def test_the_settings_sidebar_keeps_the_bot_pages_that_are_not_settings_sections():
    nav = (
        ("home", "Home", "/", "M0 0"),
        ("health", "Health", "/health", "M0 0"),
        ("ai", "AI", "/settings/ai", "M0 0"),
        ("gone", "Gone", "/settings/gone", "M0 0"),
    )
    _configure(nav)
    table = SettingsTable(front={"home": {"title": "Home"}, "ai": {"title": "AI"}})
    from maipai_bot_host.settings_ui import shell

    assert [item[0] for item in shell.nav_items(table)] == [
        "home",
        "health",
        "ai",
    ]  # a section with no front page is skipped, a bot page is not


def test_seven_items_fit_the_phone_bar():
    assert "min-width:46px" in shell_style.CSS and 7 * 46 + 8 <= 375


def _left_column(out: str) -> str:
    start = out.index('<nav class="side"')
    return out[start : out.index("</nav>", out.index('class="foot"', start))]


def _plain(column: str) -> str:
    return column.replace(' aria-current="page"', "")


def _with_language_picker() -> None:
    seams.set_settings_table(
        SettingsTable(front={"home": {"title": "Home", "rows": [], "controls": []}}, page_modules=settings_ui.shared("dashlang"))
    )
    _configure()


@pytest.mark.parametrize("ident", ["home", "health", "ai"])
def test_a_wrapped_page_and_the_settings_page_have_the_same_left_column(ident):
    _with_language_picker()
    wrapped = _left_column(dashboard_shell.apply(PAGE, ident))
    settings = _left_column(settings_ui.render_page("en").decode())
    assert _plain(wrapped) == _plain(settings)
    for part in ('class="brand"', 'class="lc"', 'type="search"', 'class="kbd"', 'class="nv"', 'class="dlw"', 'class="foot"'):
        assert part in wrapped, part


def test_the_search_sits_in_the_left_column_on_a_wrapped_page_and_above_the_content_only_on_a_phone():
    _with_language_picker()
    out = dashboard_shell.apply(PAGE, "health")
    assert 'type="search"' in _left_column(out)
    assert ".bar{display:none}" in out.replace(" ", "")  # the copy above the content is for the phone bar only
    assert ".side.lc{display:none}" in out.replace(" ", "")


def test_a_bot_without_the_language_module_shows_no_picker_on_any_page():
    seams.set_settings_table(SettingsTable(front={"home": {"title": "Home", "rows": [], "controls": []}}))
    _configure()
    assert 'class="dlw"' not in dashboard_shell.apply(PAGE, "health")
    assert 'class="dlw"' not in _left_column(settings_ui.render_page("en").decode())


def test_the_language_button_is_not_restyled_as_a_page_button():
    out = dashboard_shell.apply(PAGE, "health")
    assert ".a2 button:not(.dl):not([role=option])" in out  # the page-button rule must not turn the picker into an accent button
    assert 'placeholder="Search"' in _left_column(out)  # the same word as the settings page's left column
