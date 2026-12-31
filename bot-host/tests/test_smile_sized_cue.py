"""Each answered smile gets a happy look of its own size."""

import random

from maipai_bot_host.presence.smile_reflex import COOLDOWN_S, SIZE_DEG, SmileReflex, sized_cue


def test_two_answered_smiles_differ_in_size_and_stay_in_the_band():
    sizes: list[float] = []
    now = [10.0]
    reflex = SmileReflex(lambda crop: True, sized_cue(sizes.append, random.Random(1)), clock=lambda: now[0])
    for _ in range(3):
        reflex.observe(object(), enabled=True)
        now[0] += 0.5
    now[0] += COOLDOWN_S
    reflex.observe(object(), enabled=True)
    low, high = SIZE_DEG
    assert len(sizes) == 2 and sizes[0] != sizes[1]
    assert all(low <= size <= high for size in sizes)
