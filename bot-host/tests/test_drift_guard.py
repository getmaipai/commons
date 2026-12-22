"""The drift guard and the cross-bot parity of the shared left column."""

from __future__ import annotations

import re

import pytest

from maipai_bot_host import dashboard_shell, drift_guard, identity, seams

PAGE = "<html><head><style>body{}</style></head><body><main><h1>Status</h1></main></body></html>"


def _pkg(tmp_path, *names):
    for n in names:
        f = tmp_path / n
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text("x = 1\n")
    return tmp_path


def test_a_bot_copy_of_a_shared_path_fails(tmp_path):
    pkg = _pkg(tmp_path, "shell_style.py", "dashboard/server.py", "face.py")
    out = drift_guard.check(pkg)
    assert any(p.startswith("shell_style.py") for p in out)
    assert any(p.startswith("dashboard/server.py") for p in out)
    assert not any(p.startswith("face.py") for p in out)


def test_a_bots_own_command_line_is_not_a_copy_of_the_shared_one(tmp_path):
    assert "cli.py" in drift_guard.shared_paths()  # the shared host modes live there
    pkg = _pkg(tmp_path, "cli.py", "tools/cli.py", "face.py")
    assert drift_guard.check(pkg) == []


def test_a_dashboard_role_name_fails_even_when_the_path_is_new(tmp_path):
    pkg = _pkg(tmp_path, "settings_ui_p_voice.py", "dashboard_extra.py", "motion.py")
    out = drift_guard.check(pkg)
    assert any(p.startswith("settings_ui_p_voice.py") and "role" in p for p in out)
    assert any(p.startswith("dashboard_extra.py") for p in out)
    assert not any(p.startswith("motion.py") for p in out)


def test_the_allow_file_needs_a_reason_and_may_not_name_a_gone_module(tmp_path):
    pkg = _pkg(tmp_path, "settings_ui_p_voice.py")
    allow = tmp_path / "allow.txt"
    allow.write_text("settings_ui_p_voice.py  # voice rows of this robot's own hardware\n")
    assert drift_guard.check(pkg, allow) == []
    allow.write_text("settings_ui_p_voice.py\n")
    assert any("no reason" in p for p in drift_guard.check(pkg, allow))
    allow.write_text("settings_ui_p_voice.py  # why\ngone.py  # why\n")
    assert any("no longer" in p for p in drift_guard.check(pkg, allow))


def test_the_shared_package_itself_is_listed():
    shared = drift_guard.shared_paths()
    assert "shell_style.py" in shared and "dashboard_shell.py" in shared and "__init__.py" not in shared


_STACK_NAV = (
    ("home", "Home", "/", "M3 11l9-8 9 8"),
    ("control", "Controls", "/settings/control", "M5 3l14 9"),
    ("system", "System", "/settings/system", "M12 8a4 4 0 100 8"),
)
_REACHY_NAV = (
    ("home", "Home", "/", "M3 11l9-8 9 8"),
    ("robot", "Robot", "/robot", "M12 3v3"),
    ("ai", "AI", "/settings/ai", "M9 4a3 3 0 00-3 3"),
    ("system", "System", "/settings/system", "M12 8a4 4 0 100 8"),
)


@pytest.fixture(autouse=True)
def _restore():
    old = identity._current, seams.footer_css, seams.footer_html_fn, seams.left_top_html
    yield
    identity._current, seams.footer_css, seams.footer_html_fn, seams.left_top_html = old


def _render(command: str, title: str, nav) -> str:
    identity.configure(
        identity.BotIdentity(command=command, api_prefix=f"/api/{command}", settings_port_env="BOT_PORT", brand_title=title, nav=nav)
    )
    return dashboard_shell.apply(PAGE, "health")


def _skeleton(out: str) -> str:
    """The page with every bot-specific word removed: tags, classes and attributes of the left column, search field and phone bar remain."""
    side = out[out.index('<nav class="side"') : out.index("</nav>")]
    bar = out[out.index('<nav class="bottom"') :]
    bar = bar[: bar.index("</nav>")]
    form = out[out.index('<form class="find"') :]
    form = form[: form.index("</form>")]
    text = side + bar + form
    text = re.sub(r'href="[^"]*"', 'href=""', text)
    text = re.sub(r'data-nav="[^"]*"', 'data-nav=""', text)
    text = re.sub(r'<path d="[^"]*"', '<path d=""', text)
    text = re.sub(r'src="[^"]*"', 'src=""', text)
    text = re.sub(r">[^<>]*<", "><", text)  # the labels
    text = re.sub(r'(<a href="" data-nav=""[^>]*>(<svg[^>]*><path d=""/></svg>)?</a>)+', "<ITEMS/>", text)
    return text


def test_two_bots_get_the_same_left_column_search_and_phone_bar():
    stack = _skeleton(_render("stackchan", "MaiPai for StackChan", _STACK_NAV))
    reachy = _skeleton(_render("reachy-mini", "MaiPai for Reachy Mini", _REACHY_NAV))
    assert stack == reachy
    assert 'class="find"' in stack and 'class="nv"' in stack and "<ITEMS/>" in stack, (
        "the skeleton must hold the real markup, not an empty string"
    )


def test_one_robot_bot_without_a_picker_draws_no_left_top_block():
    seams.left_top_html = lambda: ""
    assert "data-left-top" not in _render("reachy-mini", "MaiPai for Reachy Mini", _REACHY_NAV)
    seams.left_top_html = lambda: '<div class="picker">Robots</div>'
    assert "data-left-top" in _render("stackchan", "MaiPai for StackChan", _STACK_NAV)


def test_unit_picker_draws_only_for_two_or_more_robots_and_escapes_names():
    from maipai_bot_host import shell_style

    assert shell_style.unit_picker_html([]) == "" and shell_style.unit_picker_html([("a", "Alfred")]) == ""
    out = shell_style.unit_picker_html([("a", "Al<fred"), {"id": "b", "name": "Bo", "online": False}])
    assert "data-unit-picker" in out and "Al&lt;fred" in out and "Bo (offline)" in out and "unitchange" in out


def test_unit_picker_reaches_a_wrapped_page_and_the_settings_page_reads_the_unit():
    from maipai_bot_host import shell_style

    seams.left_top_html = lambda: shell_style.unit_picker_html([("a", "Alfred"), ("b", "Bo")])
    out = _render("stackchan", "MaiPai for StackChan", _STACK_NAV)
    side = out[out.index('<nav class="side"') : out.index("</nav>")]
    assert side.index("data-unit-picker") < side.index('<form class="find"')
