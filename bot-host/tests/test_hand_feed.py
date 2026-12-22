"""HUM-95: hand frames go out only while the setting is on, and only a wave or an open palm does anything."""

from __future__ import annotations

import http.server
import json
import threading

from maipai_bot_host.presence import hand_feed
from maipai_bot_host.presence.hand_gestures import HandGestureDetector

HAND = [[0.5, 0.9]] + [[0.3 + 0.02 * i, 0.5] for i in range(20)]


def feed(replies, on=True, eligible=True):
    sent, seen, now = [], [], [0.0]
    f = hand_feed.HandFeed(
        lambda: b"jpeg",
        lambda jpeg: sent.append(jpeg) or replies,
        seen.append,
        lambda: eligible,
        HandGestureDetector(),
        clock=lambda: now[0],
    )
    f.step(on)
    return f, sent, now, seen


def test_off_or_nobody_there_sends_nothing():
    assert feed((200, {"hands": []}), on=False)[1] == []
    assert feed((200, {"hands": []}), eligible=False)[1] == []


def test_a_refusal_stops_sending_for_a_while():
    f, sent, now, _ = feed((403, {}))
    f.step(True)
    assert len(sent) == 1
    now[0] = hand_feed.OFF_S
    f.step(True)
    assert len(sent) == 2
    f, sent, now, _ = feed((503, {"code": "not_installed"}))
    now[0] = hand_feed.OFF_S
    f.step(True)
    assert len(sent) == 1


def test_the_hubs_reply_shape_is_what_the_shared_detector_takes():
    f, sent, now, _ = feed((200, {"hands": [{"points": HAND, "score": 0.9}]}))
    for _ in range(12):
        now[0] += 0.25
        f.step(True)
    assert len(sent) == 13


def test_an_open_palm_held_still_reaches_the_body_as_open_palm():
    palm = [[0.5, 0.9]] + [[0.5, 0.8], [0.45, 0.7], [0.42, 0.6], [0.40, 0.5]]
    for x in (0.46, 0.50, 0.54, 0.58):
        palm += [[x, 0.7], [x, 0.6], [x, 0.5], [x, 0.4]]
    f, _, now, seen = feed((200, {"hands": [{"points": palm}]}))
    for _ in range(8):
        now[0] += 0.25
        f.step(True)
    assert seen == ["open_palm"]


def test_post_hands_sends_the_frame_with_the_session_and_reads_the_answer():
    got = {}

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_POST(self):
            got.update(path=self.path, cookie=self.headers["Cookie"], kind=self.headers["Content-Type"])
            got["body"] = self.rfile.read(int(self.headers["Content-Length"]))
            payload = json.dumps({"hands": []}).encode()
            self.send_response(200)
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

        def log_message(self, *args):
            pass

    server = http.server.HTTPServer(("127.0.0.1", 0), Handler)
    thread = threading.Thread(target=server.handle_request, daemon=True)
    thread.start()
    try:
        status, body = hand_feed.post_hands(f"http://127.0.0.1:{server.server_port}/", "session=abc", b"jpeg-bytes")
    finally:
        thread.join(5)
        server.server_close()
    assert (status, body) == (200, {"hands": []})
    assert got == {"path": "/api/devices/me/hands", "cookie": "session=abc", "kind": "image/jpeg", "body": b"jpeg-bytes"}
    assert hand_feed.post_hands("http://127.0.0.1:9", "session=abc", b"x")[0] == 0
