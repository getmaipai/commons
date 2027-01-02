"""The shared room panel: what a bot hears about the room and what Home last said about hearing help, shown only with ``room_talk``."""

from __future__ import annotations

import asyncio
import json
import logging
import shutil
import subprocess

import pytest

from maipai_bot_host import home_page, identity, room_talk_panel
from maipai_bot_host.presence import room_talk_view
from maipai_bot_host.speech import duplex_wire
from maipai_bot_host.speech.duplex import DuplexClient, DuplexHandler

from .test_dashboard_server_hooks import serve, table  # noqa: F401  (fixtures)

NOTHING = {"talk_share": None, "talk_through_wake": None, "directions_deg": None, "background_dbfs": None}
QUIET = {"talk_share": 0.06, "talk_through_wake": 0, "directions_deg": [], "background_dbfs": -61.0}
NOT_MEASURED = "Not measured on this robot"
NOT_TALKED = "Not known yet: the robot has not talked with Home since it started"


def declare(*names: str) -> None:
    identity.configure(
        identity.BotIdentity(command="demo", api_prefix="/api/demo", settings_port_env="MAIPAI_DEMO_PORT", capabilities=frozenset(names))
    )


@pytest.fixture(autouse=True)
def fresh():
    before = identity._current
    room_talk_view.reset()
    declare("room_talk")
    yield
    room_talk_view.reset()
    identity._current = before


def room(**changes) -> str:
    room_talk_view.update({**NOTHING, **changes})
    return room_talk_view.view()["room"]


def test_the_panel_is_drawn_only_for_a_bot_with_room_talk():
    declare()
    assert room_talk_panel.panel() == ""
    assert "/api/room" not in home_page.page("<svg></svg>")
    declare("room_talk")
    page = home_page.page("<svg></svg>")
    assert 'id="room-talk"' in page and "/api/room" in page
    assert page.index('id="room-talk"') < page.index("</main>")
    assert "innerHTML" not in page


def test_the_server_answers_only_a_bot_with_room_talk(serve):  # noqa: F811
    http = serve(settings=object())
    identity.configure(identity.BotIdentity(command="demo", api_prefix="/api/demo", settings_port_env="MAIPAI_DEMO_PORT"))
    assert http.call("GET", "/api/room")[0] == 404
    declare("room_talk")
    room_talk_view.update(QUIET)
    status, _, data = http.call("GET", "/api/room")
    assert status == 200
    assert json.loads(data)["room"] == "Quiet"


@pytest.mark.parametrize(
    "changes",
    [
        {"talk_share": 0.40},
        {"talk_share": 0.25, "talk_through_wake": 1},
        {"talk_share": 0.25, "directions_deg": [0.0, 90.0]},
        {"talk_share": 0.25, "background_dbfs": -45.0},
        {"talk_through_wake": 1, "background_dbfs": -30.0},
        {"directions_deg": [0.0, 90.0], "background_dbfs": -30.0},
    ],
)
def test_a_busy_room_reads_busy(changes):
    assert room(**changes) == "Busy"


@pytest.mark.parametrize(
    "changes",
    [
        {"talk_share": 0.39},
        {"talk_share": 0.25},
        {"talk_share": 0.1, "talk_through_wake": 1},
        {"talk_share": 0.1, "directions_deg": [0.0, 90.0]},
        {"talk_share": 0.1, "directions_deg": [0.0], "background_dbfs": -45.1},
    ],
)
def test_a_quiet_room_reads_quiet(changes):
    assert room(**changes) == "Quiet"


def test_a_room_with_nothing_measured_is_not_called_quiet():
    assert room_talk_view.view()["room"] == "Not known yet"
    assert room() == "Not known yet"
    assert {sign["value"] for sign in room_talk_view.view()["signs"]} == {NOT_MEASURED}


@pytest.mark.parametrize(
    ("field", "value", "label", "words"),
    [
        ("talk_share", 0.46, "Steady talking", "46% of the last two minutes"),
        ("talk_through_wake", 1, "Talk running into the wake word", "Yes"),
        ("talk_through_wake", 0, "Talk running into the wake word", "No"),
        ("directions_deg", [10.0, 120.0], "Sound from several directions", "Yes, from 2 directions"),
        ("directions_deg", [10.0], "Sound from several directions", "No, from 1 direction"),
        ("directions_deg", [], "Sound from several directions", "No"),
        ("background_dbfs", -38.0, "Background level", "Loud (-38 dBFS)"),
        ("background_dbfs", -61.4, "Background level", "Low (-61 dBFS)"),
    ],
)
def test_each_sign_appears_only_when_measured(field, value, label, words):
    room(**{field: value})
    signs = {sign["label"]: sign["value"] for sign in room_talk_view.view()["signs"]}
    assert len(signs) == 4
    assert signs.pop(label) == words
    assert set(signs.values()) == {NOT_MEASURED}


@pytest.mark.parametrize("bad", ["x", True, float("nan"), 7, {}])
def test_an_odd_reading_is_not_shown(bad):
    room(talk_share=bad, talk_through_wake="1", directions_deg=bad, background_dbfs=bad if bad != 7 else 1e99)
    assert {sign["value"] for sign in room_talk_view.view()["signs"]} == {NOT_MEASURED}


def test_readings_older_than_the_window_are_dropped(monkeypatch):
    clock = [1000.0]
    monkeypatch.setattr(room_talk_view.time, "monotonic", lambda: clock[0])
    room_talk_view.update({**NOTHING, "talk_share": 0.9})
    clock[0] += 120.0
    assert room_talk_view.view()["room"] == "Busy"
    clock[0] += 1.0
    assert room_talk_view.view()["room"] == "Not known yet"


@pytest.mark.parametrize(
    ("on", "reason", "words"),
    [
        (True, "talk_share", "On: steady talking in the room"),
        (True, "screen", "On: sound from a screen"),
        (True, "two_signs", "On: several signs of a busy room"),
        (False, "quiet", "Off: the room is quiet"),
        (False, "ambient", "Off: this robot is not set to listen all the time"),
        (False, "not_robot", "Off: this robot is not set to listen all the time"),
        (True, "something_new", "On"),
        (False, "something_new", "Off"),
        (True, "quiet", "On"),
        (False, "screen", "Off"),
    ],
)
def test_every_reason_token_reads_as_its_sentence(on, reason, words):
    assert room_talk_view.view()["help"] == NOT_TALKED
    room_talk_view.hub_said(on, reason)
    assert room_talk_view.view()["help"] == words


def hear(*messages) -> list:
    others: list = []

    class Handler(DuplexHandler):
        def other(self, kind, payload):
            others.append(kind)

    class Socket:
        async def __aiter__(self):
            for message in messages:
                yield message if isinstance(message, str) else json.dumps(message)

    asyncio.run(DuplexClient._listen(Socket(), Handler()))
    return others


def test_homes_message_on_the_voice_socket_reaches_the_panel():
    assert hear({"type": "hearing_help", "on": True, "reason": "screen"}) == []
    assert room_talk_view.view()["help"] == "On: sound from a screen"
    assert "hearing_help" in duplex_wire.HOME_TO_ROBOT


@pytest.mark.parametrize(
    "message",
    [
        {"type": "hearing_help"},
        {"type": "hearing_help", "on": "yes", "reason": "screen"},
        {"type": "hearing_help", "on": 1, "reason": "screen"},
        {"type": "hearing_help", "on": True},
        {"type": "hearing_help", "on": True, "reason": 3},
        "not json",
    ],
)
def test_a_malformed_message_from_home_is_ignored(message):
    room_talk_view.hub_said(False, "quiet")
    hear(message)
    assert room_talk_view.view()["help"] == "Off: the room is quiet"


def test_nothing_is_written_to_disk_or_a_log(monkeypatch, caplog, capsys, tmp_path):
    def refuse(*args, **kwargs):
        raise AssertionError("the room view opened a file")

    monkeypatch.chdir(tmp_path)
    caplog.set_level(logging.DEBUG)
    with monkeypatch.context() as patched:
        patched.setattr("builtins.open", refuse)
        patched.setattr("io.open", refuse)
        patched.setattr("os.open", refuse)
        room_talk_view.update({**NOTHING, "talk_share": 0.4321, "background_dbfs": -33.7})
        room_talk_view.hub_said(True, "talk_share")
        room_talk_view.view()
    assert caplog.records == []
    assert capsys.readouterr() == ("", "")
    assert list(tmp_path.iterdir()) == []


def shown(record: dict) -> dict:
    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    script = room_talk_panel.panel().split("<script>", 1)[1].split("</script>", 1)[0]
    source_js = (
        "const byId={};const make=()=>({textContent:'',hidden:true,kids:[],append(...k){this.kids.push(...k)},"
        "replaceChildren(){this.kids=[]}});global.document={getElementById:id=>byId[id]||(byId[id]=make()),createElement:make};"
        f"global.setInterval=()=>0;global.fetch=async()=>({{ok:true,json:async()=>({json.dumps(record)})}});\n{script}\n"
        "setImmediate(()=>setImmediate(()=>process.stdout.write(JSON.stringify(byId))));"
    )
    out = subprocess.run([node, "-e", source_js], capture_output=True, text=True, timeout=30, check=True).stdout
    return json.loads(out)


def test_the_panel_draws_the_words_it_is_given():
    room_talk_view.update(QUIET)
    seen = shown(room_talk_view.view())
    assert seen["room-talk"]["hidden"] is False
    assert seen["room-talk-state"]["textContent"] == "Quiet"
    assert seen["room-talk-help"]["textContent"] == NOT_TALKED
    rows = [[kid["textContent"] for kid in row["kids"]] for row in seen["room-talk-signs"]["kids"]]
    assert rows[0] == ["Steady talking", "6% of the last two minutes"]
    assert len(rows) == 4
