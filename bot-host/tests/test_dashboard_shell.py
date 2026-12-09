"""The shared dashboard shell: wraps a page, reads the brand from the identity, takes its footer from the seam."""

from __future__ import annotations

import pytest

from maipai_bot_host import dashboard_shell, identity, seams, shell_style

PAGE = "<html><head><style>body{}</style></head><body><main><h1>Status</h1></main></body></html>"


@pytest.fixture(autouse=True)
def _restore():
    old_identity, old_css, old_fn = identity._current, seams.footer_css, seams.footer_html_fn
    yield
    identity._current, seams.footer_css, seams.footer_html_fn = old_identity, old_css, old_fn


def _configure(**kw) -> None:
    identity.configure(identity.BotIdentity(command="bot", api_prefix="/api/bot", settings_port_env="BOT_PORT", **kw))


def test_apply_wraps_page_in_shell():
    out = dashboard_shell.apply(PAGE, "health")
    assert '<body class="a2"><div class="app">' in out
    assert '<nav class="side"' in out and '<div class="pane"><div class="col"><div class="bar">' in out
    assert '<form class="find"' in out
    assert '<nav class="bottom"' in out
    assert out.index("<h1>Status</h1>") < out.index('<nav class="bottom"')
    assert ".side{" in out and ".a2 main{" in out  # shell CSS and wrapped-page CSS landed in the page's style block
    assert shell_style.SPONSOR_LINE in out
    assert 'data-nav="system" aria-current="page"' in out  # "health" maps to the System item


def test_apply_uses_identity_brand_icon_and_title():
    _configure(brand_icon="/assets/brand/custom-mark.png", brand_title="MaiPai for Bot")
    out = dashboard_shell.apply(PAGE, "brain")
    assert "<link rel='icon' href='/assets/brand/custom-mark.png'>" in out
    assert out.count('src="/assets/brand/custom-mark.png"') == 2
    assert "MaiPai for Bot</a>" in out
    assert "maipai-icon-light.png" not in out


def test_brand_icon_theme_placeholder():
    _configure(brand_icon="/assets/brand/mark-{theme}.png")
    out = shell_style.sidebar_html("home")
    assert 'class="lt" src="/assets/brand/mark-light.png"' in out
    assert 'class="dk" src="/assets/brand/mark-dark.png"' in out


def test_brand_defaults_with_and_without_identity():
    identity._current = None
    assert shell_style.brand_icon() == "/assets/brand/maipai-icon-light.png"
    assert shell_style.brand_title() == "MaiPai"
    _configure()
    assert shell_style.brand_icon() == "/assets/brand/maipai-icon-light.png"


def test_brand_read_at_call_time():
    _configure(brand_icon="/a.png")
    assert "/a.png" in shell_style.sidebar_html("home")
    _configure(brand_icon="/b.png")
    assert "/b.png" in shell_style.sidebar_html("home")


def test_apply_includes_footer_from_seam():
    seams.set_footer(".legal{x:1}", lambda: '<p class="legal">Independent project.</p>')
    out = dashboard_shell.apply(PAGE, "about")
    assert '<p class="legal">Independent project.</p>' in out
    assert ".legal{x:1}" in out
    assert out.index('class="legal"') < out.index('class="foot2"')


def test_apply_without_footer_seam_adds_none():
    seams.footer_css, seams.footer_html_fn = "", None
    out = dashboard_shell.apply(PAGE, "settings")
    assert 'class="legal"' not in out
    assert 'class="foot2"' in out


def test_nav_has_six_unique_items():
    assert len(shell_style.NAV) == 6
    ids = [item[0] for item in shell_style.NAV]
    assert len(set(ids)) == 6
    assert ids == ["home", "personalize", "ai", "network", "control", "system"]
    assert len(dashboard_shell.TABS) == 6
    assert set(dashboard_shell.labels) == set(ids)


def test_active_keys_map_to_nav_ids():
    ids = {item[0] for item in shell_style.NAV}
    assert dashboard_shell.ACTIVE
    assert set(dashboard_shell.ACTIVE.values()) <= ids


def test_sidebar_marks_only_active_item():
    out = shell_style.sidebar_html("ai")
    assert out.count('aria-current="page"') == 1
    assert shell_style.bottom_html("ai").count("aria-current=page") == 1


def test_shell_modules_do_not_import_a_bot():
    import inspect

    for mod in (dashboard_shell, shell_style):
        assert "maipai_body" not in inspect.getsource(mod).replace("never imports", "")
