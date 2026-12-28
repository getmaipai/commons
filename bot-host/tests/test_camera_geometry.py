from __future__ import annotations

import math
from types import SimpleNamespace

from maipai_bot_host import identity
from maipai_bot_host.aim import AimLimits, bot_geometry_hello
from maipai_bot_host.camera import DEFAULT_HFOV_DEG, hfov_deg
from maipai_bot_host.presence.look_feed import LookFeed
from maipai_bot_host.presence.shared_look_runner import head_turn
from maipai_bot_host.vision.head_pose import head_pose
from maipai_bot_host.vision.landmarks import FiveLandmarks
from maipai_bot_host.vision.watch import VisionWatch


def test_declared_hfov_drives_geometry_look_and_head_pose(monkeypatch):
    monkeypatch.setattr(identity, "_current", None)
    identity.configure(identity.BotIdentity(command="bot", api_prefix="/api/bot", settings_port_env="BOT_PORT", hfov_deg=75.0))
    try:
        assert hfov_deg() == 75.0
        geometry = bot_geometry_hello(58.0, AimLimits(-60, 60, -30, 30, 90))["geometry"]
        assert geometry["hfov_deg"] == 75.0

        face = SimpleNamespace(bbox=(270.0, 100.0, 100.0, 100.0), left_eye=(345.0, 130.0), right_eye=(295.0, 130.0), nose=(320.0, 155.0))
        assert head_turn(face, 640)[1] == math.atan((320.0 - 320.0) / ((320.0 / 2) / math.tan(math.radians(75.0) / 2)))

        feed = LookFeed()
        look = feed.from_look(1.0, head_yaw=0.0, objects=[{"label": "cat", "box": [0.65, 0.4, 0.2, 0.2]}])[0]
        assert math.isclose(look.bearing_rad, -0.25 * math.radians(75.0))

        landmarks = FiveLandmarks((200, 60, 100, 120), (220, 90), (280, 90), (250, 115), (225, 150), (275, 150))
        expected = head_pose(landmarks, 320, 240, 75.0)
        watch = VisionWatch(SimpleNamespace(), SimpleNamespace(), object(), object(), device_level="presence")
        watch._update_tracks([landmarks], 1.0)
        assert watch._tracks[0].pose == (expected.yaw_deg, expected.pitch_deg)
    finally:
        monkeypatch.setattr(identity, "_current", None)


def test_undeclared_hfov_keeps_historical_default(monkeypatch):
    monkeypatch.setattr(identity, "_current", None)
    identity.configure(identity.BotIdentity(command="bot", api_prefix="/api/bot", settings_port_env="BOT_PORT"))
    try:
        assert hfov_deg() == DEFAULT_HFOV_DEG == 68.75
        assert bot_geometry_hello(58.0, AimLimits(-60, 60, -30, 30, 90))["geometry"]["hfov_deg"] == 68.75
    finally:
        monkeypatch.setattr(identity, "_current", None)
