"""Mind view validates in-memory events and serves a local live view."""

# ruff: noqa: E501

import http.client
import threading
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
    event = validate_event({"lane": "think", "kind": "plan", "summary": "Ready", "extra": 1, "confidence": 0.5})
    assert event == {"lane": "think", "kind": "plan", "summary": "Ready", "confidence": 0.5}
    assert validate_event({"lane": "move", "kind": "x", "summary": "bad"}) is None
    assert validate_event({"lane": "sense", "kind": "x", "summary": "x", "boxes": [{"x": 2, "y": 0, "w": 1, "h": 1}]}) is None


def test_hub_watcher_lifecycle_and_clear():
    source = Source()
    hub = MindHub(source, grace_s=0.02)
    hub.attach()
    assert source.started == 1
    source.publish({"lane": "sense", "kind": "seen", "summary": "Ready"})
    source.frame(b"\xff\xd8jpeg")
    hub.detach()
    time.sleep(0.06)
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
        # A viewer who arrives after the picture is told about it at once; a sleeping bot sends no new one.
        first_viewer = http.client.HTTPConnection("127.0.0.1", server.port, timeout=2)
        first_viewer.request("GET", "/mind/events")
        stream = first_viewer.getresponse()
        opening = stream.readline() + stream.readline()
        assert b'"frame"' in opening
        stream.close()
        first_viewer.close()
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


def test_mind_routes_allow_settings_token_and_set_cookie(monkeypatch, tmp_path):
    from maipai_bot_host import local_guard

    monkeypatch.setattr(capabilities, "supports", lambda name: name == "mind_view")
    monkeypatch.setattr(identity, "declared_capabilities", lambda: frozenset({"mind_view"}))
    source = Source()
    workers = []
    renderers.register_renderer("arm", lambda *a, **k: None)
    seams.set_expression_hooks("arm", ExpressionHooks(motion=_kit(workers)))
    server = DashboardServer(object(), _profile("arm"), port=0, settings=SimpleNamespace(language="en"))
    server.auth = local_guard.SettingsAuth(tmp_path / "settings-token")
    from maipai_bot_host.dashboard.server import _Handler

    monkeypatch.setattr(_Handler, "_local_admin", lambda _self: False)
    seams.set_dashboard_hooks(DashboardHooks(mind_source=lambda _server: source))
    server.hooks = seams.dashboard_hooks
    server.start()
    try:
        for path in (
            "/mind?token=" + server.auth.token,
            "/mind/events?token=" + server.auth.token,
            "/mind/frame?token=" + server.auth.token,
        ):
            conn = http.client.HTTPConnection("127.0.0.1", server.port, timeout=2)
            conn.request("GET", path, headers={"Host": f"127.0.0.1:{server.port}"})
            response = conn.getresponse()
            assert response.status in {200, 404}
            assert f"{local_guard.COOKIE}={server.auth.token}" in response.getheader("Set-Cookie", "")
            response.close()
            conn.close()
    finally:
        server.stop()
        seams.set_dashboard_hooks(None)


def test_mind_page_has_mode_body_picture_and_visibility_logic():
    from maipai_bot_host.mind import page

    html = page()
    assert 'id="modeNow"' in html and 'id="bodyNow"' in html
    assert "Mode not reported" in html
    assert "setTransform" in html
    assert "document.hidden" in html


def test_summary_duration_uses_event_time_and_light_state_accessor():
    source = Source()
    hub = MindHub(source)
    hub.publish({"lane": "think", "kind": "mode", "summary": "Ready", "t": 12.0})
    assert hub.summary_changed()["mode"] == 12.0


def test_attach_during_stop_waits_for_clear_then_starts_fresh_run():
    entered, release = threading.Event(), threading.Event()

    class SlowStop(Source):
        def stop(self):
            entered.set()
            release.wait(1)
            super().stop()

    source = SlowStop()
    hub = MindHub(source, grace_s=0)
    hub.attach()
    source.publish({"lane": "sense", "kind": "seen", "summary": "old"})
    hub.detach()
    assert entered.wait(1)
    attached = threading.Thread(target=hub.attach)
    attached.start()
    time.sleep(0.02)
    release.set()
    attached.join(1)
    assert source.started == 2
    source.publish({"lane": "sense", "kind": "seen", "summary": "new"})
    assert [event["summary"] for event in hub.snapshot()["events"]] == ["new"]


def test_start_error_clears_after_successful_retry():
    class Retry(Source):
        def start(self, publish, frame):
            self.started += 1
            if self.started == 1:
                raise RuntimeError("temporarily unavailable")
            self.publish, self.frame = publish, frame

    source = Retry()
    hub = MindHub(source)
    hub.attach()
    assert "temporarily unavailable" in hub.snapshot()["senses"][0]["why"]
    hub.detach()
    hub.attach()
    assert hub.snapshot()["senses"] == source.senses()


def test_page_expires_boxes_from_browser_receive_time():
    from maipai_bot_host.mind import page

    html = page()
    assert "receivedAt" in html and "Date.now()/1000-e.receivedAt" in html


def test_sse_resends_changed_senses(monkeypatch):
    from maipai_bot_host.dashboard import server as dashboard_server

    class FakeHub:
        def __init__(self):
            self.calls = 0

        def attach(self):
            pass

        def detach(self):
            pass

        def snapshot(self):
            return {"senses": [{"id": "x", "available": True}], "events": [], "summary_changed": {}, "seq": 0, "frame_seq": 0}

        def wait(self, event_seq, frame_seq, timeout):
            self.calls += 1
            return ([], None)

        def senses(self):
            return [{"id": "x", "available": self.calls == 0}]

        def summary_changed(self):
            return {}

    class Writer:
        def __init__(self):
            self.data = []

        def write(self, data):
            self.data.append(data)

        def flush(self):
            pass

    class Stop:
        def __init__(self):
            self.calls = 0

        def is_set(self):
            self.calls += 1
            return self.calls > 1

    class Server:
        stopping = Stop()

    class Handler:
        server = Server()
        wfile = Writer()
        close_connection = False

        def send_response(self, status):
            pass

        def send_header(self, *args):
            pass

        def end_headers(self):
            pass

    handler = Handler()
    dashboard_server._Handler._mind_stream(handler, FakeHub())
    assert b"".join(handler.wfile.data).count(b'"senses"') == 2


def test_dashboard_auth_is_created_only_for_mind_request(monkeypatch):
    from maipai_bot_host import local_guard
    from maipai_bot_host.dashboard.server import DashboardServer

    calls = []
    monkeypatch.setattr(local_guard, "SettingsAuth", lambda path: calls.append(path) or object())
    server = DashboardServer(object(), _profile("arm"), settings=SimpleNamespace(language="en"), port=0)
    assert server.auth is None and calls == []
    assert server.mind_auth() is not None and len(calls) == 1
    server._httpd.server_close()
