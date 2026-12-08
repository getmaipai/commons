import pytest

from maipai_bot_host import child_gate, identity, part_labels
from maipai_bot_host.supervisor import Supervisor, Worker


@pytest.fixture(autouse=True)
def _identity():
    identity.configure(identity.BotIdentity(command="demo", api_prefix="/api/demo", settings_port_env="MAIPAI_DEMO_SETTINGS_PORT"))
    yield


def test_unset_identity_says_what_to_do(monkeypatch):
    monkeypatch.setattr(identity, "_current", None)
    with pytest.raises(RuntimeError, match="configure"):
        identity.current()


def test_advice_uses_the_bots_command():
    advice = part_labels.part_for("voice server").advice
    assert "`demo service stop`" in advice
    assert "{command}" not in advice


def test_a_bot_can_add_its_own_part_rows():
    identity.configure(
        identity.BotIdentity(
            command="demo",
            api_prefix="/api/demo",
            settings_port_env="X",
            extra_parts={"demo-heal": ("the demo repair check", "repair")},
        )
    )
    assert part_labels.part_for("demo-heal").short == "repair"
    assert part_labels.part_for("nobody-knows-this").short == "a part"


def test_watchdog_thread_carries_the_bots_command():
    sup = Supervisor()
    sup.start(interval=0.05)
    try:
        assert sup._thread is not None and sup._thread.name == "demo-watchdog"
    finally:
        sup.stop()


def test_supervisor_marks_a_crashing_worker_restarting():
    clock = [0.0]
    sup = Supervisor(clock=lambda: clock[0], wall=lambda: clock[0])

    def boom():
        raise RuntimeError("no")

    sup.add(Worker(name="voice server", start=boom))
    assert sup.report()[0]["state"] in ("restarting", "failed")


def test_child_gate_expires_and_clears():
    child_gate.note("d1", True, seconds=5)
    assert child_gate.present_for("d1") and child_gate.any_present()
    child_gate.note("d1", False)
    assert not child_gate.present_for("d1")
