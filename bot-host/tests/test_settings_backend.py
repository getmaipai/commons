"""The shared settings backend (``maipai_bot_host.settings_backend``): the generic routes with both bots' identities, a fake deps object, the route
table and its extension by a subclass, the token passthrough, and a shared file that names no bot."""

from __future__ import annotations

import http.client
import json
import re
import subprocess
import sys
import types
from pathlib import Path
from types import SimpleNamespace

import pytest

from maipai_bot_host import identity, settings_backend
from maipai_bot_host.brain_setup import catalog
from maipai_bot_host.settings_backend import BackendDeps, SettingsBackendBase, StreamingRoute
from maipai_bot_host.settings_server import SettingsServer

SRC = Path(settings_backend.__file__)
BUILT_IN = f'brain = "llm"\nbrain_route = "custom"\n[llm]\nurl = "http://127.0.0.1:{catalog.LLAMA_PORT}"\nmodel = "qwen2.5-1.5b"\n[local_stack]\nenabled = true\n'


def _config(toml: Path):
    """A fake bot config read from the toml file the test wrote: just the fields the shared routes read."""
    import tomllib

    raw = tomllib.loads(toml.read_text(encoding="utf-8")) if toml.exists() else {}
    packages = {
        name: SimpleNamespace(enabled=bool(raw.get("packages", {}).get(name, {}).get("enabled", False)))
        for name in ("web_search", "smarter_understanding", "recent_chats", "chat_memory")
    }
    llm = raw.get("llm", {})
    return SimpleNamespace(
        brain=raw.get("brain", ""),
        brain_route=raw.get("brain_route", "stock"),
        local_stack=SimpleNamespace(enabled=bool(raw.get("local_stack", {}).get("enabled", False))),
        llm=SimpleNamespace(url=llm.get("url", ""), model=llm.get("model", "")),
        packages=SimpleNamespace(**packages),
    )


class FakePicker:
    def __init__(self, llm):
        self.llm, self.calls = llm, []

    def view(self):
        return {"kind": "none", "voices": [], "llm_seen": self.llm() is not None}

    def test(self, body):
        self.calls.append(("test", body))
        return 200, {"ok": True, "said": body.get("text")}

    def stop(self):
        self.calls.append(("stop",))
        return {"ok": True}

    def download(self, voice_id):
        self.calls.append(("download", voice_id))
        return 200, {"ok": True, "id": voice_id}


class FakeBrain:
    def __init__(self, path):
        self.config_path = path
        self.installer = SimpleNamespace(
            stop=lambda: None, embed_present=lambda: True, embed_state=lambda: {}, add_embed_model=lambda: {"ok": True}
        )
        self.applied: list[tuple[str, dict]] = []

    def view(self):
        return {"mode": "none"}

    def mini_ai(self):
        return {"chip": "ok"}

    def test(self, kind, url, model, key):
        return {"ok": True, "kind": kind, "url": url, "model": model, "key": key}

    def apply(self, mode, body):
        self.applied.append((mode, body))
        return {"ok": False, "needs_consent": True} if mode == "stock" else {"ok": mode != "bad", "mode": mode}

    def install(self, choice):
        return {"ok": bool(choice)}

    def upgrade_hearing(self):
        return {"ok": True}

    def update(self, ids):
        return {"ok": True, "ids": ids}

    def check_updates(self):
        return {"ok": True}

    def remove(self):
        return {"ok": True, "removed": True}


@pytest.fixture
def toml(tmp_path):
    path = tmp_path / "robot.toml"
    path.write_text(BUILT_IN, encoding="utf-8")
    return path


@pytest.fixture
def backend(bot, toml, tmp_path):
    """The shared backend with a fake deps object, under each bot's identity in turn."""
    (tmp_path / "assets" / "brand").mkdir(parents=True)
    (tmp_path / "assets" / "brand" / "icon.png").write_bytes(b"\x89PNG")
    deps = BackendDeps(
        load_config=lambda: _config(toml),
        load_config_at=lambda path: _config(path),
        config_path=lambda: toml,
        voice_picker_factory=FakePicker,
        health=lambda: HEALTH_DOC,
        host_version=lambda: "9.9.9",
        assets_dir=tmp_path / "assets",
        brain_setup=FakeBrain(toml),
    )
    return SettingsBackendBase(deps, host_address="192.0.2.10:8051")


def _health_doc() -> dict:
    from maipai_bot_host import health
    from maipai_bot_host.supervisor import Supervisor

    return health.build_health(Supervisor(), connected=[], paired={}, started=0.0, now=60)


HEALTH_DOC = _health_doc()


def api(path: str) -> str:
    return identity.current().api_prefix + path


def body_of(routed):
    return json.loads(routed[2])


# ---- state, page, phone link, QR ---------------------------------------------------------------------------------------------------------------


def test_the_state_and_the_page_use_the_identity_and_the_deps(backend, monkeypatch):
    status, ctype, raw = backend.route_get(api("/settings"), "en", True)
    assert (status, ctype) == (200, "application/json")
    assert json.loads(raw) == {"host_address": "192.0.2.10:8051", "language": "en", "host_version": "9.9.9"}
    assert body_of(backend.route_get(api("/settings"), "fr", "token"))["language"] == "fr"  # a phone login reads it too
    assert backend.route_get(api("/settings"), "en", False)[0] == 403
    from maipai_bot_host import settings_ui

    monkeypatch.setattr(settings_ui, "render_page", lambda lang: f"<page {lang}>".encode())
    assert backend.route_get("/settings", "es", True) == (200, "text/html; charset=utf-8", b"<page es>")
    assert backend.route_get("/settings", "es", False)[0] == 403


def test_the_other_bots_prefix_is_not_an_address(backend):
    other = "/api/stackchan" if identity.current().api_prefix != "/api/stackchan" else "/api/reachy-mini"
    assert backend.route_get(other + "/phone-link", "en", True) is None
    assert backend.route_post(other + "/web-search/set", {"enabled": True}, True) is None


def test_the_host_version_falls_back_to_the_installed_distribution(bot):
    assert isinstance(SettingsBackendBase().host_version(), str)  # the installed version of identity.dist_name, or ""
    assert SettingsBackendBase(BackendDeps(host_version=lambda: "1.2")).state()["host_version"] == "1.2"


def test_phone_link_view_and_qr(backend):
    off = body_of(backend.route_get(api("/phone-link"), "en", True))
    assert off["enabled"] is False and "lan = true" in off["note"]
    backend.phone_link = lambda: {"lan": True, "base": "http://192.0.2.10:8051", "token": "tok"}
    on = body_of(backend.route_get(api("/phone-link"), "en", True))
    assert on["enabled"] is True and on["url"] == "http://192.0.2.10:8051/settings?token=tok" and on["svg"].startswith("<svg")
    assert backend.route_get(api("/phone-link"), "en", "token")[0] == 403
    status, ctype, svg = backend.route_get(api("/qr"), "en", "token", "text=hello&label=x")  # the QR is open to a token login
    assert status == 200 and ctype.startswith("image/svg") and b"<svg" in svg
    assert backend.route_get(api("/qr"), "en", False, "text=hello")[0] == 403


def test_brand_pictures_serve_a_plain_png_name_only(backend):
    assert backend.route_get("/assets/brand/icon.png", "en", False) == (200, "image/png", b"\x89PNG")
    for bad in ("/assets/brand/../x.png", "/assets/brand/icon.svg", "/assets/brand/", "/assets/brand/a/b.png"):
        assert backend.route_get(bad, "en", True)[0] == 404, bad
    assert SettingsBackendBase().route_get("/assets/brand/icon.png", "en", True)[0] == 404  # no assets folder: nothing served


# ---- health, brain ------------------------------------------------------------------------------------------------------------------------------


def test_health_adds_the_service_state_and_stays_on_this_computer(backend):
    assert body_of(backend.route_get(api("/health"), "en", True)) == HEALTH_DOC
    backend.service_state = lambda: {"can_install": True}
    assert body_of(backend.route_get(api("/health"), "en", True)) == {**HEALTH_DOC, "service": {"can_install": True}}
    page = backend.route_get("/health", "en", True)
    assert page[0] == 200 and page[1].startswith("text/html")
    assert backend.route_get("/health", "en", False)[0] == 403
    assert backend.route_get(api("/health"), "en", "token")[0] == 403
    backend.health = None
    assert backend.route_get("/health", "en", True) is None


def test_brain_reads_and_buttons(backend):
    assert body_of(backend.route_get(api("/brain"), "en", True)) == {"mode": "none"}
    assert body_of(backend.route_get(api("/brain/mini-ai"), "en", True)) == {"chip": "ok"}
    page = backend.route_get("/brain", "en", True)
    assert page[0] == 200 and b"/settings/ai" in page[2]
    assert backend.route_get("/brain", "en", False)[0] == 403
    assert backend.route_post(api("/brain/test"), {"kind": "model", "url": "u", "model": "m", "api_key": "k"}, True) == (
        200,
        {"ok": True, "kind": "model", "url": "u", "model": "m", "key": "k"},
    )
    assert backend.route_post(api("/brain/apply"), {"mode": "home"}, True) == (200, {"ok": True, "mode": "home"})
    assert backend.route_post(api("/brain/apply"), {"mode": "bad"}, True)[0] == 400
    assert backend.route_post(api("/brain/apply"), {"mode": "stock"}, True) == (
        200,
        {"ok": False, "needs_consent": True},
    )  # a question, not an error
    assert backend.route_post(api("/brain/install"), {"choice": "small"}, True) == (200, {"ok": True})
    assert backend.route_post(api("/brain/install"), {}, True)[0] == 400
    assert backend.route_post(api("/brain/update"), {"components": ["a", 2]}, True) == (200, {"ok": True, "ids": ["a", "2"]})
    assert backend.route_post(api("/brain/update"), {}, True) == (200, {"ok": True, "ids": None})
    assert backend.route_post(api("/brain/stop"), {}, True) == (200, {"ok": True})
    assert backend.route_post(api("/brain/remove"), {}, True) == (200, {"ok": True, "removed": True})
    assert backend.route_post(api("/brain/nothing"), {}, True) == (404, {"error": "not found"})
    assert backend.route_post(api("/brain/stop"), {"lang": "fr"}, "token")[0] == 403
    backend.brain_setup = None
    assert backend.route_get(api("/brain"), "en", True) is None and backend.route_post(api("/brain/stop"), {}, True) is None


# ---- package switches ---------------------------------------------------------------------------------------------------------------------------


@pytest.mark.parametrize("name", ["web-search", "smarter-understanding", "recent-chats", "chat-memory"])
def test_each_switch_round_trips_through_the_config(backend, toml, name):
    if name == "smarter-understanding":
        pytest.importorskip("numpy")
    status, _, raw = backend.route_get(api("/" + name), "en", True)
    assert status == 200 and json.loads(raw)["active"] is False
    assert backend.route_get(api("/" + name), "en", False)[0] == 403
    assert backend.route_get(api("/" + name), "en", "token")[0] == 403
    assert backend.route_post(api(f"/{name}/set"), {"enabled": True}, True) == (200, {"enabled": True, "active": True})
    assert json.loads(backend.route_get(api("/" + name), "en", True)[2])["active"] is True
    assert backend.route_post(api(f"/{name}/set"), {"enabled": "yes"}, True)[0] == 400
    assert backend.route_post(api(f"/{name}/set"), {"enabled": True}, False)[0] == 403
    assert backend.route_post(api(f"/{name}/set"), {"enabled": True}, "token")[0] == 403
    if name != "smarter-understanding":
        assert backend.route_post(api(f"/{name}/set"), {"enabled": False}, True) == (200, {"enabled": True, "active": False})


def test_a_switch_refuses_a_brain_that_is_not_the_built_in_model(backend, toml):
    toml.write_text('brain = "llm"\n[llm]\nurl = "https://model.example"\nmodel = "chosen"\n', encoding="utf-8")
    for name in ("web-search", "recent-chats", "chat-memory", "smarter-understanding"):
        status, body = backend.route_post(api(f"/{name}/set"), {"enabled": True}, True)
        assert status == 400 and "MaiPai Mini AI" in body["error"], name
    assert backend.route_post(api("/chat-memory/set"), {"enabled": False}, True)[0] == 200  # turning off is always allowed
    assert backend.route_post(api("/web-search/set"), {"enabled": False}, True)[0] == 400  # except web search, which asks the same first
    assert json.loads(backend.route_get(api("/web-search"), "en", True)[2]) == {"enabled": True, "active": False, "available": False}


def test_a_switch_that_cannot_write_says_what_to_do(backend, tmp_path):
    backend.deps = BackendDeps(**{**backend.deps.__dict__, "config_path": lambda: tmp_path / "missing" / "robot.toml"})
    status, body = backend.route_post(api("/chat-memory/set"), {"enabled": True}, True)
    assert status == 400 and body["error"].startswith("The Remember things setting was not changed.")


def test_turning_off_recent_chats_clears_them(backend, monkeypatch, tmp_path):
    from maipai_bot_host.brain import recent_chats

    monkeypatch.setenv("MAIPAI_BOT_DATA_DIR", str(tmp_path / "data"))
    backend.route_post(api("/recent-chats/set"), {"enabled": True}, True)
    recent_chats.record("question", "reply")
    assert recent_chats.path().exists()
    assert backend.route_post(api("/recent-chats/set"), {"enabled": False}, True)[0] == 200
    assert not recent_chats.path().exists()


def test_forget_everything_and_the_embed_download(backend, monkeypatch):
    from maipai_bot_host.brain import chat_memory_gate

    seen = []
    monkeypatch.setattr(chat_memory_gate, "forget_everything", lambda config: seen.append(config) or 3)
    assert backend.route_post(api("/chat-memory/forget"), {}, False)[0] == 403
    assert backend.route_post(api("/chat-memory/forget"), {}, True) == (200, {"ok": True, "removed": 3}) and len(seen) == 1

    def fail(config):
        raise OSError("disk full")

    monkeypatch.setattr(chat_memory_gate, "forget_everything", fail)
    assert backend.route_post(api("/chat-memory/forget"), {}, True)[1]["error"].startswith("Nothing was forgotten. disk full")
    assert backend.route_post(api("/smarter-understanding/download"), {}, True) == (200, {"ok": True})
    assert backend.route_post(api("/smarter-understanding/download"), {}, False)[0] == 403
    backend.brain_setup = None
    assert "not set up" in backend.route_post(api("/smarter-understanding/download"), {}, True)[1]["error"]


def test_other_addresses_under_a_switch_follow_the_deps_flag(backend):
    assert backend.route_post(api("/web-search/other"), {}, False) is None
    assert backend.route_post(api("/web-search/other"), {}, True) is None
    backend.deps = BackendDeps(**{**backend.deps.__dict__, "switch_prefix_refusal": True})
    assert backend.route_post(api("/web-search/other"), {}, False)[0] == 403
    assert backend.route_post(api("/web-search"), {}, "token")[0] == 403
    assert backend.route_post(api("/web-search/other"), {}, True) is None


# ---- packages the host switches on --------------------------------------------------------------------------------------------------------------


def test_interpreter_language_coach_and_wakeword_are_off_until_the_host_sets_them(backend):
    for path in ("/interpreter", "/language-coach", "/wakeword", "/wakeword/hey"):
        assert body_of(backend.route_get(api(path), "en", True)) == {"enabled": False}, path
        assert body_of(backend.route_get(api(path), "en", False)) == {"enabled": False}, path  # off is the same answer for anyone
    for path in ("/interpreter/set", "/language-coach/lesson", "/wakeword/train"):
        assert backend.route_post(api(path), {}, True) is None, path


def test_interpreter(backend, monkeypatch):
    class InterpreterError(Exception):
        pass

    monkeypatch.setitem(sys.modules, "maipai_packages", types.ModuleType("maipai_packages"))
    monkeypatch.setitem(sys.modules, "maipai_packages.interpreter", SimpleNamespace(InterpreterError=InterpreterError))

    def set_(**kw):
        if kw["target"] == "xx":
            raise InterpreterError("Pick a language that is listed.")
        return {"ok": True, **kw}

    backend.interpreter = SimpleNamespace(view=lambda: {"enabled": True, "active": False}, set=set_)
    assert body_of(backend.route_get(api("/interpreter"), "en", True)) == {"enabled": True, "active": False}
    assert backend.route_get(api("/interpreter"), "en", False)[0] == 403
    assert backend.route_post(api("/interpreter/set"), {"active": True, "target": "es", "speak": False}, True) == (
        200,
        {"ok": True, "active": True, "target": "es", "speak": False},
    )
    assert backend.route_post(api("/interpreter/set"), {"target": "xx"}, True) == (400, {"error": "Pick a language that is listed."})
    assert backend.route_post(api("/interpreter/other"), {}, True) == (404, {"error": "not found"})
    assert backend.route_post(api("/interpreter/set"), {}, "token")[0] == 403


def test_language_coach(backend, monkeypatch):
    class CoachError(Exception):
        pass

    monkeypatch.setitem(sys.modules, "maipai_packages", types.ModuleType("maipai_packages"))
    monkeypatch.setitem(sys.modules, "maipai_packages.language_coach", SimpleNamespace(CoachError=CoachError))

    def lesson(language, person):
        if language == "xx":
            raise CoachError("That language is not taught yet.")
        return {"language": language, "person": person}

    backend.language_coach = SimpleNamespace(
        view=lambda: {"enabled": True},
        lesson=lesson,
        cards=lambda language, topic, person: {"cards": [topic]},
        mark_seen=lambda language, person, ids: len(ids),
        quiz=lambda language, person, topic: {"topic": topic},
        grade=lambda language, person, answers: {"score": len(answers)},
        progress=lambda language, person: {"p": 1},
        more_cards=lambda language, topic: {"added": 2},
        forget=lambda person, language: True,
    )
    assert body_of(backend.route_get(api("/language-coach"), "en", True)) == {"enabled": True}
    assert backend.route_get(api("/language-coach"), "en", False)[0] == 403
    post = backend.route_post
    assert post(api("/language-coach/lesson"), {"language": "es", "person": "sam"}, True) == (200, {"language": "es", "person": "sam"})
    assert post(api("/language-coach/cards"), {"language": "es", "topic": "food"}, True) == (200, {"cards": ["food"]})
    assert post(api("/language-coach/seen"), {"language": "es", "ids": [1, 2]}, True) == (200, {"ok": True, "seen": 2})
    assert post(api("/language-coach/quiz"), {"language": "es"}, True) == (200, {"topic": None})
    assert post(api("/language-coach/grade"), {"language": "es", "answers": [1]}, True) == (200, {"score": 1})
    assert post(api("/language-coach/progress"), {"language": "es"}, True) == (200, {"p": 1})
    assert post(api("/language-coach/more-cards"), {"language": "es"}, True) == (200, {"ok": True, "added": 2})
    assert post(api("/language-coach/forget"), {"language": "es"}, True) == (200, {"ok": True, "removed": True})
    assert post(api("/language-coach/lesson"), {}, True) == (400, {"error": "Pick a language, then try again."})
    assert post(api("/language-coach/lesson"), {"language": "xx"}, True) == (400, {"error": "That language is not taught yet."})
    assert post(api("/language-coach/nothing"), {"language": "es"}, True) == (404, {"error": "not found"})
    assert post(api("/language-coach/lesson"), {"language": "es"}, False)[0] == 403


def test_wakeword(backend):
    class Store:
        def add_clip(self, word, kind, wav):
            if not wav:
                raise ValueError("The clip is empty. Record again.")
            return 1

        def clear(self, word):
            pass

    def state(word):
        if word == "bad":
            raise ValueError("That word is not allowed.")
        return {"word": word}

    backend.wakeword = SimpleNamespace(store=Store(), state=state, train=lambda word: {"trained": word}, install=lambda word: True)
    assert body_of(backend.route_get(api("/wakeword/hey%20you"), "en", True)) == {"word": "hey you"}
    assert backend.route_get(api("/wakeword/bad"), "en", True)[0] == 400
    assert backend.route_get(api("/wakeword"), "en", False)[0] == 403
    assert backend.route_post(api("/wakeword/clip"), {"word": "hey", "kind": "a", "wav_b64": "AAAA"}, True) == (
        200,
        {"count": 1, "word": "hey"},
    )
    assert backend.route_post(api("/wakeword/clip"), {"word": "hey", "wav_b64": "!!"}, True)[0] == 400
    assert backend.route_post(api("/wakeword/clip"), {"word": "hey", "wav_b64": ""}, True)[1] == {
        "error": "The clip is empty. Record again."
    }
    assert backend.route_post(api("/wakeword/train"), {"word": "hey"}, True) == (200, {"trained": "hey"})
    assert backend.route_post(api("/wakeword/install"), {"word": "hey"}, True) == (200, {"installed": True})
    assert backend.route_post(api("/wakeword/clear"), {"word": "hey"}, True) == (200, {"word": "hey"})
    assert backend.route_post(api("/wakeword/other"), {}, True) == (404, {"error": "not found"})
    assert backend.route_post(api("/wakeword/train"), {}, "token")[0] == 403


# ---- voices, service ----------------------------------------------------------------------------------------------------------------------------


def test_voices_and_the_voice_test(backend, toml):
    assert body_of(backend.route_get(api("/voices"), "en", True)) == {"kind": "none", "voices": [], "llm_seen": True}
    assert backend.route_get(api("/voices"), "en", "token")[0] == 403
    assert backend.route_post(api("/voice/test"), {"text": "hi"}, True) == (200, {"ok": True, "said": "hi"})
    assert backend.route_post(api("/voices/stop"), {}, True) == (200, {"ok": True})
    assert backend.route_post(api("/voices/download"), {"id": "amy"}, True) == (200, {"ok": True, "id": "amy"})
    assert backend.route_post(api("/voice/test"), {}, False)[0] == 403
    assert backend.voice_picker is backend.voice_picker  # built once


def test_the_voice_picker_reads_llm_only_from_a_file_that_exists(backend, tmp_path):
    assert backend.voice_picker.llm().url.endswith(str(catalog.LLAMA_PORT))
    backend.brain_setup.config_path = tmp_path / "absent.toml"
    assert backend.voice_picker.llm() is None
    backend.brain_setup = None
    assert backend.voice_picker.llm() is None
    assert SettingsBackendBase()._llm_config() is None  # no loader in the deps


def test_the_default_voice_picker_has_no_voice_link():
    picker = SettingsBackendBase().voice_picker
    assert type(picker).__name__ == "VoicePicker" and picker._link() is None


def test_keep_running_asks_for_a_confirm_and_checks_the_service(backend):
    path = api("/service/keep-running")
    assert backend.route_post(path, {"confirm": True}, True) is None  # no handover on this host
    handed = []
    backend.service_handover = lambda: handed.append(1) or {"ok": True, "message": "started"}
    assert backend.route_post(path, {"confirm": True}, False)[0] == 403
    assert backend.route_post(path, {}, True)[1]["error"].startswith("Press Confirm")
    assert backend.route_post(path, {"confirm": True}, True)[1]["error"].startswith("The host already runs")
    backend.service_state = lambda: {"can_install": True}
    assert backend.route_post(path, {"confirm": True}, True) == (200, {"ok": True, "message": "started"}) and handed == [1]


def test_a_refusal_speaks_the_language_of_the_request(backend):
    assert (
        backend.route_post(api("/brain/stop"), {"lang": "fr"}, False)[1]["error"]
        != backend.route_post(api("/brain/stop"), {}, False)[1]["error"]
    )
    assert backend.route_get(api("/voices"), "de", False)[2] != backend.route_get(api("/voices"), "en", False)[2]


# ---- the table ----------------------------------------------------------------------------------------------------------------------------------


def test_unknown_routes_return_none(backend):
    for path in (
        "/",
        "/nothing",
        api("/nothing"),
        api("/brain2"),
        api("/phone-link/x"),
        "/api/other/brain",
        api("/settings/extra"),
        "/assets/other/x.png",
    ):
        assert backend.route_get(path, "en", True) is None, path
        assert backend.route_post(path, {}, True) is None, path
    assert backend.route_post(api("/phone-link"), {}, True) is None  # a GET-only address
    assert backend.route_get(api("/voice/test"), "en", True) is None  # a POST-only address


def test_a_subclass_extends_overrides_and_leaves_the_base_alone(bot, toml):
    class Mine(SettingsBackendBase):
        routes_get = {
            **SettingsBackendBase.routes_get,
            "/unit/": "_unit_get",
            "/ping": "_ping",
            "/qr": "_my_qr",
            "~/mine": lambda self, *a: (200, "text/plain", b"mine"),
        }
        routes_post = {**SettingsBackendBase.routes_post, "/unit/": "_unit_post"}

        def _unit_get(self, path, lang, admin, query):
            return 200, "text/plain", path.rsplit("/", 1)[-1].encode()

        def _unit_post(self, path, body, admin):
            return 200, {"unit": path.rsplit("/", 1)[-1]}

        def _ping(self, path, lang, admin, query):
            return StreamingRoute(200, "text/event-stream", iter([b"data: 1\n\n"]))

        def _my_qr(self, path, lang, admin, query):
            return 200, "text/plain", b"mine"

        def state_extras(self):
            return {"robot": {"id": "r1"}}

    mine = Mine(BackendDeps(host_version=lambda: "1"))
    assert mine.route_get(api("/unit/abc"), "en", True)[2] == b"abc"
    assert mine.route_get(api("/unit/"), "en", True)[2] == b""
    assert mine.route_post(api("/unit/abc/save"), {}, True) == (200, {"unit": "save"})
    assert isinstance(mine.route_get(api("/ping"), "en", True), StreamingRoute)
    assert mine.route_get(api("/qr"), "en", True) == (200, "text/plain", b"mine")  # an override wins
    assert mine.route_get("/mine", "en", True)[2] == b"mine"
    assert mine.route_get(api("/phone-link"), "en", True)[0] == 200  # the shared routes still answer
    assert json.loads(mine.route_get(api("/settings"), "en", True)[2]) == {
        "host_address": "",
        "language": "en",
        "host_version": "1",
        "robot": {"id": "r1"},
    }
    base = SettingsBackendBase()
    assert base.route_get(api("/unit/abc"), "en", True) is None and base.route_get(api("/ping"), "en", True) is None
    assert "/unit/" not in SettingsBackendBase.routes_get and "/unit/" not in SettingsBackendBase.routes_post


def test_the_longest_prefix_wins_and_an_exact_key_beats_a_prefix(bot):
    class Mine(SettingsBackendBase):
        routes_get = {"/a/": "_short", "/a/b/": "_long", "/a/b/c": "_exact"}
        routes_post = {}

        def _short(self, *args):
            return "short"

        def _long(self, *args):
            return "long"

        def _exact(self, *args):
            return "exact"

    mine = Mine()
    assert [mine.route_get(api(p), "en", True) for p in ("/a/x", "/a/b/x", "/a/b/c", "/a/b/c/d")] == ["short", "long", "exact", "long"]
    assert mine.route_get(api("/a"), "en", True) is None


def test_a_method_the_route_names_that_returns_none_is_an_unknown_route(bot):
    class Mine(SettingsBackendBase):
        routes_get = {"/maybe": "_maybe"}

        def _maybe(self, *args):
            return None

    assert Mine().route_get(api("/maybe"), "en", True) is None


# ---- the token ----------------------------------------------------------------------------------------------------------------------------------


def test_token_access_is_the_value_the_server_hands_the_backend(backend):
    assert backend.token_access == settings_backend.TOKEN_ACCESS == "token"
    server = SettingsServer(backend, "127.0.0.1", 0)
    try:
        assert server.token_access == "token"
    finally:
        server.server_close()
    assert SettingsServer(SimpleNamespace(language="en", token_access="phone"), "127.0.0.1", 0).token_access == "phone"


def test_a_token_login_reads_the_page_state_but_not_the_controls(backend, tmp_path):
    from maipai_bot_host import local_guard

    auth = local_guard.SettingsAuth(tmp_path / "token")
    server = SettingsServer(backend, "127.0.0.1", 0, auth=auth)
    server.start()
    try:

        def get(path):
            conn = http.client.HTTPConnection("127.0.0.1", server.port, timeout=5)
            conn.request("GET", path, headers={"X-Forwarded-For": "192.0.2.50", "Authorization": f"Bearer {auth.token}"})
            reply = conn.getresponse()
            data = reply.read()
            conn.close()
            return reply.status, data

        assert get(api("/settings"))[0] == 200
        assert get(api("/qr") + "?text=hi")[0] == 200
        assert get(api("/health"))[0] == 403
        assert get(api("/brain"))[0] == 403
        assert get(api("/nothing"))[0] == 404
    finally:
        server.stop()


# ---- no bot named, nothing heavy at import ------------------------------------------------------------------------------------------------------


def test_the_shared_file_names_no_bot():
    text = SRC.read_text(encoding="utf-8")
    assert not re.search(r"stackchan|stack-chan|reachy|maipai_body", text, re.I)
    assert not re.search(r"^\s*(from|import)\s+maipai_body", text, re.M)


def test_importing_the_module_loads_nothing_heavy():
    code = (
        "import sys; import maipai_bot_host.settings_backend as m; "
        "bad = [n for n in ('numpy','requests','segno','scipy','websockets','maipai_body','maipai_packages','maipai_bot_host.brain','maipai_bot_host.qr',"
        "'maipai_bot_host.voice_picker','maipai_bot_host.settings_ui') if n in sys.modules]; "
        "print(bad); sys.exit(1 if bad else 0)"
    )
    done = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, cwd=SRC.parents[2])
    assert done.returncode == 0, done.stdout + done.stderr


def test_a_settings_section_address_serves_the_settings_page(backend, monkeypatch):
    monkeypatch.setattr(backend, "render_page", lambda lang: b"<page>")
    for path in ("/settings/ai", "/settings/system", "/settings/ai/mini"):
        status, ctype, body = backend.route_get(path, "en", True)
        assert (status, ctype) == (200, "text/html; charset=utf-8"), path
    assert backend.route_get("/settings/ai", "en", False)[0] == 403
