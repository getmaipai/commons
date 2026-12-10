"""The brain kinds: Home, Own and Local Mini always; ``stock`` only when the identity declares a StockBrain."""

import pytest

from maipai_bot_host import brain_kinds, identity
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


def test_controller_exposes_stock_and_keeps_the_hosted_route(configure, tmp_path):
    configure(StockBrain(label="Cloud", description="d", uses_cloud_service=True))
    setup = BrainSetup(tmp_path / "robot.toml", tmp_path / "stack")
    view = setup.current()
    assert [k["id"] for k in view["kinds"]] == ["home", "own", "local", "stock"]
    assert view["stock_selected"] is False
    # the route logic is the old hosted route: refused while it is unproven
    assert setup.apply("stock", {}) == setup.apply("hosted", {})
    assert setup.apply("stock", {})["ok"] is False
    configure(None)
    assert setup.apply("stock", {})["error"].startswith("This robot has no stock brain")
    assert "stock" not in [k["id"] for k in setup.current()["kinds"]]
