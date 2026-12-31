import threading

from maipai_bot_host.presence import wake_blink


class Picture:
    def __init__(self, mean):
        self._mean = mean

    def __getitem__(self, _):
        return self

    def mean(self):
        return self._mean


def test_blinks_until_the_camera_is_lit_and_settled(tmp_path):
    ask, clear = str(tmp_path / "ask"), str(tmp_path / "clear")
    waking = wake_blink.Waking(0.0, ask, clear)
    assert waking.blink(0.0) and not waking.blink(0.5) and waking.blink(1.0)
    stopping, seen = threading.Event(), []
    means = iter([None, 33, 60, 90, 92])          # no picture, black, still brightening, then settled

    def get_frame():
        seen.append(waking.done(1.0))
        mean = next(means, None)
        return None if mean is None else Picture(mean)

    threading.Timer(0.5, stopping.set).start()    # once answered, no more pictures are read
    wake_blink.watch(get_frame, stopping, 45, ask, clear, pause=0.001)
    assert waking.done(1.0)
    assert seen == [False] * 5


def test_gives_up_in_a_dark_room(tmp_path):
    waking = wake_blink.Waking(0.0, str(tmp_path / "ask"), str(tmp_path / "clear"))
    assert not waking.done(14.0) and waking.done(15.0)
