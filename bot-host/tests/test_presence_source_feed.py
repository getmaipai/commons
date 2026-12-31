"""The speaker evidence feed: the Home messages and the clip a bot sends when Home asks (one definition, bots implement the seams)."""

import json
import sys
from pathlib import Path

from maipai_bot_host import identity
from maipai_bot_host.capabilities import KNOWN
from maipai_bot_host.identity import BotIdentity
from maipai_bot_host.presence import source_feed as feed


def test_the_capability_is_registered():
    assert "speaker_evidence_feed" in KNOWN
    assert "mic_array" in KNOWN


def test_second_bot_without_array_omits_raw_fields():
    saved = identity._current
    try:
        identity.configure(BotIdentity(command="willow", api_prefix="/api/willow", settings_port_env="WILLOW_PORT"))
        sample = feed.source_sample(voice_deg=0, head_deg=0, faces=None, looked=False, t_ns=1, mic_array=_UndeclaredArray())
        assert sample == {
            "v": 1,
            "t_ns": 1,
            "speech": True,
            "voice_bearing_deg": 0,
            "align_ms": 60000.0,
            "faces": [],
            "head_yaw_deg": 0,
            "looked": False,
        }
    finally:
        identity._current = saved


class _Array:
    def beams(self):
        return [{"bearing_deg": 12, "speech_energy": 0.5, "kind": "selected"}]

    def mic_levels_dbfs(self):
        return [-30.0, -32.0]


class _UndeclaredArray:
    def beams(self):
        raise AssertionError("an undeclared microphone array must not be read")

    def mic_levels_dbfs(self):
        raise AssertionError("an undeclared microphone array must not be read")


def test_array_body_sends_spec_valid_v2_and_keeps_nullable_fields():
    saved = identity._current
    try:
        identity.configure(
            BotIdentity(command="oliver", api_prefix="/api/oliver", settings_port_env="OLIVER_PORT", capabilities=frozenset({"mic_array"}))
        )
        sample = feed.source_sample(voice_deg=0, head_deg=0, faces=None, looked=False, t_ns=2, mic_array=_Array())
        spec_root = Path(__file__).resolve().parents[2] / "spec"
        sys.path.insert(0, str(spec_root))
        try:
            from gen.py.source_evidence_schema import SourceEvidence

            parsed = SourceEvidence.model_validate(sample).root
            assert parsed.v == 2
            assert parsed.model_dump(exclude_unset=True) == sample
            nullable = {**sample, "bearing_spread_deg": None}
            assert SourceEvidence.model_validate(nullable).root.model_dump(exclude_unset=True) == nullable
        finally:
            sys.path.remove(str(spec_root))
    finally:
        identity._current = saved


def test_the_direction_and_evidence_messages():
    assert feed.direction_message(1.25) == {"type": "direction", "rad": 1.25}
    sample = feed.source_sample(voice_deg=33.333, head_deg=-5.0, faces=[(10.04, 123.456)], looked=True, t_ns=7)
    assert sample == {
        "v": 1,
        "t_ns": 7,
        "speech": True,
        "voice_bearing_deg": 33.33,
        "align_ms": 0.0,
        "faces": [{"bearing_deg": 10.04, "age_ms": 123.5}],
        "head_yaw_deg": -5.0,
        "looked": True,
    }
    assert feed.evidence_message(sample) == {"type": "evidence", "source": sample}


def test_without_a_picture_the_alignment_is_a_minute():
    sample = feed.source_sample(voice_deg=0, head_deg=0, faces=None, looked=False, t_ns=1)
    assert sample["align_ms"] == 60000.0 and sample["faces"] == []


def test_an_own_voice_or_a_replay_never_looks_like_a_person():
    own = feed.source_sample(voice_deg=0, head_deg=0, faces=[(1.0, 5.0)], looked=True, t_ns=1, self_voice=True)
    assert own["faces"] == [] and own["looked"] is False and own["self_voice"] is True
    replay = feed.source_sample(voice_deg=0, head_deg=0, faces=[], looked=True, t_ns=1, loudspeaker=True)
    assert replay["looked"] is False and replay["replay_suspect"] is True
    with_face = feed.source_sample(voice_deg=0, head_deg=0, faces=[(1.0, 5.0)], looked=True, t_ns=1, loudspeaker=True)
    assert "replay_suspect" not in with_face and with_face["looked"] is True


def test_a_clip_is_asked_for_by_id_and_sent_once_it_is_long_enough():
    sent = []
    clip = feed.ClipCapture(lambda request_id, pcm: sent.append((request_id, pcm)), block_ms=20)
    assert not clip.ask({"request_id": "bad id!", "seconds": 1})
    assert not clip.ask({"request_id": "abc", "seconds": 0})
    assert clip.ask({"request_id": "abc", "seconds": 0.04})
    assert not clip.ask({"request_id": "def", "seconds": 1})  # one at a time
    clip.block(b"\x01\x00")
    assert sent == []
    clip.block(b"\x02\x00")
    assert sent == [("abc", b"\x01\x00\x02\x00")]


def test_a_clip_is_capped_in_length_and_per_conversation():
    clip = feed.ClipCapture(lambda *_: None, block_ms=20)
    assert clip.ask({"request_id": "a1", "seconds": 999}) and clip.wanted == feed.CLIP_MAX_S * 1000 // 20
    clip.reset_request()
    for n in range(feed.CLIPS_PER_SESSION - 1):
        assert clip.ask({"request_id": f"b{n}", "seconds": 1})
        clip.reset_request()
    assert not clip.ask({"request_id": "z", "seconds": 1})
    clip.reset()
    assert clip.ask({"request_id": "z", "seconds": 1})


def test_nothing_is_recorded_unless_asked():
    clip = feed.ClipCapture(lambda *_: (_ for _ in ()).throw(AssertionError("sent")), block_ms=20)
    clip.block(b"\x01\x00")
    assert clip.blocks == []


def test_the_command_names_home_uses():
    assert feed.SEND_CLIP == "send_clip" and feed.SEND_EVIDENCE == "send_evidence"
    assert json.dumps(feed.direction_message(0.0))
