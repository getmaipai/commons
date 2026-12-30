"""A slow command handler must not stall the channel."""

import threading

from maipai_bot_host.link.channel import CommandChannel
from tests.test_link_channel_options import _cmd, _Ws


def test_plan_f8_heartbeats_are_answered_while_a_handler_is_still_running():
    stop, beaten, order = threading.Event(), threading.Event(), []

    class Socket(_Ws):
        def send(self, data):
            super().send(data)
            if self.sent[-1]["type"] == "heartbeat":
                beaten.set()

    def slow(payload):
        order.append(beaten.wait(2))  # like a long announce: returns only after the heartbeat went out
        return None

    ws = Socket([_cmd(kind="announce"), {"type": "heartbeat"}, _cmd(kind="announce"), _cmd(id_="2:0:abcdef:u")], stop)
    CommandChannel(
        "http://example.com", "c", connector=lambda *a, **k: ws, handlers={"announce": slow, "offer": lambda p: order.append("offer")}
    ).run(stop)
    assert order == [True, "offer"]  # run once each, in the order sent
    assert [m.get("id") for m in ws.sent if m["type"] == "ack"] == ["1:0:abcdef:u", "1:0:abcdef:u", "2:0:abcdef:u"]
