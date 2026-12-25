"""Say a line Home sent with its ``announce`` command, in Home's voice (capability ``announce_speech``).

Home decides when to send one and writes the words; the bot fetches the speech from Home and plays it. It waits while
someone is talking or another sound has the speaker; an urgent line may cut in on a lower one. Bot-neutral: the bot
supplies ``fetch(text) -> wav bytes`` (it holds the sign-in to Home), ``sound(path, seconds)`` (play one file) and the
speaker lease ``spk`` (``speech/speaker_lease``). The command handler that accepts or refuses the command is
``link/announce.py``. Moved from the Reachy agent.
"""

from __future__ import annotations

import io
import os
import tempfile
import threading
import time
import wave
from collections.abc import Callable
from typing import Any

from maipai_bot_host.speech.speaker_lease import CUT_IN, OTHER

TRY_S = 0.5
WAIT_S = 30.0  # after this a line that still cannot be said is dropped
MAX_S = 45.0
ACK_WAIT_S = 12.0  # an announce that is answered waits this long for the floor; Home waits 20 s for the answer


def seconds_of(data: bytes) -> float:
    """How long a wav lasts, from its own bytes: a streamed wav may claim the wrong length in its header."""
    try:
        with wave.open(io.BytesIO(data)) as w:
            per_second = w.getframerate() * w.getnchannels() * w.getsampwidth()
    except (wave.Error, EOFError):
        return MAX_S
    return min(MAX_S, len(data) / float(per_second) + 0.3)


def say(
    text: str,
    urgent: bool,
    *,
    fetch: Callable[[str], bytes],
    sound: Callable[[str, float], Any],
    spk: Any,
    talking: Callable[[], bool] = lambda: False,
    log: Callable[[str], Any] = print,
    sleep: Callable[[float], Any] = time.sleep,
    wait_s: float = WAIT_S,
) -> bool:
    """Fetch the line and play it when the floor is free. ``sound(path, seconds)`` plays one file. True when it was said."""
    try:
        data = fetch(text)
    except Exception as exc:  # noqa: BLE001  (any fetch failure is reported the same way)
        log(f"could not get the words to announce from MaiPai Home ({exc}); check that Home is on")
        return False
    seconds = seconds_of(data)
    with tempfile.NamedTemporaryFile(prefix="maipai-announce-", suffix=".wav", delete=False) as f:
        f.write(data)
    try:
        for _ in range(int(wait_s / TRY_S)):
            if not talking() and spk.play(CUT_IN if urgent else OTHER, "announce", lambda: sound(f.name, seconds), ttl=seconds + 6):
                return True
            sleep(TRY_S)
        log("an announcement from MaiPai Home was dropped: someone was talking or the speaker was busy for half a minute")
        return False
    finally:
        os.remove(f.name)


def run(text: str, urgent: bool, **kw: Any) -> bool:
    """``say`` on the calling thread, so the command can be answered with what happened. True when it was said."""
    kw.setdefault("wait_s", ACK_WAIT_S)
    return say(text, urgent, **kw)


def start(text: str, urgent: bool, **kw: Any) -> None:
    """``say`` on its own thread, so the command is acknowledged at once."""
    threading.Thread(target=say, args=(text, urgent), kwargs=kw, daemon=True, name="announce").start()
