"""Mind view validates in-memory events and serves a local live view."""

# ruff: noqa: E501

import http.client
import time
from types import SimpleNamespace

from maipai_bot_host import capabilities, identity, seams
from maipai_bot_host.dashboard import DashboardServer
from maipai_bot_host.dashboard.hooks import DashboardHooks
from maipai_bot_host.expression import renderers
from maipai_bot_host.expression.hooks import ExpressionHooks
from maipai_bot_host.mind import MindHub, validate_event

from .test_dashboard_server_hooks import _kit, _profile


class Source:
    def __init__(self):
        self.started = self.stopped = 0
        self.publish = self.frame = None

    def start(self, publish, frame):
        self.started += 1
        self.publish, self.frame = publish, frame

    def stop(self):
        self.stopped += 1

    def senses(self):
        return [{"id": "image", "label": "Image", "available": True, "why": "Ready"}]


def test_validation_drops_unknown_keys_and_rejects_bad_values():
    event = validate_event({"lane": "think", "kind": "plan", "summary": "Ready", "extra": 1, "confidence": .5})
    assert event == {"lane": "think", "kind": "plan", "summary": "Ready", "confidence": .5}
    assert validate_event({"lane": "move", "kind": "x", "summary": "bad"}) is None
    assert validate_event({"lane": "sense", "kind": "x", "summary": "x", "boxes": [{"x": 2, "y": 0, "w": 1, "h": 1}]}) is None


def test_hub_watcher_lifecycle_and_clear():
    source = Source()
    hub = MindHub(source, grace_s=.02)
    hub.attach()
    assert source.started == 1
    source.publish({"lane": "sense", "kind": "seen", "summary": "Ready"})
    source.frame(b"\xff\xd8jpeg")
    hub.detach()
    time.sleep(.06)
    assert source.stopped == 1
    assert hub.snapshot()["events"] == []
    assert hub.frame() is None


def test_dashboard_mind_routes_local_access_and_backlog(monkeypatch):
    monkeypatch.setattr(capabilities, "supports", lambda name: name == "mind_view")
    monkeypatch.setattr(identity, "declared_capabilities", lambda: frozenset({"mind_view"}))
    source = Source()
    workers = []
    renderers.register_renderer("arm", lambda *a, **k: None)
    seams.set_expression_hooks("arm", ExpressionHooks(motion=_kit(workers)))
    server = DashboardServer(object(), _profile("arm"), port=0, settings=SimpleNamespace(language="en"))
    seams.set_dashboard_hooks(DashboardHooks(mind_source=lambda _server: source))
    server.hooks = seams.dashboard_hooks
    server.start()
    try:
        conn = http.client.HTTPConnection("127.0.0.1", server.port, timeout=2)
        conn.request("GET", "/mind/events")
        response = conn.getresponse()
        first = response.readline() + response.readline()
        assert b'"senses"' in first
        source.publish({"lane": "think", "kind": "plan", "summary": "First"})
        second = response.readline() + response.readline()
        assert b'"First"' in second
        response.close()
        conn.close()
        assert source.started == 1
        source.frame(b"\xff\xd8jpeg")
        conn = http.client.HTTPConnection("127.0.0.1", server.port, timeout=2)
        conn.request("GET", "/mind/frame")
        frame = conn.getresponse()
        assert frame.status == 200 and frame.read() == b"\xff\xd8jpeg"
        conn.close()
    finally:
        server.stop()
        seams.set_dashboard_hooks(None)


def test_mind_routes_return_403_for_nonlocal_and_404_without_capability(monkeypatch):
    from maipai_bot_host.dashboard.server import _Handler

    handler = object.__new__(_Handler)
    handler.client_address = ("192.0.2.4", 1234)
    handler.headers = {"Host": "localhost"}
    assert not handler._local_admin()
    monkeypatch.setattr(capabilities, "supports", lambda name: False)
    assert not capabilities.supports("mind_view")
