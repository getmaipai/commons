"""The brain kinds: Home, Own and Local Mini always; ``stock`` only when the identity declares a StockBrain."""

import tomllib
from datetime import datetime

import pytest

from maipai_bot_host import brain_kinds, brain_route, identity
from maipai_bot_host.brain_setup.controller import BrainSetup
from maipai_bot_host.identity import BotIdentity, StockBrain


@pytest.fixture
def configure():
    saved = identity._current

    def put(stock=None):
        identity.configure(BotIdentity(command="bot", api_prefix="/api/bot", settings_port_env="BOT_PORT", stock_brain=stock))

    yield put
    identity._current = saved


def _by_id():
    return {kind["id"]: kind for kind in brain_kinds.kinds()}


def test_stock_without_cloud_has_no_notice_and_is_not_egress(configure):
    configure(StockBrain(label="Maker app", description="The maker's own app, on the robot.", uses_cloud_service=False))
    stock = _by_id()["stock"]
    assert stock["label"] == "Maker app"
    assert stock["description"] == "The maker's own app, on the robot."
    assert stock["notice"] == ""
    assert stock["outside_address"] is False
    assert brain_kinds.egress_kinds() == []


def test_stock_with_cloud_shows_the_notice_and_is_egress(configure):
    configure(StockBrain(label="Cloud", description="The maker's hosted service.", uses_cloud_service=True))
    stock = _by_id()["stock"]
    assert stock["label"] == "Cloud"
    assert "leave the home" in stock["notice"]
    assert stock["outside_address"] is True
    assert stock["account_line"] == ""
    assert brain_kinds.egress_kinds() == ["stock"]


def test_needs_account_adds_the_account_line(configure):
    configure(StockBrain(label="Cloud", description="d", uses_cloud_service=True, needs_account=True))
    assert _by_id()["stock"]["account_line"] == brain_kinds.ACCOUNT_LINE


def test_no_stock_brain_means_no_stock_kind(configure):
    configure(None)
    assert "stock" not in _by_id()
    assert brain_kinds.egress_kinds() == []


def test_the_three_existing_kinds_are_unchanged(configure):
    expected = [
        ("home", "MaiPai Home AI", "Sends requests to a MaiPai Home hub on your network."),
        ("own", "Your own model", "Connects to a model server and speech services that you run."),
        ("local", "MaiPai Mini AI", "Downloads a language model and speech tools, then runs them on this computer."),
    ]
    for stock in (None, StockBrain(label="Cloud", description="d", uses_cloud_service=True)):
        configure(stock)
        listed = brain_kinds.kinds()
        assert [(k["id"], k["label"], k["description"]) for k in listed[:3]] == expected
        assert all(k["notice"] == "" and k["account_line"] == "" and k["outside_address"] is False for k in listed[:3])
        assert len(listed) == (3 if stock is None else 4)


def test_identity_refuses_an_empty_stock_label():
    with pytest.raises(ValueError, match="stock brain needs a label"):
        StockBrain(label=" ", description="d", uses_cloud_service=False)


def test_controller_exposes_stock_and_keeps_the_stock_route(configure, tmp_path):
    configure(StockBrain(label="Cloud", description="d", uses_cloud_service=True))
    setup = BrainSetup(tmp_path / "robot.toml", tmp_path / "stack")
    view = setup.current()
    assert [k["id"] for k in view["kinds"]] == ["home", "own", "local", "stock"]
    assert view["stock_selected"] is False
    # refused while the route is unproven; the old mode word "hosted" is no longer a mode
    assert setup.apply("stock", {})["ok"] is False
    assert "planned" in setup.apply("stock", {})["error"]
    assert setup.apply("hosted", {})["error"].startswith("Pick stock, home, own or local")
    configure(None)
    assert setup.apply("stock", {})["error"].startswith("This robot has no stock brain")
    assert "stock" not in [k["id"] for k in setup.current()["kinds"]]


# -- consent record for a stock brain that uses a cloud service --------------------------------------------------------------


def _toml(path):
    return tomllib.loads(path.read_text(encoding="utf-8")) if path.exists() else {}


@pytest.fixture
def proven(monkeypatch):
    monkeypatch.setattr(brain_route, "HOSTED_PROVEN", True)


def test_flag_true_asks_first_and_changes_nothing_until_confirmed(configure, proven, tmp_path):
    configure(StockBrain(label="Maker app", description="d", uses_cloud_service=True))
    config = tmp_path / "robot.toml"
    config.write_text('# mine\nbrain = "llm"\n', encoding="utf-8")
    setup = BrainSetup(config, tmp_path / "stack")
    before = config.read_text(encoding="utf-8")
    assert setup.current()["stock_consent"] == {
        "required": True,
        "given": False,
        "notice": brain_kinds.CLOUD_NOTICE,
        "notice_version": brain_kinds.NOTICE_VERSION,
    }
    for body in ({}, {"confirm_notice": False}, {"confirm_notice": "yes"}):
        assert setup.apply("stock", body) == {
            "ok": False,
            "needs_consent": True,
            "notice": brain_kinds.CLOUD_NOTICE,
            "notice_version": brain_kinds.NOTICE_VERSION,
        }
        assert config.read_text(encoding="utf-8") == before
    result = setup.apply("stock", {"confirm_notice": True})
    assert result["ok"] is True
    raw = _toml(config)
    assert raw["brain_route"] == "stock"
    assert raw["stock"]["notice_version"] == brain_kinds.NOTICE_VERSION
    assert datetime.fromisoformat(raw["stock"]["consent_at"]).utcoffset().total_seconds() == 0
    assert "# mine" in config.read_text(encoding="utf-8")
    assert setup.current()["stock_consent"]["required"] is False
    assert setup.current()["stock_consent"]["given"] is True
    assert setup.apply("stock", {})["ok"] is True  # already given: no second ask


def test_the_old_hosted_word_is_not_a_mode(configure, proven, tmp_path):
    configure(StockBrain(label="Maker app", description="d", uses_cloud_service=True))
    setup = BrainSetup(tmp_path / "robot.toml", tmp_path / "stack")
    assert setup.apply("hosted", {})["ok"] is False
    assert not (tmp_path / "robot.toml").exists()


def test_flag_false_never_asks_and_writes_no_stock_table(configure, proven, tmp_path):
    configure(StockBrain(label="Maker app", description="d", uses_cloud_service=False))
    config = tmp_path / "robot.toml"
    setup = BrainSetup(config, tmp_path / "stack")
    assert brain_kinds.needs_consent(config) is False
    assert setup.current()["stock_consent"] == {
        "required": False,
        "given": False,
        "notice": "",
        "notice_version": brain_kinds.NOTICE_VERSION,
    }
    assert setup.apply("stock", {})["ok"] is True
    assert "stock" not in _toml(config)
    assert _toml(config)["brain_route"] == "stock"


def test_a_bumped_notice_version_asks_again(configure, proven, tmp_path, monkeypatch):
    configure(StockBrain(label="Maker app", description="d", uses_cloud_service=True))
    config = tmp_path / "robot.toml"
    setup = BrainSetup(config, tmp_path / "stack")
    assert setup.apply("stock", {"confirm_notice": True})["ok"] is True
    assert brain_kinds.needs_consent(config) is False
    monkeypatch.setattr(brain_kinds, "NOTICE_VERSION", brain_kinds.NOTICE_VERSION + 1)
    assert brain_kinds.needs_consent(config) is True
    assert setup.apply("stock", {})["needs_consent"] is True
    assert setup.apply("stock", {"confirm_notice": True})["ok"] is True
    assert _toml(config)["stock"]["notice_version"] == brain_kinds.NOTICE_VERSION


def test_record_consent_writes_the_given_time(configure, tmp_path):
    configure(StockBrain(label="Maker app", description="d", uses_cloud_service=True))
    config = tmp_path / "robot.toml"
    brain_kinds.record_consent(config, datetime.fromisoformat("2026-12-10T09:30:00+00:00"))
    assert _toml(config)["stock"] == {"consent_at": "2026-12-10T09:30:00Z", "notice_version": 1}
    assert brain_kinds.consent_state(config)["given"] is True


def test_a_broken_or_odd_record_counts_as_no_record(configure, tmp_path):
    configure(StockBrain(label="Maker app", description="d", uses_cloud_service=True))
    config = tmp_path / "robot.toml"
    config.write_text("stock = 3\n", encoding="utf-8")
    assert brain_kinds.needs_consent(config) is True
    config.write_text("[stock\n", encoding="utf-8")
    assert brain_kinds.needs_consent(config) is True
    config.write_text('[stock]\nconsent_at = "2026-12-10T09:30:00Z"\nnotice_version = true\n', encoding="utf-8")
    assert brain_kinds.needs_consent(config) is True


def test_no_stock_brain_is_unaffected_by_consent(configure, proven, tmp_path):
    configure(None)
    config = tmp_path / "robot.toml"
    setup = BrainSetup(config, tmp_path / "stack")
    assert brain_kinds.needs_consent(config) is False
    assert setup.current()["stock_consent"]["required"] is False
    assert setup.apply("stock", {"confirm_notice": True})["error"].startswith("This robot has no stock brain")
    assert "stock" not in _toml(config)


def test_cloud_is_not_a_brain_option_label(configure):
    configure(StockBrain(label="Maker app", description="d", uses_cloud_service=True))
    assert not any("cloud" in kind["label"].lower() for kind in brain_kinds.kinds())
