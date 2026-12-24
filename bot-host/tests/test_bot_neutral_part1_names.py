"""The part 1 shared modules name no bot."""

import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1] / "src" / "maipai_bot_host"
FILES = ["speech/offline_rules.py", "presence/face_hold.py", "speech/volume_setting.py", "presence/battery_lines.py"]


def test_no_bot_name_in_the_new_files():
    for f in FILES:
        text = (ROOT / f).read_text().lower()
        assert "reachy" not in text and "stackchan" not in text, f
