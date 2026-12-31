"""Bond per person."""

from __future__ import annotations

import pytest


def test_plan_p54_bond_per_person_gains_shrink_and_persist(tmp_path):
    from maipai_bot_host.companion_state.bond import Bond

    path = tmp_path / "bond.json"
    bond = Bond(path)
    scores = [bond.gain("oliver") for _ in range(5)]
    steps = [b - a for a, b in zip([0.0, *scores], scores, strict=False)]
    assert all(later < earlier for earlier, later in zip(steps, steps[1:], strict=False))
    assert scores[-1] < 1.0
    assert Bond(path).score("oliver") == pytest.approx(scores[-1])
    assert Bond(path).score("nova") == 0.0
