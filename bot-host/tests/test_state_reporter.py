from __future__ import annotations

import threading
import time
from unittest.mock import Mock

import requests

from maipai_bot_host.link.state import StateReporter


class _Response:
    def __init__(self, status_code=204):
        self.status_code = status_code


def _reporter(session, snapshot, *, interval_s=15.0, stop_event=None):
    return StateReporter(
        lambda: ("cookie-value", "https://hub.example.test"),
        stop_event or threading.Event(),
        snapshot,
        threading.Event(),
        interval_s=interval_s,
        session=session,
    )


def test_successful_report_sends_frame_and_cookie_header():
    session = Mock(spec=requests.Session)
    session.put.return_value = _Response()
    frame = {"activity": "idle", "muted": False, "tracking": False}
    reporter = _reporter(session, lambda: frame)

    thread = threading.Thread(target=reporter.run, daemon=True)
    thread.start()
    deadline = time.monotonic() + 1
    while not session.put.called and time.monotonic() < deadline:
        time.sleep(0.005)
    reporter._stop_event.set()
    thread.join(timeout=0.5)

    session.put.assert_called_once_with(
        "https://hub.example.test/api/devices/me/state",
        json=frame,
        headers={"Cookie": "session=cookie-value"},
        timeout=5.0,
    )
    assert not thread.is_alive()


def test_change_event_sends_another_frame():
    session = Mock(spec=requests.Session)
    session.put.return_value = _Response()
    frame = {"activity": "idle", "muted": False, "tracking": False}
    reporter = _reporter(session, lambda: frame)
    thread = threading.Thread(target=reporter.run, daemon=True)
    thread.start()
    deadline = time.monotonic() + 1
    while session.put.call_count < 1 and time.monotonic() < deadline:
        time.sleep(0.005)
    frame["activity"] = "listening"
    reporter._on_change.set()
    deadline = time.monotonic() + 1
    while session.put.call_count < 2 and time.monotonic() < deadline:
        time.sleep(0.005)
    reporter._stop_event.set()
    thread.join(timeout=0.5)
    assert session.put.call_count == 2
    assert session.put.call_args_list[1].kwargs["json"]["activity"] == "listening"


def test_heartbeat_sends_after_short_interval():
    session = Mock(spec=requests.Session)
    session.put.return_value = _Response()
    reporter = _reporter(session, lambda: {"activity": "idle"}, interval_s=0.03)
    thread = threading.Thread(target=reporter.run, daemon=True)
    thread.start()
    deadline = time.monotonic() + 1
    while session.put.call_count < 2 and time.monotonic() < deadline:
        time.sleep(0.005)
    reporter._stop_event.set()
    thread.join(timeout=0.5)
    assert session.put.call_count >= 2


def test_connection_failure_logs_and_waits_for_next_wake(caplog):
    session = Mock(spec=requests.Session)
    session.put.side_effect = requests.RequestException("offline")
    stop_event = threading.Event()
    reporter = _reporter(session, lambda: {"activity": "starting"}, stop_event=stop_event)
    with caplog.at_level("WARNING", logger="maipai_bot_host.link.state"):
        thread = threading.Thread(target=reporter.run, daemon=True)
        thread.start()
        deadline = time.monotonic() + 1
        while not session.put.called and time.monotonic() < deadline:
            time.sleep(0.005)
        stop_event.set()
        thread.join(timeout=0.5)
    session.put.assert_called_once()
    assert not thread.is_alive()
    assert "could not tell MaiPai Home how the robot is (offline); check that Home is on" in caplog.text
    assert "Traceback" not in caplog.text  # one plain line saying what went wrong and what to do


def test_pre_set_stop_event_returns_without_sending():
    session = Mock(spec=requests.Session)
    reporter = _reporter(session, lambda: {})
    reporter._stop_event.set()
    reporter.run()
    session.put.assert_not_called()


def test_a_bot_with_no_http_package_sends_through_its_own_put_and_signs_in_again_on_401():
    import io
    import json
    import urllib.error

    from maipai_bot_host.link.state import StateReporter, send_frame

    sent, said, auth = [], [], []

    def put(body):
        sent.append(json.loads(body))
        if len(sent) == 1:
            raise urllib.error.HTTPError("u", 401, "no", {}, io.BytesIO())

    stop = threading.Event()
    wake = threading.Event()
    reporter = StateReporter(
        lambda: ("", ""),
        stop,
        lambda: {"activity": "idle"},
        wake,
        interval_s=0.01,
        put=put,
        on_auth_failure=lambda: auth.append(1),
        log=said.append,
    )
    thread = threading.Thread(target=reporter.run, daemon=True)
    thread.start()
    deadline = time.monotonic() + 2
    while len(sent) < 2 and time.monotonic() < deadline:
        time.sleep(0.005)
    stop.set()
    thread.join(timeout=1)
    assert len(sent) >= 2 and auth == [1] and len(said) == 1 and "check that Home is on" in said[0]
    older = []

    def put_old(body):
        older.append(json.loads(body))
        if "power" in older[-1]:
            raise urllib.error.HTTPError("u", 400, "bad", {}, io.BytesIO())

    send_frame({"activity": "idle", "power": {"state": "battery"}}, put_old)
    assert len(older) == 2 and "power" not in older[1]
