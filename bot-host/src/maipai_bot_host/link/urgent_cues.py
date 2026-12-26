"""Send an urgent cue to Home, the same way for every bot (capability ``urgent_cues``).

A bot runs its own cheap detectors (smoke or crying from the microphone, a knife in a child's hand, a fall, an unknown face at the door)
and tells Home with a cue: a kind, a score from 0 to 1 and where it came from. Home decides, speaks the calm line, and tells the adults.
This module holds only the cue shape and the three calls. It decides nothing, keeps nothing and never carries words, pictures or sound:
a field outside the shape is refused here before anything is sent, so a body cannot leak content by accident.

The list of kinds is fixed and mirrors Home's (``URGENT_KINDS``); adding one is an owner rule change in Home first.
"""

from __future__ import annotations

from dataclasses import dataclass, field

from maipai_bot_host.link.pairing_flow import Reply, Send

CUES_PATH = "/api/urgent/cues"
URGENT_KINDS = ("smoke", "child_danger", "fall", "crying", "stranger", "self_harm", "injury")
SOURCE_TYPES = ("camera", "microphone", "phone", "sensor_feed", "chat")
LOOK_METHODS = ("frames", "second_window", "sensor", "second_look", "still_check")
SCENE_FLAGS = ("playback", "adult_facing", "adult_in_room", "alone", "home_empty")
ANSWERS = ("yes", "no", "none")


class CueError(ValueError):
    """The cue cannot be sent as given. The message says what to change."""


@dataclass(frozen=True)
class Cue:
    """One cue. ``look`` is ``(confirmed, method)`` after the confirming look; ``scene`` names only the flags that are true."""

    kind: str
    score: float
    source_type: str
    source_id: str
    area: str = ""
    subject_person_id: str | None = None
    look: tuple[bool, str] | None = None
    scene: frozenset[str] = field(default_factory=frozenset)
    at_ms: int | None = None

    def to_wire(self) -> dict:
        if self.kind not in URGENT_KINDS:
            raise CueError(f"'{self.kind}' is not an urgent kind. Use one of: {', '.join(URGENT_KINDS)}.")
        if not 0.0 <= self.score <= 1.0:
            raise CueError("The score must be a number from 0 to 1. Scale the detector's confidence before sending it.")
        if self.source_type not in SOURCE_TYPES:
            raise CueError(f"'{self.source_type}' is not a source type. Use one of: {', '.join(SOURCE_TYPES)}.")
        if not self.source_id:
            raise CueError("Name the sensor that saw it (source_id), so Home's log can say where the cue came from.")
        unknown = sorted(self.scene - set(SCENE_FLAGS))
        if unknown:
            raise CueError(f"Unknown scene flag: {', '.join(unknown)}. Use: {', '.join(SCENE_FLAGS)}.")
        body: dict = {"kind": self.kind, "score": float(self.score), "source": {"type": self.source_type, "id": self.source_id}}
        if self.area:
            body["area"] = self.area
        if self.subject_person_id:
            body["subject_person_id"] = self.subject_person_id
        if self.at_ms is not None:
            body["at"] = int(self.at_ms)
        if self.look is not None:
            confirmed, method = self.look
            if method not in LOOK_METHODS:
                raise CueError(f"'{method}' is not a look method. Use one of: {', '.join(LOOK_METHODS)}.")
            body["look"] = {"confirmed": bool(confirmed), "method": method}
        if self.scene:
            body["scene"] = {flag: True for flag in sorted(self.scene)}
        return body


def send_cue(send: Send, hub_url: str, cue: Cue, *, timeout: float = 3.0) -> Reply:
    """Send one cue. The reply body lists ``actions`` (``attend``, ``speak`` with a ``line``) the bot should do now, and an ``event_id``."""
    return send("POST", hub_url.rstrip("/") + CUES_PATH, body=cue.to_wire(), timeout=timeout)


def send_answer(send: Send, hub_url: str, event_id: str, answer: str, *, timeout: float = 3.0) -> Reply:
    """Tell Home what the person said to "Are you okay?": ``yes``, ``no`` or ``none`` (said nothing)."""
    if answer not in ANSWERS:
        raise CueError(f"'{answer}' is not an answer. Use one of: {', '.join(ANSWERS)}.")
    url = f"{hub_url.rstrip('/')}{CUES_PATH.rsplit('/', 1)[0]}/events/{event_id}/answer"
    return send("POST", url, body={"answer": answer}, timeout=timeout)


def send_adult_arrived(send: Send, hub_url: str, event_id: str, *, timeout: float = 3.0) -> Reply:
    """Tell Home an adult came into the room."""
    return send("POST", f"{hub_url.rstrip('/')}{CUES_PATH.rsplit('/', 1)[0]}/events/{event_id}/adult-arrived", body={}, timeout=timeout)
