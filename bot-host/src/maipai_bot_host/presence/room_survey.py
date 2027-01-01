"""The room survey: a few natural glances, one picture per look, sent to MaiPai Home's place memory.

Bot-neutral: the plan, the look-by-look loop and the trigger (after a carry that settled, and now and then while idle)
are here; a body supplies ``move``, ``grab``, ``held``, ``heard`` and ``called``. ``post_frame`` and ``finish_survey`` talk to
Home's two routes (``/api/devices/me/survey/<id>/frame`` and ``/finish``). Moved in from the first bot that ran it.

The two calls go out through ``session`` (anything with a ``requests``-shaped ``post``): ``requests`` itself by default, or
``link.plain_session.PlainSession`` for a body that has only the standard library; ``requests`` is not imported until it is
used. ``cookie_line`` is a whole ``name=value`` sign-in cookie (a body that redeemed its own); ``origin`` adds the ``Origin``
header Home's cross-site check reads.
"""

from __future__ import annotations

import json
import logging
import random
import string
import time
from typing import Any

log = logging.getLogger(__name__)

GLANCE_LIMIT_DEG = 110.0  # as far round as a glance goes; nobody turns all the way to study a room
HEAD_ALONE_DEG = 35.0  # a turn this close to the body is the head's alone
LISTEN_S = 2.0  # while someone talks, a look holds still this much longer, so a name said to the bot is heard over no motor


def glance_plan(rng=random, limit_deg=GLANCE_LIMIT_DEG):
    """A few uneven looks around, the way a person takes in a room: (yaw, pitch, pause seconds) each, starting where she is.

    ``limit_deg`` is as far round as this body's glance goes. No fixed step and no full pass. Partial coverage is fine:
    Home matches what it sees and learns more on later visits."""
    plan, yaw = [(0.0, 0.0, round(rng.uniform(1.6, 3.0), 2))], 0
    for _ in range(rng.randint(3, 6)):
        step = round(rng.triangular(18, 75, 30)) * rng.choice((-1, 1))
        if abs(yaw + step) > limit_deg:
            step = -step
        yaw = max(-limit_deg, min(limit_deg, yaw + step))  # a narrow neck: the turned-back step may still be too far
        plan.append((float(yaw), float(rng.randint(-10, 8)), round(rng.uniform(1.6, 4.5), 2)))
    return plan


def _pause(seconds, held, heard, sleep, called=lambda: False):
    """Wait out one look. The first 1.5 s also covers the head's own motion and noise; after that "lifted" or "called" ends it.

    Talk alone never ends a look: a bot cannot tell a television from a person, and a room with a screen on would never be
    learned. While ``heard()`` is true the look holds still up to ``LISTEN_S`` longer, then goes on."""
    sleep(min(seconds, 1.5))
    left, listen = seconds - 1.5, LISTEN_S
    while True:
        if held():
            return "lifted"
        if called():
            return "called"
        if left <= 0:
            if listen <= 0 or not heard():
                return None
            sleep(0.25)
            listen -= 0.25
            continue
        sleep(min(left, 0.25))
        left -= 0.25


def _turned(move, yaw, pitch, sleep, errors=None):
    """Make one move, trying a second time: the daemon now and then fails a goto that works when asked again.

    A move that failed both times leaves its reason in ``errors``, so the caller can report it."""
    for attempt in (1, 2):
        try:
            move(yaw, pitch)
            return True
        except Exception as exc:
            log.warning("The head move to %g degrees failed (try %d): %s. It is tried once more.", yaw, attempt, exc)
            if attempt == 2 and errors is not None:
                errors.append(str(exc) or type(exc).__name__)
            sleep(1.0)
    return False


def run_survey(
    move,
    grab,
    post_frame,
    finish,
    held,
    glances,
    settle_s=2.0,
    sleep=time.sleep,
    recognized=lambda: False,
    heard=lambda: False,
    called=lambda: False,
):
    """Glance by glance, send one picture per look, then ask Home what it saw.

    glances is glance_plan()'s list (a bare yaw looks level for settle_s). move(yaw, pitch) turns the head and returns where
    it ended up. grab() returns JPEG bytes or None. post_frame(jpeg, yaw, pitch) returns the HTTP status, 0 when Home is
    unreachable. finish() returns Home's reply dict or None. held() says the robot is lifted or lying down: then no move is
    made and a picture taken in the hand is dropped. heard() says the microphones hear talk: the look holds still a little
    longer and goes on, because that talk may be a television. called() says the bot heard its name: the looking stops.
    recognized() says Home already knows the room: no need to look further.

    The result carries "missed" (head moves that failed twice) and "fault" (the last reason) when any move failed.

    Each pause stays above a carry watch's own-motion hold (1.5 s), because the carry watch ignores its sensor for that
    long after the robot's own move and would otherwise read the settling as a lift.
    """
    sent = failures = missed = 0
    errors = []
    stopped = None
    reply = None
    for glance in glances:
        yaw, pitch, pause = glance if isinstance(glance, tuple) else (glance, 0.0, settle_s)
        if held():
            stopped = "lifted"
            break
        if called():
            stopped = "called"
            break
        if not _turned(move, yaw, pitch, sleep, errors):
            missed += 1
            if missed >= 3:
                stopped = "move"
                break
            continue
        missed = 0
        stopped = _pause(pause, held, heard, sleep, called)
        if stopped:
            break
        jpeg = grab()
        if jpeg is None:
            continue
        status = post_frame(jpeg, yaw, pitch)
        if status == 403:
            stopped = "off"
            break
        if status == 404:
            stopped = "unsupported"
            break
        if status != 200:
            failures += 1
            if failures >= 3:
                stopped = "home"
                break
            continue
        failures = 0
        sent += 1
        if recognized():
            break
    if stopped is None and not sent:
        stopped = "no_pictures"
    if stopped in (None, "called") and sent:  # what was seen before the bot was called still counts
        reply = finish()
        if reply is None and stopped is None:
            stopped = "home"
    lost = {"missed": len(errors), "fault": errors[-1]} if errors else {}
    if stopped is not None:
        return {"stopped": stopped, "sent": sent, **lost}
    return {"stopped": None, "sent": sent, "verdict": reply.get("verdict"), "name": reply.get("place_name"), **lost}  # silent: no "say"


def describe(result):
    """One line for the log: how many pictures went up and what Home made of them."""
    name = result.get("name") or "an unnamed place"
    sent = result.get("sent", 0)
    lost = result.get("missed", 0)
    tail = ""
    if lost:
        tail = (
            f"; {lost} head move{'' if lost == 1 else 's'} failed ({result.get('fault') or 'no reason given'}). "
            "If this repeats, restart the bot's motor service, then check its motors"
        )
    if result.get("stopped"):
        return f"survey stopped {result['stopped']} after {sent} pictures ({name}){tail}"
    return f"survey sent {sent} views of {name} ({result.get('verdict') or 'unknown'}){tail}"


class Trigger:
    """When a look-around is due: once per carry that settled, and now and then while idle.

    note_held(now, held) feeds the carry watch's reading. due(now, quiet_for) answers with why a survey may start now, or
    None. done(now, result) records how it ended. idle_due(now) covers the case where nobody ever carried the robot.
    """

    TRIES = 3  # a survey that keeps failing is tried this often per carry, then left alone

    def __init__(self, settle_s=10.0, quiet_s=20.0, idle_every_s=6 * 3600.0, retry_s=30.0):
        self.settle_s, self.quiet_s, self.idle_every_s, self.retry_s = settle_s, quiet_s, idle_every_s, retry_s
        self.held = False
        self.pending = False  # carried, and not yet looked around
        self.settled_at = None  # monotonic time the robot last came to rest
        self.retry_at = 0.0
        self.failures = 0
        self.unsupported = False  # this Home has no place memory: never ask again
        self.idle_at = None  # monotonic time the last survey ended

    def note_held(self, now, held):
        if held:
            self.pending, self.failures, self.retry_at = True, 0, 0.0
        elif self.held:
            self.settled_at = now  # only the moment it was put down, not every reading after
        self.held = bool(held)

    def due(self, now, quiet_for=0.0):
        """Why a survey may start now ("set_down"), or None."""
        if self.unsupported or self.held or not self.pending or self.settled_at is None:
            return None
        if now - self.settled_at < self.settle_s or quiet_for < self.quiet_s or now < self.retry_at:
            return None
        return "set_down"

    def idle_due(self, now):
        """True when an idle robot should look around again."""
        if self.unsupported:
            return False
        return self.idle_at is None or now - self.idle_at >= self.idle_every_s

    def done(self, now, result):
        stopped = result.get("stopped")
        cut_short = stopped == "called" and not result.get("sent")  # called before one picture: nothing was learned
        if not cut_short:
            self.idle_at = now
        self.unsupported = stopped == "unsupported"
        if stopped in ("home", "no_pictures", "move"):
            self.failures += 1
            self.retry_at = now + self.retry_s
            self.pending = self.failures < self.TRIES
        else:
            self.pending = stopped == "lifted" or (cut_short and self.pending)


ID_LEN = 12  # long enough that two surveys never share a name, short enough to read in a log
HTTP_TIMEOUT_S = 30.0


def survey_id(rng: Any = random) -> str:
    """One random id for a survey: letters and digits only, so it needs no escaping in a web address."""
    return "".join(rng.choice(string.ascii_letters + string.digits) for _ in range(ID_LEN))


def _http(session: Any) -> Any:
    if session is not None:
        return session
    import requests  # only a body that gives no session needs it

    return requests


def _headers(content_type: str, cookie: str, cookie_line: str | None, origin: str | None) -> dict[str, str]:
    headers = {"Content-Type": content_type, "Cookie": cookie_line if cookie_line else f"session={cookie}"}
    if origin:
        headers["Origin"] = origin
    return headers


def post_frame(
    base: str,
    cookie: str,
    sid: str,
    jpeg: bytes,
    yaw: float,
    pitch: float,
    seen: dict | None = None,
    *,
    session: Any = None,
    cookie_line: str | None = None,
    origin: str | None = None,
) -> int:
    """Send one picture: the HTTP status Home answered, or 0 when Home could not be reached.

    ``yaw`` is positive to the robot's left, in degrees. ``seen["recognized"]`` is set when Home says it already knows the room.
    """
    http = _http(session)
    try:
        response = http.post(
            f"{base.rstrip('/')}/api/devices/me/survey/{sid}/frame",
            params={"yaw": yaw, "pitch": pitch},
            data=jpeg,
            headers=_headers("image/jpeg", cookie, cookie_line, origin),
            timeout=HTTP_TIMEOUT_S,
        )
    except OSError as exc:  # requests' own errors are OSError too
        log.warning(
            "Home could not be reached for the room survey (%s). Check that Home is running; the survey is tried again later.",
            type(exc).__name__,
        )
        return 0
    if response.status_code == 200 and seen is not None:
        try:
            seen["recognized"] = bool(response.json().get("recognized"))
        except (ValueError, AttributeError):
            pass  # an older Home says nothing about it: look through the whole plan
    return int(response.status_code)


def finish_survey(
    base: str, cookie: str, sid: str, *, session: Any = None, cookie_line: str | None = None, origin: str | None = None
) -> dict | None:
    """Ask Home what the pictures added up to: its reply, or None when it did not answer."""
    http = _http(session)
    try:
        response = http.post(
            f"{base.rstrip('/')}/api/devices/me/survey/{sid}/finish",
            data=json.dumps({}),
            headers=_headers("application/json", cookie, cookie_line, origin),
            timeout=HTTP_TIMEOUT_S,
        )
        reply = response.json() if response.status_code == 200 else None
    except (OSError, ValueError):
        return None
    return reply if isinstance(reply, dict) else None
