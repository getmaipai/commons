"""The saved route word is "stock"; the firmware wire word "hosted" lives only in the WIRE constants."""

import re
import tomllib
from pathlib import Path

import pytest

from maipai_bot_host import brain_route, identity
from maipai_bot_host.brain_setup.controller import BrainSetup
from maipai_bot_host.config import StrictModel, load_config
from maipai_bot_host.identity import BotIdentity, StockBrain


def _saved(path: Path):
    return tomllib.loads(path.read_text(encoding="utf-8")).get("brain_route")


@pytest.mark.parametrize("old", ["hosted", "cloud"])
def test_an_old_word_is_read_as_stock_then_rewritten_once(tmp_path, old):
    path = tmp_path / "robot.toml"
    text = f'# mine\nbrain = "llm"\nbrain_route = "{old}"\n\n[llm]\nurl = "http://x"\n'
    path.write_text(text, encoding="utf-8")
    assert brain_route.read(path) == "stock"
    assert path.read_text(encoding="utf-8") == text  # reading never writes
    assert brain_route.migrate_saved_route(path) is True
    assert _saved(path) == "stock"
    assert path.read_text(encoding="utf-8") == text.replace(f'"{old}"', '"stock"')  # nothing else touched
    assert brain_route.read(path) == "stock"
    assert brain_route.migrate_saved_route(path) is False


@pytest.mark.parametrize("word", ["stock", "custom"])
def test_a_current_word_is_left_alone(tmp_path, word):
    path = tmp_path / "robot.toml"
    path.write_text(f'brain_route = "{word}"\n', encoding="utf-8")
    before = path.read_bytes()
    assert brain_route.migrate_saved_route(path) is False
    assert path.read_bytes() == before
    assert brain_route.read(path) == word


def test_a_missing_unreadable_or_wordless_file_is_left_alone(tmp_path):
    missing = tmp_path / "none.toml"
    assert brain_route.migrate_saved_route(missing) is False
    assert not missing.exists()
    assert brain_route.read(missing) == "custom"
    broken = tmp_path / "broken.toml"
    broken.write_text('brain_route = "hosted\n[oops', encoding="utf-8")
    before = broken.read_bytes()
    assert brain_route.migrate_saved_route(broken) is False
    assert broken.read_bytes() == before
    assert brain_route.read(broken) == "custom"
    binary = tmp_path / "binary.toml"
    binary.write_bytes(b"\xff\xfe\x00")
    assert brain_route.migrate_saved_route(binary) is False
    assert brain_route.read(binary) == "custom"
    empty = tmp_path / "empty.toml"
    empty.write_text('brain = "llm"\n', encoding="utf-8")
    assert brain_route.migrate_saved_route(empty) is False
    assert brain_route.read(empty) == "custom"


def test_load_config_rewrites_an_old_word_once(tmp_path):
    class Model(StrictModel):
        brain_route: str = "custom"

    path = tmp_path / "robot.toml"
    path.write_text('brain_route = "cloud"\n', encoding="utf-8")
    assert load_config(path, config_type=Model).brain_route == "stock"
    assert _saved(path) == "stock"


def test_the_wire_word_is_translated_both_ways(tmp_path, monkeypatch):
    monkeypatch.setattr(brain_route, "HOSTED_PROVEN", True)
    assert brain_route.WIRE == {"stock": "hosted", "custom": "custom"}
    path = tmp_path / "robot.toml"
    path.write_text('brain_route = "custom"\n', encoding="utf-8")
    assert brain_route.on_event(path, "brain_route", {"route": "hosted"}) is True  # incoming wire word
    assert _saved(path) == "stock"
    assert brain_route.on_event(path, "brain_route", {"route": "hosted"}) is False
    assert brain_route.on_event(path, "brain_route", {"route": "stock"}) is False  # not a wire word
    assert brain_route.on_event(path, "brain_route", {"route": ["x"]}) is False
    assert brain_route.on_event(path, "brain_route", {"route": "custom"}) is True
    assert _saved(path) == "custom"
    sent: list[tuple[str, dict]] = []
    asked = brain_route.leave_stock(["a", "b"], lambda unit: unit == "a", lambda unit, payload: sent.append((unit, payload)))
    assert asked == 1
    assert sent == [("a", {"route": brain_route.WIRE["custom"]})]


def test_an_unproven_stock_event_is_refused(tmp_path, monkeypatch):
    monkeypatch.setattr(brain_route, "HOSTED_PROVEN", False)
    path = tmp_path / "robot.toml"
    path.write_text('brain_route = "custom"\n', encoding="utf-8")
    assert brain_route.on_event(path, "brain_route", {"route": "hosted"}) is False
    assert _saved(path) == "custom"


def test_the_voice_lines_are_keyed_stock_and_custom():
    assert set(brain_route.VOICE_LINE) == {"stock", "custom"} == set(brain_route.ROUTES)


def test_the_controller_switch_writes_stock_and_reports_it(tmp_path, monkeypatch):
    monkeypatch.setattr(brain_route, "HOSTED_PROVEN", True)
    saved = identity._current
    try:
        identity.configure(
            BotIdentity(
                command="bot",
                api_prefix="/api/bot",
                settings_port_env="BOT_PORT",
                stock_brain=StockBrain(label="Maker", description="d", uses_cloud_service=False),
            )
        )
        config = tmp_path / "robot.toml"
        config.write_text('brain_route = "hosted"\n', encoding="utf-8")  # an old file
        setup = BrainSetup(config, tmp_path / "stack")
        view = setup.current()
        assert view["route"] == "stock"
        assert view["stock_proven"] is True and view["hosted_proven"] is True
        assert setup.apply("stock", {})["ok"] is True
        assert _saved(config) == "stock"
        asked: list[bool] = []
        setup.on_leave_stock = lambda: asked.append(True)
        assert "note" in setup.apply("own", {"llm_url": "http://x", "stt_url": "http://x", "tts_url": "http://x"})
        assert _saved(config) == "custom"
        assert asked == [True]
    finally:
        identity._current = saved


def test_no_source_writes_the_word_hosted_except_the_wire_mapping():
    source = Path(brain_route.__file__).parent
    pattern = re.compile(r"""brain_route["']?\s*[:=]\s*["']hosted["']|\bset_route\b.*hosted|["']route["']\s*:\s*["']hosted["']""")
    offenders = []
    for path in sorted(source.rglob("*.py")):
        for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            if pattern.search(line):
                offenders.append(f"{path.relative_to(source)}:{number}: {line.strip()}")
    assert offenders == []
    quoted = re.compile(r"""["']hosted["']""")
    lines = [
        (path.name, line.strip())
        for path in source.rglob("*.py")
        for line in path.read_text(encoding="utf-8").splitlines()
        if quoted.search(line) and not line.lstrip().startswith("#")
    ]
    allowed = ('WIRE = {"stock": "hosted"', '_OLD_WORDS = ("hosted", "cloud")')
    stray = [(name, line) for name, line in lines if not (name == "brain_route.py" and line.startswith(allowed))]
    assert stray == [], stray
