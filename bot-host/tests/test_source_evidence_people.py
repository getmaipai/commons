"""The people helpers every bot shares: source_evidence geometry, the turn-stream wrapper, and the wake counters beside them."""

from __future__ import annotations

from maipai_bot_host.presence import wake_stats
from maipai_bot_host.presence.evidence_session import EvidenceSession
from maipai_bot_host.presence.source_evidence import DirectionSample, FaceBox, build_source_evidence

FOCAL = 518.0


def test_plan_td10_voice_and_face_share_one_frame():
    ev = build_source_evidence(1000, [DirectionSample(990, 1.5708, True, 10.0)], [[FaceBox(980, 580, 120)]], [980], FOCAL)
    assert abs(ev["voice_bearing_deg"] - 10.0) < 0.1 and abs(ev["faces"][0]["bearing_deg"] - 10.0) < 0.1
    assert ev["speech"] is True and set(ev) == {"v", "t_ns", "speech", "voice_bearing_deg", "align_ms", "faces"}


def test_plan_td10_no_frame_is_never_aligned():
    ev = build_source_evidence(1000, [DirectionSample(990, 0.5, True)], [], [], FOCAL)
    assert ev["faces"] == [] and ev["align_ms"] == 60_000.0


def test_plan_td10_evidence_goes_only_on_the_turn_stream():
    calls = []

    class Inner:
        def post(self, url, **kw):
            calls.append(kw)

    session = EvidenceSession(lambda: {"v": 1}, Inner())
    session.post("http://hub.example.com/api/turn/stream", json={"text": "hi"})
    session.post("http://hub.example.com/api/turn/abc/cancel")
    assert calls == [{"json": {"text": "hi", "source_evidence": {"v": 1}}}, {}]
    assert wake_stats.WakeStats and wake_stats.Bursts
