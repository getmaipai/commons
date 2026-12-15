"""The settings page engine (``maipai_bot_host.settings_ui``): a fake table renders a page, the navigation comes from the identity, the front pages come
from the table, old routes resolve, the shared page modules parse, and the API prefix comes from the identity. The engine names no bot."""

from __future__ import annotations

import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest

from maipai_bot_host import dashboard_shell, identity, seams, settings_ui
from maipai_bot_host.settings_ui import shell
from maipai_bot_host.settings_ui.table import SettingsTable

SRC = Path(settings_ui.__file__).parent
NODE = shutil.which("node")
CHROME = next(
    (
        p
        for p in (shutil.which("google-chrome"), shutil.which("chromium"), "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
        if p and Path(p).exists()
    ),
    None,
)

SIX = (
    ("home", "Home", "/settings#home", "M3 11l9-8 9 8"),
    ("personalize", "Personalize", "/settings#personalize", "M1 1h1"),
    ("ai", "AI", "/settings#ai", "M2 2h2"),
    ("network", "Network", "/settings#network", "M3 3h3"),
    ("control", "Control", "/settings#control", "M4 4h4"),
    ("system", "System", "/settings#system", "M5 5h5"),
)
FOUR = (
    ("home", "Home", "/settings#home", "M3 11l9-8 9 8"),
    ("tools", "Tools", "/settings#tools", "M1 1h1"),
    ("ai", "AI", "/settings#ai", "M2 2h2"),
    ("system", "System", "/settings#system", "M5 5h5"),
)
ROWS_JS = """
SET.push({id:'alpha',page:'home',label:'Alpha',words:'first letter',row:c=>vrow(T('Alpha'),'gear','one',()=>nav('home','more'),T('Off'))});
SET.push({id:'beta',page:'tools',label:'Beta',words:'second',row:c=>swRow(T('Beta'),true,async()=>true,{icon:'gear'})});
SET.push({id:'gamma',page:'tools',label:'Gamma',words:'third',row:c=>vrow(T('Gamma'),'info','three',()=>nav('tools','deep'),T('Off'))});
DETAIL['tools/deep']=async v=>{add(v,...detailHead(T('Deep'),'tools'),grp(null,rowEl({label:'deep row',value:'v'})))};
PAGE2.recovery=async v=>{add(v,...lt('Recovery page'))};
"""


def _configure(nav=None, api="/api/demo", **kw) -> None:
    identity.configure(identity.BotIdentity(command="demo", api_prefix=api, settings_port_env="DEMO_PORT", nav=nav, **kw))


def _table(**kw) -> SettingsTable:
    base = dict(
        front={
            "home": {"title": "Home", "rows": ["alpha"], "controls": ["Alpha"]},
            "tools": {"title": "Tools", "help": "Small tools.", "rows": ["beta", "gamma"], "controls": ["Beta", "Gamma"]},
            "ai": {"title": "AI", "rows": [], "controls": []},
            "system": {"title": "System", "rows": [], "controls": []},
        },
        routes={"old": "tools/deep", "old/page": "tools", "gone": "/legacy-page"},
        hidden_pages=("recovery",),
        extra_js=ROWS_JS,
    )
    base.update(kw)
    return SettingsTable(**base)


@pytest.fixture(autouse=True)
def _restore():
    old = (identity._current, seams.settings_table_source, seams.footer_css, seams.footer_html_fn)
    _configure(FOUR)
    seams.set_settings_table(_table())
    yield
    identity._current, seams.settings_table_source, seams.footer_css, seams.footer_html_fn = old


def _page(lang="en") -> str:
    return settings_ui.render_page(lang).decode()


def _const(page: str, name: str):
    """The JSON value of ``NAME=...`` in the page script."""
    m = re.search(r"\b" + name + r"=", page)
    assert m, name
    value, _end = json.JSONDecoder().raw_decode(page, m.end())
    return value


def test_a_fake_table_renders_a_whole_page():
    page = _page()
    assert page.startswith("<!doctype html><html lang='en'>")
    assert "<title>demo settings</title>" in page
    assert re.search(r"\n(?:const|let) S=\{.*\};\n", page), "the string table keeps the shape the dashboard language switcher reads"
    assert "main();" in page and "SET.push({id:'alpha'" in page
    assert not re.findall(r"__[A-Z][A-Z0-9]*__", page), "an unfilled token is left in the page"
    css, js = settings_ui.assemble(_table())
    for marker in ("const BASE=", "const NAV2=", "function wizard(", "function sheet(", "function resolveRoute(", "async function main()"):
        assert marker in js, marker  # the kit, the shell and the dialogs all land in the script
    assert ".wzd{" in css and ".side{" in css and ".btn{" in css
    assert "</script" not in js.replace("<\\/script", "")


def test_the_language_reaches_the_page_and_its_strings():
    page = _page("es")
    assert "<html lang='es'>" in page and "const BASE={lang:'es'}" in page
    assert '"settings.saved"' in page


def test_no_engine_file_names_a_bot():
    banned = re.compile(r"stackchan|stack-chan|reachy|maipai_body", re.I)
    files = sorted(SRC.glob("*.py"))
    assert len(files) >= 12, files
    for path in files:
        hit = banned.search(path.read_text())
        assert not hit, f"{path.name} names a bot: {hit.group(0)!r}"
    assert not banned.search(settings_ui.render_page("en").decode().split("let S=")[0])  # nor does the page frame


@pytest.mark.parametrize("nav", [FOUR, SIX, None])
def test_the_navigation_comes_from_the_identity(nav):
    _configure(nav)
    ids = list(SIX if nav is None else nav)
    front = {item[0]: {"title": item[1], "rows": [], "controls": []} for item in (SIX if nav is None else nav)}
    seams.set_settings_table(_table(front=front, routes={}, hidden_pages=()))
    items = _const(_page(), "NAV2")
    assert [i[0] for i in items] == [i[0] for i in ids if i[0] in front]
    assert [i[1] for i in items] == [i[1] for i in ids]
    assert len(items) == (6 if nav is None or nav is SIX else 4)
    assert all(i[2] == ("/" if i[0] == "home" else f"/settings/{i[0]}") for i in items)
    assert shell.nav_ids() == [i[0] for i in ids]


def test_a_nav_item_the_table_lacks_is_skipped_and_a_table_page_the_nav_lacks_is_hidden():
    _configure(SIX)
    front = {
        "home": {"title": "Home", "rows": ["alpha"], "controls": ["Alpha"]},
        "ai": {"title": "AI", "rows": [], "controls": []},
        "extra": {"title": "Extra", "rows": [], "controls": []},
    }
    table = _table(front=front, hidden_pages=("recovery",))
    seams.set_settings_table(table)
    page = _page()
    assert [i[0] for i in _const(page, "NAV2")] == ["home", "ai"]  # personalize, network, control, system have no table page
    hidden = _const(page, "HIDDEN")
    assert hidden == ["recovery", "extra"]
    assert "extra" in _const(page, "FRONT"), "a hidden table page keeps its front page"
    assert shell.resolve_route(table, "extra") == {"page": "extra", "detail": "", "tab": "", "url": ""}
    assert shell.resolve_route(table, "network")["page"] == "home"  # a skipped item falls back


def test_front_pages_come_from_the_table():
    table = _table()
    front = _const(_page(), "FRONT")
    assert front["tools"]["rows"] == ["beta", "gamma"] and front["tools"]["controls"] == ["Beta", "Gamma"]
    assert front["tools"]["help"] == "Small tools." and front["home"]["help"] == ""
    assert set(front) == set(table.front)


def test_a_title_defaults_to_the_navigation_label():
    seams.set_settings_table(_table(front={"tools": {"rows": [], "controls": []}, "home": {"title": "Home"}}))
    assert _const(_page(), "FRONT")["tools"]["title"] == "Tools"


def test_routes_resolve_and_an_unknown_route_falls_back():
    table = _table()
    assert shell.resolve_route(table, "old") == {"page": "tools", "detail": "deep", "tab": "", "url": ""}
    assert shell.resolve_route(table, "old", "page")["page"] == "tools"
    assert shell.resolve_route(table, "gone") == {"page": "", "detail": "", "tab": "", "url": "/legacy-page"}
    assert shell.resolve_route(table, "tools", "deep") == {"page": "tools", "detail": "deep", "tab": "", "url": ""}
    assert shell.resolve_route(table, "nothing") == {"page": "home", "detail": "", "tab": "", "url": ""}
    assert shell.resolve_route(table, "nothing", "at-all")["page"] == "home"
    assert shell.resolve_route(_table(routes={"x": "tools/deep:wifi"}), "x")["tab"] == "wifi"


def test_a_hidden_page_is_reachable_by_address_but_not_in_the_menu():
    table = _table()
    assert shell.resolve_route(table, "recovery") == {"page": "recovery", "detail": "", "tab": "", "url": ""}
    assert "recovery" not in [i[0] for i in _const(_page(), "NAV2")]
    assert "recovery" in _const(_page(), "HIDDEN")


def test_the_fallback_is_the_first_page_when_the_nav_has_no_home():
    _configure((("tools", "Tools", "/settings#tools", "M1 1h1"), ("ai", "AI", "/settings#ai", "M2 2h2")))
    table = _table()
    assert shell.home_id(table) == "tools"
    assert shell.resolve_route(table, "zzz")["page"] == "tools"


@pytest.mark.skipif(NODE is None, reason="node is not installed")
def test_the_page_script_resolves_routes_the_same_way_python_does():
    table = _table()
    cases = ["old", "old/page", "gone", "tools", "tools/deep", "recovery", "nothing", "nothing/at", "home", "ai/x"]
    code = (
        f"const NAV2={json.dumps(shell.nav_items(table))};const HIDDEN={json.dumps(shell.hidden_pages(table))};const ROUTES={json.dumps(dict(table.routes))};"
        f"const HOME={json.dumps(shell.home_id(table))};{shell.RESOLVE_JS}"
        f"const out={{}};for(const c of {json.dumps(cases)}){{const[a,b]=c.split('/');out[c]=resolveRoute(a,b||'')}}console.log(JSON.stringify(out))"
    )
    got = json.loads(subprocess.run([NODE, "-e", code], capture_output=True, text=True, check=True).stdout)
    for case in cases:
        page, _, detail = case.partition("/")
        assert got[case] == shell.resolve_route(table, page, detail), case


def _all_modules():
    return settings_ui.shared(*settings_ui.SHARED)


@pytest.mark.skipif(NODE is None, reason="node is not installed")
def test_the_assembled_script_and_each_shared_module_parse(tmp_path):
    seams.set_settings_table(_table(page_modules=_all_modules()))
    _css, js = settings_ui.assemble(_table(page_modules=_all_modules()))
    whole = tmp_path / "page.js"
    whole.write_text("let S={};\n" + js + "\nmain();")
    done = subprocess.run([NODE, "--check", str(whole)], capture_output=True, text=True)
    assert done.returncode == 0, done.stderr
    for name, module in zip(settings_ui.SHARED, _all_modules(), strict=True):
        _css, one = settings_ui.assemble(_table(page_modules=(module,)))
        path = tmp_path / f"{name}.js"
        path.write_text("let S={};\n" + one)
        done = subprocess.run([NODE, "--check", str(path)], capture_output=True, text=True)
        assert done.returncode == 0, f"{name}: {done.stderr}"


def test_shared_modules_name_no_bot_and_write_the_api_as_a_token():
    for name in settings_ui.SHARED:
        module = settings_ui.shared(name)[0]
        text = module.js() if callable(getattr(module, "js", None)) else module.JS
        assert not re.search(r"stackchan|reachy", text, re.I), name
        if not callable(getattr(module, "js", None)):
            assert "/api/" not in text, f"{name} writes an API path; use __API__"


def test_the_api_prefix_comes_from_the_identity():
    seams.set_settings_table(_table(page_modules=settings_ui.shared("web_search", "interpreter", "qr")))
    page = _page()
    assert "const API='/api/demo'" in page and "api('/api/demo/web-search')" in page and "'/api/demo/qr?text='" in page
    assert "/api/other" not in page
    _configure(FOUR, api="/api/other")
    page = _page()
    assert "const API='/api/other'" in page and "api('/api/other/web-search')" in page and "'/api/other/qr?text='" in page
    assert "/api/demo" not in page


def test_the_brand_and_the_icon_come_from_the_identity():
    _configure(FOUR, brand_icon="/assets/mark-{theme}.png", brand_title="Demo Bot")
    page = _page()
    assert "<link rel='icon' href='/assets/mark-light.png'>" in page
    assert '"icon": "/assets/mark-{theme}.png"' in page and '"title": "Demo Bot"' in page


def test_the_stock_brain_comes_from_the_identity_and_is_absent_without_one():
    assert "const STOCK=null;" in _page()
    _configure(FOUR, stock_brain=identity.StockBrain("Shipped", "As the maker ships it.", False))
    page = _page()
    assert '"label": "Shipped"' in page and '"description": "As the maker ships it."' in page


def test_a_footer_from_the_seam_is_added_and_no_table_is_one_plain_error():
    seams.set_footer(".ft{color:red}", lambda: "<p class='ft'>legal</p>")
    page = _page()
    assert "<style>.ft{color:red}</style><p class='ft'>legal</p></body>" in page
    seams.set_settings_table(None)
    with pytest.raises(RuntimeError, match="set_settings_table"):
        settings_ui.render_page("en")


def test_the_table_may_be_a_callable_read_on_each_call():
    calls = []

    def build():
        calls.append(1)
        return _table()

    seams.set_settings_table(build)
    _page()
    _page()
    assert len(calls) >= 2
    seams.set_settings_table(lambda: "not a table")
    with pytest.raises(TypeError, match="SettingsTable"):
        _page()


def test_shared_names_are_checked_and_ordered():
    assert [m.__name__.rsplit(".", 1)[-1] for m in settings_ui.shared("system", "dashlang")] == ["p_system", "p_dashlang"]
    with pytest.raises(ValueError, match="Unknown shared settings page module: nope"):
        settings_ui.shared("nope")


def test_wrapped_pages_of_the_table_light_the_right_nav_item():
    seams.set_settings_table(_table(wrapped={"/brain": "ai", "/about": "system"}))
    assert dashboard_shell.resolve_active("brain") == "ai"
    assert dashboard_shell.resolve_active("about") == "system"
    out = dashboard_shell.apply("<html><head><style></style></head><body><main><h1>x</h1></main></body></html>", "brain")
    assert 'data-nav="ai" aria-current="page"' in out
    seams.set_settings_table(None)
    assert dashboard_shell.resolve_active("brain") == "ai"  # the shared map still answers


def test_the_default_table_values_are_empty_and_frozen():
    table = SettingsTable(front={})
    assert table.routes == {} and table.hidden_pages == () and table.wrapped == {} and table.page_modules == ()
    assert table.extra_css == "" and table.extra_js == "" and table.paths == {} and table.get_started == ()
    with pytest.raises(AttributeError):
        table.extra_css = "x"  # type: ignore[misc]


# ---- drawn by a real browser (skipped when none is installed) ----


def _draw(tmp_path: Path, fragment: str, width: int = 1200) -> str:
    html_file = tmp_path / "page.html"
    html_file.write_text(_page())
    done = subprocess.run(
        [
            CHROME,
            "--headless=new",
            "--disable-gpu",
            f"--window-size={width},800",
            "--virtual-time-budget=4000",
            "--dump-dom",
            f"file://{html_file}{fragment}",
        ],
        capture_output=True,
        text=True,
        timeout=60,
    )
    m = re.search(r'<div id="view">(.*?)<div class="foot2"', done.stdout, re.S)
    assert m, done.stdout[-800:]
    return re.sub(r"<svg.*?</svg>", "", m.group(1), flags=re.S)


@pytest.mark.skipif(CHROME is None, reason="no Chrome is installed")
def test_a_browser_draws_the_front_pages_rows_details_and_fallbacks(tmp_path):
    tools = _draw(tmp_path, "#tools")
    assert '<h1 class="lt">Tools</h1>' in tools and "Small tools." in tools
    assert tools.index('aria-label="Beta"') < tools.index("Gamma") and 'class="sw2"' in tools
    assert "Alpha" not in tools
    assert '<h1 class="lt">Deep</h1>' in _draw(tmp_path, "#tools/deep")
    assert '<h1 class="lt">Deep</h1>' in _draw(tmp_path, "#old"), "an old route lands on its new place"
    assert "Recovery page" in _draw(tmp_path, "#recovery"), "a hidden page is drawn when its address is typed"
    for lost in ("#nothing/at/all", "#tools/missing"):
        assert ('<h1 class="lt">Home</h1>' in _draw(tmp_path, lost)) or ('<h1 class="lt">Tools</h1>' in _draw(tmp_path, lost))
    assert '<h1 class="lt">Home</h1>' in _draw(tmp_path, "#nothing/at/all")


def test_left_top_slot_reaches_the_settings_boot_and_hook():
    old = seams.left_top_html
    seams.left_top_html = lambda: '<div class="picker">Robots</div>'
    try:
        page = _page()
    finally:
        seams.left_top_html = old
    boot = page[page.index('<div id="boot">') :]
    assert boot.index("data-left-top") < boot.index('<form class="find"')
    assert "leftTop:()=>LT0?LT0.cloneNode(true):null" in page


def test_the_engine_script_leaves_the_bot_names_UNIT_and_UNITS_alone():
    """A bot page with its own per-robot variables (StackChan declares UNIT and UNITS) must still load."""
    page = _page()
    assert not re.search(r"\b(?:const|let|var|function)\s+(?:UNIT|UNITS)\b", page), "a top-level UNIT or UNITS clashes with a bot page"
    assert "const pickedUnit=" in page


def test_shell_clears_an_earlier_chrome_so_a_second_draw_never_leaves_two_left_columns():
    """In a dashboard language other than English the first draw comes from relang(); main() then calls shell() again."""
    page = _page()
    body = page[page.index("function shell(){") :]
    body = body[: body.index("const side=")]
    assert "querySelectorAll('body>.app,body>.bottom,body>.skip').forEach(n=>n.remove())" in body
