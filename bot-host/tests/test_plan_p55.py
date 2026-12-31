"""Drives that grow while alone."""

from __future__ import annotations


class Clock:
    def __init__(self, now: float = 1000.0) -> None:
        self.now = now

    def __call__(self) -> float:
        return self.now


def test_plan_p55_drives_grow_while_alone(tmp_path):
    from maipai_bot_host.companion_state.drives import Drives

    clock, path = Clock(), tmp_path / "drives.json"
    Drives(path, clock=clock).attended()
    start = Drives(path, clock=clock).read()
    clock.now += 24 * 3600
    later = Drives(path, clock=clock).read()
    assert later["boredom"] > start["boredom"] and later["company"] > start["company"]
    assert max(later.values()) <= 1.0
    Drives(path, clock=clock).attended()
    assert Drives(path, clock=clock).read()["boredom"] == 0.0
