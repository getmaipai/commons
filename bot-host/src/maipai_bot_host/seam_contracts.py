"""Contract checks a bot runs against its own implementation of a shared seam (capability).

Each ``check_*`` takes the bot's implementation (or a factory for it) and raises ``AssertionError`` naming what is wrong. A bot's test
calls them next to its own tests, so a bot that declares the capability proves it implements the seam the shared policy drives.
Capabilities: speaker_lease, wake_bearing, humane_motion, idle_gaze, ambient_light.
"""

from __future__ import annotations

import os
import tempfile


def check_speaker_lease(make_speaker):
    """make_speaker(path) -> a Speaker (or subclass) using that lease file. Checks the priority order every bot shares."""
    from maipai_bot_host.speech import speaker_lease as sl

    with tempfile.TemporaryDirectory() as tmp:
        sp = make_speaker(os.path.join(tmp, "lease.json"))
        other = sp.claim(sl.OTHER, 5, "cue")
        assert other is not None, "a free speaker is given to a cue"
        assert sp.claim(sl.OTHER, 5, "cue2") is None, "a sound of equal priority is dropped, never mixed"
        home = None
        other.release()
        home = sp.claim(sl.HOME, 5, "home")
        assert home is not None and sp.claim(sl.OTHER, 5, "cue") is None, "a cue never takes the speaker from Home"
        cut = sp.claim(sl.CUT_IN, 5, "carry", take=True)
        assert cut is not None and not home.valid(), "a carry line cuts in over Home speech"
        cut.release()
        safety = sp.claim(sl.SAFETY, 5, "help")
        assert safety is not None
        assert sp.claim(sl.CUT_IN, 5, "carry", take=True) is None, "nothing takes the speaker from a safety line"
        safety.release()
        assert not sp.busy(), "a released lease frees the speaker"


def check_wake_bearing(seam):
    got = seam.read_doa()
    assert got is None or (isinstance(got, dict) and isinstance(got.get("angle"), (int, float))), (
        "read_doa() returns None or a dict with a numeric 'angle' in radians"
    )
    assert isinstance(seam.head_yaw(), (int, float)), "head_yaw() returns radians"


def check_humane_motion(seam):
    from maipai_bot_host.expression import humane_move as hm

    turn = hm.Turn(0.0, 30.0, 0.0, 5.0, 0.0, 20.0)
    t = [0.0]
    hm.play(seam, turn, lambda: t[0], lambda s: t.__setitem__(0, t[0] + s), step_s=0.05)  # raises when goto rejects a pose


def check_idle_gaze(seam):
    from maipai_bot_host.presence import idle_gaze

    class Always:
        def due(self, now, rest_yaw):
            return ("about", 10.0, 2.0)

    assert idle_gaze.tick(Always(), seam, 0.0, 0.0) == ("about", 10.0, 2.0), "tick hands the look to the seam"


def check_ambient_light(seam):
    from maipai_bot_host.presence import ambient_light

    got = seam.read_exposure()
    ok = got is None or (len(got) == 2 and all(isinstance(v, (int, float)) for v in got))
    assert ok, "read_exposure() returns None or (exposure, gain_code)"
    level, _ev = ambient_light.room_level(seam)
    assert level is None or 0.0 < level <= 1.0 + 1e-9, "room_level is a scale from above 0 to 1"
