"""The owner's volume: clamped to 20..100 in steps of 5 and stored in the settings file, keeping the other lines."""

from maipai_bot_host.speech.volume_setting import clamp_level, store


def test_clamp_steps_and_limits():
    assert clamp_level(63) == 65
    assert clamp_level(5) == 20
    assert clamp_level(500) == 100


def test_not_a_number_is_none():
    assert clamp_level(True) is None
    assert clamp_level("60") is None


def test_store_keeps_other_lines_and_replaces_the_key(tmp_path):
    p = tmp_path / "agent.env"
    p.write_text("A=1\nAGENT_VOLUME=40\nB=2\n")
    assert store(str(p), 60) is True
    assert p.read_text() == "A=1\nAGENT_VOLUME=60\nB=2\n"
    assert store(str(p), 70, key="OTHER_VOLUME") is True
    assert "OTHER_VOLUME=70" in p.read_text()


def test_store_reports_false_when_it_cannot_write(tmp_path):
    assert store(str(tmp_path / "no" / "such" / "agent.env"), 60) is False
