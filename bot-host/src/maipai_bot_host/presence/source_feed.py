"""What a bot tells Home about who is speaking and where: the ``direction`` and ``evidence`` messages and the clip Home may ask for.

Commons defines the behavior (capability ``speaker_evidence_feed``): the messages, the shape of one ``source_evidence`` sample,
the ``send_clip`` and ``send_evidence`` commands Home sends, and ``ClipCapture``. A bot implements only the seams: where the voice
came from (``VoiceBearing``) and where a face is (``FaceBearing``), in degrees for its own body. A bot with one microphone and no
direction sends no ``direction`` and a sample without a bearing is not built; a bot that cannot hear a direction leaves the
capability out of its identity.
"""

from __future__ import annotations

from collections.abc import Callable, Sequence
from typing import Any, Protocol, runtime_checkable

from maipai_bot_host import capabilities

SEND_CLIP = "send_clip"
SEND_EVIDENCE = "send_evidence"
CLIP_MAX_S = 8  # one clip Home asked for, at most
CLIPS_PER_SESSION = 6  # and at most this many in one conversation
NO_PICTURE_ALIGN_MS = 60000.0


@runtime_checkable
class VoiceBearing(Protocol):
    """Seam: where the last speech came from, in degrees from the body's front (positive to the left), or ``None``."""

    def voice_bearing_deg(self) -> float | None: ...


@runtime_checkable
class FaceBearing(Protocol):
    """Seam: faces seen lately as ``(bearing_deg, age_ms)``, newest first; ``None`` when the bot has no picture to look at."""

    def faces(self) -> Sequence[tuple[float, float]] | None: ...


@runtime_checkable
class MicArray(Protocol):
    """Seam: microphone array beam readings and raw microphone levels, or ``None`` when unavailable."""

    def beams(self) -> Sequence[dict[str, Any]] | None: ...

    def mic_levels_dbfs(self) -> Sequence[float] | None: ...


def direction_message(rad: float) -> dict[str, Any]:
    """Home's voice-direction hint, in radians."""
    return {"type": "direction", "rad": rad}


def evidence_message(sample: dict[str, Any]) -> dict[str, Any]:
    return {"type": "evidence", "source": sample}


def source_sample(
    *,
    voice_deg: float,
    head_deg: float,
    faces: Sequence[tuple[float, float]] | None,
    looked: bool,
    t_ns: int,
    self_voice: bool = False,
    loudspeaker: bool = False,
    mic_array: MicArray | None = None,
    room: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """One ``source_evidence`` sample. ``faces`` is ``None`` when there is no picture, ``[]`` when a picture shows no face.

    The bot's own voice or a replay of it is never a person: no face and no look, and Home gets a plain no. A loudspeaker with no
    face at the voice is flagged ``replay_suspect``. ``room`` carries the four running numbers about talk in the room (capability
    ``room_talk``).
    """
    shown = [{"bearing_deg": round(bearing, 2), "age_ms": round(age, 1)} for bearing, age in (faces or [])]
    out: dict[str, Any] = {
        "v": 1,
        "t_ns": t_ns,
        "speech": True,
        "voice_bearing_deg": round(voice_deg, 2),
        "align_ms": 0.0 if faces is not None else NO_PICTURE_ALIGN_MS,
        "faces": shown,
        "head_yaw_deg": round(head_deg, 2),
        "looked": bool(looked),
    }
    if self_voice:
        out.update(faces=[], looked=False, self_voice=True)
    elif loudspeaker and not shown:
        out.update(looked=False, replay_suspect=True)
    if mic_array is not None and capabilities.supports("mic_array"):
        beams = mic_array.beams()
        levels = mic_array.mic_levels_dbfs()
        if beams is not None or levels is not None:
            out["v"] = 2
            if beams is not None:
                out["beams"] = [dict(beam) for beam in beams]
            if levels is not None:
                out["mic_levels_dbfs"] = list(levels)
    if room is not None and capabilities.supports("room_talk"):
        out["v"] = 2
        out["room"] = dict(room)
    return out


class ClipCapture:
    """A few seconds of what the bot hears, for something the person asked Home to look into.

    Nothing is recorded unless Home asks during a conversation; the clip is posted once and dropped. It is never written to disk.
    ``post(request_id, pcm)`` is the bot's way of handing it to Home; ``block_ms`` is its microphone block length.
    """

    def __init__(self, post: Callable[[str, bytes], Any], *, block_ms: int) -> None:
        self.post = post
        self.block_ms = block_ms
        self.reset()

    def reset(self) -> None:
        """A new conversation."""
        self.reset_request()
        self.taken = 0

    def reset_request(self) -> None:
        self.request_id: str | None = None
        self.blocks: list[bytes] = []
        self.wanted = 0

    def ask(self, payload: dict[str, Any]) -> bool:
        """Home's ``send_clip`` command. ``False`` when it is not one to act on."""
        request_id, seconds = payload.get("request_id"), payload.get("seconds", CLIP_MAX_S)
        if not isinstance(request_id, str) or not (0 < len(request_id) <= 64 and request_id.isascii() and request_id.isalnum()):
            return False
        if self.request_id is not None or self.taken >= CLIPS_PER_SESSION:
            return False
        if isinstance(seconds, bool) or not isinstance(seconds, (int, float)) or not 0 < seconds:
            return False
        self.request_id, self.blocks = request_id, []
        self.wanted = int(min(seconds, CLIP_MAX_S) * 1000) // self.block_ms
        self.taken += 1
        return True

    def block(self, mono: bytes) -> None:
        """One microphone block. Sends the clip when it is long enough."""
        if self.request_id is None:
            return
        self.blocks.append(mono)
        if len(self.blocks) < self.wanted:
            return
        request_id, pcm = self.request_id, b"".join(self.blocks)
        self.reset_request()
        self.post(request_id, pcm)
