"""The computer's own numbers: what it does not offer is left out."""

from maipai_bot_host.system_reading import System


def test_the_system_reader_leaves_out_what_the_computer_does_not_offer(tmp_path):
    temp = tmp_path / "temp"
    temp.write_text("61500\n")
    got = System(temp=str(temp), meminfo=str(tmp_path / "none"), stat=str(tmp_path / "none"), disk=str(tmp_path)).read()
    assert got["cpu_temp"] == 61.5 and "memory" not in got and "cpu" not in got and 0 <= got["disk"] <= 100
