"""After a thing bores the robot, its neighbors are left alone for a minute."""

import random

from maipai_bot_host.presence.gaze_interest import IGNORE_ZONE_S, GazeChooser, SceneObject


def test_plan_p79_a_nearby_target_is_ignored_after_boredom():
    chooser = GazeChooser(rng=random.Random(1), enabled=lambda: True)

    def at(now, *things):
        return chooser.step(now, [SceneObject(id=i, kind="item", bearing_rad=b, seen_at=now) for i, b in things])

    assert at(0.0, ("cup", 0.5)).target_id == "cup"
    at(200.0, ("cup", 0.5))  # the look ran out
    assert at(201.0, ("spoon", 0.6)).target_id != "spoon"
    assert at(202.0, ("lamp", -0.8)).target_id == "lamp"
    assert at(201.0 + IGNORE_ZONE_S + 200.0, ("spoon", 0.6)).target_id == "spoon"
