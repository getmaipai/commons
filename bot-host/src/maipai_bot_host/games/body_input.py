"""The body as a game controller: sensor readings in, the game's next line out.

A game takes ``feed(roll, left_antenna, right_antenna)``. This turns the seam's own readings into those numbers: head roll
from the observed head pose, and each antenna's distance from where it was told to be.
"""

from __future__ import annotations

from typing import Protocol

from maipai_bot_host.hal.seam import AntennaPositions, HeadPose


class BodyGame(Protocol):
    def feed(self, roll: float = 0.0, left_antenna: float = 0.0, right_antenna: float = 0.0) -> str | None: ...


def feed_body(game: BodyGame, head: HeadPose | None, commanded: AntennaPositions | None, present: AntennaPositions | None) -> str | None:
    """One reading of the body. A part that could not be read counts as at rest."""
    moved = commanded is not None and present is not None
    return game.feed(
        roll=head.roll if head is not None else 0.0,
        left_antenna=present.left - commanded.left if moved else 0.0,
        right_antenna=present.right - commanded.right if moved else 0.0,
    )
