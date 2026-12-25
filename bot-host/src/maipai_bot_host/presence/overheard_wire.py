"""What a bot overheard just before it was woken, and the messages that carry it to Home.

Commons defines the behavior (capability ``overheard``): the clip, the one seam a bot implements (``OverheardSource.take``), the
``overheard`` message and the audio that follows it, and the settings Home can change. A bot only keeps the audio: how it
records the last few seconds and hands them over (a file, a ring buffer) is its own. The policy that picks the stretch to
keep is ``presence.overheard``. Home decides whether the words were addressed to the bot or only mention it.
"""

from __future__ import annotations

import json
import math
from dataclasses import dataclass
from typing import Any, Protocol, runtime_checkable

WINDOW_MIN_S = 1.0
WINDOW_MAX_S = 10.0
WINDOW_DEFAULT_S = 4.0


@dataclass(frozen=True)
class OverheardClip:
    """Speech that ended just before the wake: ``started_ms_ago`` and ``ended_ms_ago`` count back from the wake, ``pcm`` is s16le mono."""

    started_ms_ago: int
    ended_ms_ago: int
    pcm: bytes


@runtime_checkable
class OverheardSource(Protocol):
    """The seam a bot implements: the clip said just before this wake, or ``None`` when nothing was (and it is only taken once)."""

    def take(self) -> OverheardClip | None: ...


def messages(clip: OverheardClip, *, rate: int, block_bytes: int) -> tuple[dict[str, Any], list[bytes]]:
    """The ``overheard`` header and the audio in the bot's own microphone block size.

    Home counts the clip's frames from the two times, so the audio is exactly that long: padded with silence when the bot kept less,
    cut to its newest part when it kept more. That tells Home where live audio starts.
    """
    header = {"type": "overheard", "started_ms_ago": int(clip.started_ms_ago), "ended_ms_ago": int(clip.ended_ms_ago)}
    want = max(0, int(clip.started_ms_ago) - int(clip.ended_ms_ago)) * rate // 1000 * 2
    pcm = clip.pcm
    pcm = (pcm[-want:] if len(pcm) >= want else pcm + b"\x00" * (want - len(pcm))) if want else b""
    return header, [pcm[i : i + block_bytes] for i in range(0, len(pcm), block_bytes)]


async def send(socket: Any, clip: OverheardClip | None, *, rate: int, block_bytes: int) -> None:
    """Say it to Home once, before the live microphone: header first, then the blocks. Nothing is sent without a clip."""
    if clip is None:
        return
    header, blocks = messages(clip, rate=rate, block_bytes=block_bytes)
    await socket.send(json.dumps(header))
    for block in blocks:
        await socket.send(block)


@dataclass
class OverheardSettings:
    """``robot.overheard.*`` as Home sets them: on until Home says off, a window of 1 to 10 seconds."""

    enabled: bool = True
    window_s: float = WINDOW_DEFAULT_S

    def apply(self, values: Any) -> None:
        if not isinstance(values, dict):
            return
        on, window = values.get("robot.overheard.enabled"), values.get("robot.overheard.window_seconds")
        if isinstance(on, bool):
            self.enabled = on
        if (
            isinstance(window, (int, float))
            and not isinstance(window, bool)
            and math.isfinite(window)
            and WINDOW_MIN_S <= window <= WINDOW_MAX_S
        ):
            self.window_s = float(window)
