"""The shared dashboard shell: wraps a page, reads the brand from the identity, takes its footer from the seam."""

from __future__ import annotations

import pytest

from maipai_bot_host import dashboard_shell, identity, seams, shell_style

PAGE = "<html><head><style>body{}</style></head><body><main><h1>Status</h1></main></body></html>"


@pytest.fixture(autouse=True)
def _restore():
    old_identity, old_css, old_fn, old_lt = identity._current, seams.footer_css, seams.footer_html_fn, seams.left_top_html
    yield
    identity._current, seams.footer_css, seams.footer_html_fn, seams.left_top_html = old_identity, old_css, old_fn, old_lt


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


MIC = "M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3"


def _four_item_nav():
    by_id = {item[0]: item for item in shell_style.NAV}
    return (
        by_id["home"][:3] + (by_id["home"][3],),
        ("voice", "Voice", "/settings#voice", MIC),
        by_id["ai"],
        by_id["system"],
    )


def test_custom_nav_renders_four_sidebar_and_bottom_items():
    _configure(nav=_four_item_nav())
    side = shell_style.sidebar_html("voice")
    bottom = shell_style.bottom_html("voice")
    assert side.count("data-nav=") == 4 and bottom.count("data-nav=") == 4
    assert 'data-nav="voice" aria-current="page"' in side and "Personalize" not in side
    assert f'<path d="{MIC}"/>' in bottom
    assert [t[0] for t in dashboard_shell.TABS] == ["home", "voice", "ai", "system"]
    assert set(dashboard_shell.labels) == {"home", "voice", "ai", "system"}
    out = dashboard_shell.apply(PAGE, "health")
    assert out.count("data-nav=") == 8 and 'data-nav="system" aria-current="page"' in out
    assert '<form class="find"' in out and 'name="q"' in out  # search still works


def test_default_nav_still_six_and_empty_nav_means_default():
    identity._current = None
    assert shell_style.nav() is shell_style.NAV
    for empty in (None, ()):
        _configure(nav=empty)
        assert shell_style.nav() is shell_style.NAV
        assert shell_style.sidebar_html("home").count("data-nav=") == 6
        assert shell_style.bottom_html("home").count("data-nav=") == 6


def test_active_falls_back_when_item_missing_from_nav():
    _configure(nav=(("home", "Home", "/settings#home", "M0 0"), ("voice", "Voice", "/settings#voice", "M0 0")))
    assert dashboard_shell.resolve_active("health") == "home"  # "system" is not in this nav, and "health" is not an id
    assert dashboard_shell.resolve_active("brain") == "home"
    assert dashboard_shell.resolve_active("voice") == "voice"
    assert dashboard_shell.resolve_active("nonsense") == "home"
    out = dashboard_shell.apply(PAGE, "legal")
    assert 'data-nav="home" aria-current="page"' in out
    _configure(nav=(("voice", "Voice", "/settings#voice", "M0 0"),))
    assert dashboard_shell.resolve_active("health") == "home"  # no "home" in the nav: still no error
    dashboard_shell.apply(PAGE, "health")


def test_left_top_slot_sits_above_search_on_wrapped_pages():
    seams.left_top_html = lambda: '<div class="picker">Robots</div>'
    out = dashboard_shell.apply(PAGE, "health")
    side = out[out.index('<nav class="side"') : out.index("</nav>")]
    assert side.index("data-left-top") < side.index('<form class="find"')
    assert '<div class="picker">Robots</div>' in side


def test_left_top_slot_absent_without_seam_or_when_empty():
    assert "data-left-top" not in dashboard_shell.apply(PAGE, "health")
    seams.left_top_html = lambda: ""
    assert "data-left-top" not in dashboard_shell.apply(PAGE, "health")


def test_mind_nav_is_capability_gated_and_read_at_call_time(monkeypatch):
    from maipai_bot_host import capabilities

    monkeypatch.setattr(capabilities, "supports", lambda name: name == "mind_view")
    out = dashboard_shell.apply(PAGE, "mind")
    assert 'href="/mind" data-nav="mind" aria-current="page"' in out
    assert out.index('data-nav="system"') < out.index('data-nav="mind"')
    from maipai_bot_host import shell_style

    assert 'data-nav="mind"' not in shell_style.bottom_html("mind")  # the phone bar has no room for it
    monkeypatch.setattr(capabilities, "supports", lambda _name: False)
    assert all(item[0] != "mind" for item in dashboard_shell.tabs())


def test_settings_page_sidebar_gets_mind_from_the_same_list_as_wrapped_pages():
    from pathlib import Path

    source = (Path(__file__).parents[1] / "src/maipai_bot_host/settings_ui/shell.py").read_text()
    assert "SIDE2.map" in source and "shell_style.side_items()" in source
