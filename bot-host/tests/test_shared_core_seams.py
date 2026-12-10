"""The seams and small changes made when the identical core packages moved here from the bots."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

import numpy as np
import pytest

from maipai_bot_host import identity, seams


def test_link_package_exports_load_on_first_use():
    code = (
        "import sys, maipai_bot_host.link as link\n"
        "assert 'maipai_bot_host.link.client' not in sys.modules\n"
        "assert link.PairingStore.__name__ == 'PairingStore'\n"
        "assert 'maipai_bot_host.link.client' not in sys.modules\n"
        "assert link.HubLinkClient.__name__ == 'HubLinkClient'\n"
    )
    done = subprocess.run(
        [sys.executable, "-c", code], capture_output=True, text=True, env={"MAIPAI_SPEC_DIR": str(Path(__file__).parents[2] / "spec")}
    )
    assert done.returncode == 0, done.stderr
    from maipai_bot_host import link

    with pytest.raises(AttributeError):
        link.NoSuchName  # noqa: B018


def test_packaged_robot_assets_seam_is_a_path_or_none():
    saved = seams.packaged_robot_assets
    try:
        seams.set_packaged_robot_assets("/tmp/robot-assets.json")
        assert seams.packaged_robot_assets == Path("/tmp/robot-assets.json")
        seams.set_packaged_robot_assets(None)
        assert seams.packaged_robot_assets is None
    finally:
        seams.packaged_robot_assets = saved


def test_link_lifecycle_label_defaults_to_the_bot_name():
    from maipai_bot_host.link.lifecycle import LinkLifecycle

    saved = identity._current
    try:
        identity.configure(identity.BotIdentity(command="bot", api_prefix="/api/bot", settings_port_env="BOT_PORT", product_name="Bot One"))
        assert LinkLifecycle(None, None, discover=lambda: None)._label == "Bot One"  # type: ignore[arg-type]
        assert LinkLifecycle(None, None, discover=lambda: None, label="Kitchen")._label == "Kitchen"  # type: ignore[arg-type]
    finally:
        identity._current = saved


def test_recognize_face_takes_any_detector_with_a_detect_method():
    from maipai_bot_host.vision.gallery import FaceVerdict
    from maipai_bot_host.vision.recognize import recognize_face

    class NoFace:
        def detect(self, frame):
            return []

    assert recognize_face(np.zeros((4, 4, 3), np.uint8), detector=NoFace(), embedder=None, gallery=None) is None  # type: ignore[arg-type]
    assert FaceVerdict.__name__ == "FaceVerdict"


def test_selftest_prog_name_can_be_set_by_the_bot(capsys):
    from maipai_bot_host.selftest.__main__ import main

    with pytest.raises(SystemExit):
        main(["--help"], prog="python -m somebot.selftest")
    assert "python -m somebot.selftest" in capsys.readouterr().out
