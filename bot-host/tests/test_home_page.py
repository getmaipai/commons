"""The shared Home page: a robot card with shortcuts over a "Get started" list. It holds no bot's words or pictures: the bot passes its
picture and serves the data at ``/api/home``."""

from __future__ import annotations

import json
import shutil
import subprocess

import pytest

from maipai_bot_host import dashboard_shell, home_page

PICTURE = '<svg class="bot-picture" viewBox="0 0 10 10"></svg>'


def test_the_page_carries_the_bot_picture_and_reads_api_home():
    page = home_page.page(PICTURE)
    assert page.startswith("<!doctype html>")
    assert PICTURE in page
    assert "/api/home" in page


def test_the_page_fits_the_shared_shell():
    wrapped = dashboard_shell.apply(home_page.page(PICTURE), "settings")
    assert '<div class="app">' in wrapped
    assert PICTURE in wrapped


def test_data_is_written_as_text_never_as_markup():
    assert "innerHTML" not in home_page.page(PICTURE)


DOM = r"""
const made=[];
function node(tag){return {tag,children:[],attrs:{},textContent:'',hidden:false,className:'',
  setAttribute(k,v){this.attrs[k]=String(v)},append(...c){this.children.push(...c)},appendChild(c){this.children.push(c);return c},
  replaceChildren(...c){this.children=[...c]}}}
const byId={};
global.document={getElementById:id=>byId[id]||(byId[id]=node('#'+id)),createElement:node,title:''};
global.setInterval=()=>0;global.setTimeout=()=>0;
global.fetch=async()=>({ok:OK,status:OK?200:403,json:async()=>DATA});
function walk(n,out){out.push(n);(n.children||[]).forEach(c=>typeof c==='object'&&walk(c,out));return out}
"""

REPORT = r"""
setImmediate(()=>setImmediate(()=>{
  const all=Object.values(byId).flatMap(n=>walk(n,[]));
  process.stdout.write(JSON.stringify({
    text:all.map(n=>n.textContent).filter(Boolean),
    links:all.filter(n=>n.tag==='a').map(n=>n.attrs.href),
    hidden:Object.fromEntries(Object.entries(byId).map(([k,v])=>[k,!!v.hidden]))}))}));
"""


def render(data: dict, ok: bool = True) -> dict:
    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    script = home_page.page(PICTURE).split("<script>", 1)[1].split("</script>", 1)[0]
    source = f"const OK={json.dumps(ok)};const DATA={json.dumps(data)};{DOM}\n{script}\n{REPORT}"
    out = subprocess.run([node, "-e", source], capture_output=True, text=True, timeout=30, check=True).stdout
    return json.loads(out)


DATA = {
    "name": "Robot One",
    "online": True,
    "status": ["Mode: home"],
    "actions": [{"label": "Robot settings", "href": "/robot"}],
    "steps": [
        {"label": "Connect your robot", "href": "/robot", "done": True},
        {"label": "Choose your AI", "href": "/brain", "done": False},
    ],
}


def test_the_card_shows_name_status_shortcuts_and_the_open_steps():
    seen = render(DATA)
    for words in ("Robot One", "Online", "Mode: home", "Robot settings", "1/2", "Connect your robot", "Choose your AI"):
        assert words in seen["text"], words
    assert "/robot" in seen["links"] and "/brain" in seen["links"]
    assert seen["hidden"]["get-started"] is False


def test_the_get_started_list_and_count_go_away_when_every_step_is_done():
    done = dict(DATA, steps=[dict(step, done=True) for step in DATA["steps"]])
    seen = render(done)
    assert seen["hidden"]["get-started"] is True
    assert "2/2" not in seen["text"]


def test_an_offline_robot_says_so_and_what_to_do():
    seen = render(dict(DATA, online=False, help="Turn the robot on, then wait a minute."))
    assert "Offline" in seen["text"]
    assert "Turn the robot on, then wait a minute." in seen["text"]


def test_a_link_that_leaves_this_dashboard_is_not_drawn():
    data = dict(
        DATA, actions=[{"label": "Elsewhere", "href": "https://example.com/"}, {"label": "Also", "href": "//example.com/"}], steps=[]
    )
    seen = render(data)
    assert seen["links"] == []


def test_a_refused_request_says_what_went_wrong_and_what_to_do():
    seen = render({"error": "Open the dashboard on the robot host."}, ok=False)
    assert "Open the dashboard on the robot host." in seen["text"]


def test_the_shell_can_close_the_page_and_hidden_things_stay_hidden():
    page = home_page.page(PICTURE)
    assert page.index("</main>") < page.index("<script>")
    assert "[hidden]" in page
    wrapped = dashboard_shell.apply(page, "settings")
    assert 'class="foot2"' in wrapped


def test_a_done_step_shows_a_check_mark():
    done_and_open = [dict(DATA["steps"][0]), dict(DATA["steps"][1])]
    assert "\u2713" in render(dict(DATA, steps=done_and_open))["text"]


def test_the_card_says_it_is_looking_until_the_first_answer():
    page = home_page.page(PICTURE)
    assert '<h1 id="name">Looking for your robot…</h1>' in page
    assert '<span id="state" hidden></span>' in page and '<span id="count" hidden></span>' in page
