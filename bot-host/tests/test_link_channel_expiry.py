"""Expired commands must not dispatch a side effect."""

import pytest

from tests.test_link_channel_options import _cmd, _run


@pytest.mark.parametrize("default", [False, True])
@pytest.mark.parametrize("expires", ["2026-12-30T00:00:00Z", "2026-12-30T00:02:00+00:00"])
def test_plan_f6_expired_command_is_acknowledged_without_running(default, expires):
    called = []
    options = {"default_handler": lambda k, p: called.append(p)} if default else {"handlers": {"announce": called.append}}
    command = {**_cmd(kind="announce"), "expires_at": expires}
    ws, _ = _run([command, command], wall_clock=lambda: 1798588920, **options)
    assert called == []
    assert ws.sent == [{"type": "ack", "id": command["id"], "result": "expired"}] * 2


@pytest.mark.parametrize("expiry", [None, "2026-12-30T00:03:00Z"])
def test_plan_f6_live_and_legacy_commands_still_run(expiry):
    called = []
    command = _cmd(kind="announce")
    if expiry:
        command["expires_at"] = expiry
    ws, _ = _run([command], wall_clock=lambda: 1798588920, handlers={"announce": called.append})
    assert called == [{}]
    assert ws.sent == [{"type": "ack", "id": command["id"]}]


@pytest.mark.parametrize("frame", ["heartbeat", "heartbeat_ack"])
def test_plan_f6_the_hub_clock_wins_over_a_wrong_robot_clock(frame):
    called = []
    live = {**_cmd(kind="announce"), "expires_at": "2026-12-30T00:03:00Z"}
    old = {**_cmd(kind="announce", id_="2:0:abcdef:u"), "expires_at": "2026-12-30T00:00:00Z"}
    beat = {"type": frame, "hub_time": "2026-12-30T00:02:00Z"}
    _run([beat, live, old], wall_clock=lambda: 4_000_000_000, handlers={"announce": called.append})
    assert called == [{}]
