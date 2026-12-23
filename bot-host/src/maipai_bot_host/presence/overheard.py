"""Overheard, then addressed: speech heard before the person looked at the robot.

A robot waiting for its wake word keeps marks for the last few seconds of
sound. When the person who spoke then looks at it, that speech becomes the start
of the turn. This module is only the policy. It holds no audio and imports no
audio library: the body keeps the audio keyed by ``chunk_id`` and frees what
``OverheardRing.dropped()`` reports. Time is whatever clock the body pushes
with (seconds, any origin), so tests need no real clock.
"""

from __future__ import annotations

import math
from collections import deque
from dataclasses import dataclass

CAPACITY_S = 12.0
WINDOW_S = 4.0  # speech may have ended this long before the look began
MAX_CLIP_S = 10.0  # and may have started no earlier than this before it
BEARING_TOLERANCE_RAD = math.radians(25.0)


@dataclass(frozen=True)
class Stretch:
    """One mark: a chunk of sound the body heard and kept under ``chunk_id``."""

    chunk_id: str
    start_s: float
    end_s: float
    voiced: bool
    bearing_rad: float | None
    media: bool


@dataclass(frozen=True)
class Overheard:
    """The speech to hand Home. The two ages are relative to the look's start."""

    chunk_ids: tuple[str, ...]
    started_ms_ago: int
    ended_ms_ago: int  # 0 when the speech was still going as the look began


def _angle_between(a: float, b: float) -> float:
    return abs((a - b + math.pi) % (2 * math.pi) - math.pi)


class OverheardRing:
    def __init__(self, capacity_s: float = CAPACITY_S) -> None:
        self.capacity_s = capacity_s
        self._stretches: deque[Stretch] = deque()
        self._dropped: list[str] = []

    def push(
        self,
        chunk_id: str,
        start_s: float,
        end_s: float,
        voiced: bool,
        bearing_rad: float | None,
        media: bool,
    ) -> None:
        self._stretches.append(Stretch(chunk_id, start_s, end_s, voiced, bearing_rad, media))
        self.expire(end_s)

    def expire(self, now_s: float) -> None:
        """Drop every stretch that ended more than ``capacity_s`` before ``now_s``."""
        while self._stretches and self._stretches[0].end_s < now_s - self.capacity_s:
            self._dropped.append(self._stretches.popleft().chunk_id)

    def clear(self) -> None:
        """For sleep and quiet hours: forget everything; the body frees the audio."""
        self._dropped.extend(s.chunk_id for s in self._stretches)
        self._stretches.clear()

    def dropped(self) -> list[str]:
        """chunk_ids dropped since the last call, so the body can free their audio."""
        out, self._dropped = self._dropped, []
        return out

    def choose(
        self,
        look_started_s: float,
        face_bearing_rad: float | None,
        window_s: float = WINDOW_S,
        max_clip_s: float = MAX_CLIP_S,
        bearing_tolerance_rad: float = BEARING_TOLERANCE_RAD,
        quiet: bool = False,
        speaker_matches_face: bool | None = None,
    ) -> Overheard | None:
        """The latest run of voiced stretches that came from the person now looking, or None.

        A stretch breaks the run when it is not voiced, is media, or came from
        another direction. An unknown bearing (on either side) counts as the
        looker's only when ``speaker_matches_face`` is True; a False verdict
        refuses everything.
        """
        if quiet or speaker_matches_face is False:
            return None
        run: list[Stretch] = []
        for s in reversed(self._stretches):
            if self._from_looker(s, face_bearing_rad, bearing_tolerance_rad, speaker_matches_face):
                run.append(s)
            elif run:
                break
            elif s.end_s <= look_started_s - window_s:
                break  # nothing newer is eligible and the rest is older still
        run.reverse()
        if not run or run[-1].end_s < look_started_s - window_s:
            return None
        run = [s for s in run if s.start_s >= look_started_s - max_clip_s]
        if not run:
            return None
        return Overheard(
            chunk_ids=tuple(s.chunk_id for s in run),
            started_ms_ago=max(0, round((look_started_s - run[0].start_s) * 1000)),
            ended_ms_ago=max(0, round((look_started_s - run[-1].end_s) * 1000)),
        )

    @staticmethod
    def _from_looker(s: Stretch, face: float | None, tol: float, matches: bool | None) -> bool:
        if not s.voiced or s.media:
            return False
        if s.bearing_rad is None or face is None:
            return matches is True
        return _angle_between(s.bearing_rad, face) <= tol
