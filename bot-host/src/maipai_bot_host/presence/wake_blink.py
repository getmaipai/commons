"""Blink while waking until the camera sees clearly.

Two processes on a bot: the one that owns the eyes asks, the one that owns the camera answers, through two small files.
The bot passes the two paths."""
import os
import time

BLINK_S = 0.9          # one blink this often while waiting
GIVE_UP_S = 15.0       # a dark room or no camera: stop blinking anyway
SETTLED = 6.0          # two pictures this close in mean brightness: the exposure has settled


def _read(path):
    try:
        with open(path) as f:
            return f.read()
    except OSError:
        return ""


def _write(path, text):
    try:
        with open(path + ".new", "w") as f:
            f.write(text)
        os.replace(path + ".new", path)
    except OSError:
        pass                                     # the blinking then stops at GIVE_UP_S


class Waking:
    """The eyes' side: one for each wake."""

    def __init__(self, now, ask, clear):
        self.token = f"{os.getpid()} {time.monotonic_ns()}"
        self.clear = clear
        self.until, self.next_blink = now + GIVE_UP_S, now
        _write(ask, self.token)

    def done(self, now):
        return now >= self.until or _read(self.clear) == self.token

    def blink(self, now):
        """True when a blink is due."""
        if now < self.next_blink:
            return False
        self.next_blink = now + BLINK_S
        return True


def watch(get_frame, stopping, dark_mean, ask, clear, pause=0.3):
    """The camera's side: answer each ask once a picture is lit and no longer changing. `get_frame` gives an image array or None."""
    answered, last = "", None
    while not stopping.wait(pause):
        token = _read(ask)
        if not token or token == answered:
            last = None
            continue
        try:
            frame = get_frame()
            mean = None if frame is None else float(frame[::8, ::8].mean())
        except Exception:
            mean = None
        if mean is None or mean < dark_mean:
            last = None
            continue
        if last is not None and abs(mean - last) <= SETTLED:
            _write(clear, token)
            answered = token
        last = mean
