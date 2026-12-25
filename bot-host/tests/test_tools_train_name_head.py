"""The name head trainer: windows of embeddings in, a small ONNX head out, and the numbers a threshold is chosen from."""

import numpy as np
import pytest

from maipai_bot_host.tools import train_name_head as t

N_EMB = 4
DIM = 8


def test_windows_are_the_last_n_embeddings_ending_at_each_frame():
    embs = np.arange(10 * DIM, dtype=np.float32).reshape(10, DIM)
    w = t.windows(embs, N_EMB)
    assert w.shape == (7, N_EMB, DIM) and (w[0] == embs[0:4]).all() and (w[-1] == embs[6:10]).all()
    assert t.windows(embs[:2], N_EMB).shape == (0, N_EMB, DIM)


def test_a_window_is_positive_when_it_ends_just_after_the_name():
    labels = t.label_windows(n_windows=20, n_emb=N_EMB, name_end_frame=10, after_frames=3)
    ends = np.arange(20) + N_EMB - 1
    assert list(np.flatnonzero(labels)) == [i for i in range(20) if 10 <= ends[i] <= 13]


def make_data(rng, n=400):
    pos = rng.normal(1.0, 0.5, (n, N_EMB, DIM)).astype(np.float32)
    neg = rng.normal(-1.0, 0.5, (n, N_EMB, DIM)).astype(np.float32)
    return np.concatenate([pos, neg]), np.concatenate([np.ones(n), np.zeros(n)]).astype(np.float32)


def test_training_separates_two_clouds_and_scores_are_probabilities():
    rng = np.random.default_rng(1)
    x, y = make_data(rng)
    head = t.train(x, y, hidden=8, epochs=30, seed=1)
    p = head.score(x)
    assert p.shape == (len(x),) and p.min() >= 0 and p.max() <= 1
    assert ((p >= 0.5) == (y == 1)).mean() > 0.97


def test_the_exported_onnx_head_matches_the_numpy_head(tmp_path):
    pytest.importorskip("onnx")
    ort = pytest.importorskip("onnxruntime")
    rng = np.random.default_rng(2)
    x, y = make_data(rng, 60)
    head = t.train(x, y, hidden=6, epochs=5, seed=2)
    path = tmp_path / "name.onnx"
    t.export_onnx(head, path)
    session = ort.InferenceSession(str(path), providers=["CPUExecutionProvider"])
    assert session.get_inputs()[0].shape[1] == N_EMB
    got = np.array([float(np.squeeze(session.run(None, {session.get_inputs()[0].name: w[None]})[0])) for w in x[:10]])
    assert np.allclose(got, head.score(x[:10]), atol=1e-4)


def test_false_accepts_per_hour_debounce_hits_and_scale_to_the_audio_length():
    block_s = 0.08
    scores = np.zeros(int(3600 / block_s))
    scores[[100, 101, 102, 5000, 9000]] = 0.9  # the first three are one event (within 3 s)
    assert t.false_accepts_per_hour(scores, block_s, threshold=0.8, gap_s=3.0) == 3.0
    assert t.false_accepts_per_hour(scores[: len(scores) // 2], block_s, threshold=0.8, gap_s=3.0) == pytest.approx(6.0, abs=0.5)


def test_a_clip_is_detected_when_a_window_just_after_the_name_crosses_the_threshold():
    scores = np.zeros(30)
    scores[12] = 0.9
    assert t.detected(scores, name_end_window=10, after_windows=5, threshold=0.8)
    assert not t.detected(scores, name_end_window=20, after_windows=5, threshold=0.8)
    assert not t.detected(scores, name_end_window=10, after_windows=5, threshold=0.95)


def test_false_reject_rate_is_the_share_of_clips_missed():
    clips = [(np.array([0, 0.9, 0]), 0), (np.array([0, 0.2, 0]), 0), (np.array([0.9, 0, 0]), 0), (np.array([0, 0, 0]), 0)]
    assert t.false_reject_rate(clips, after_windows=2, threshold=0.8) == 0.5


def test_a_recipe_record_lists_every_source_with_its_license_and_hash():
    record = t.recipe_record(
        name="Reachy",
        sources=[{"what": "voices", "license": "Apache-2.0", "sha256": "ab"}],
        counts={"positives": 10},
        metrics={"far_per_hour": {"0.65": 1.0}},
    )
    assert record["name"] == "Reachy" and record["sources"][0]["license"] == "Apache-2.0" and record["metrics"]["far_per_hour"]
    with pytest.raises(ValueError, match="license"):
        t.recipe_record(name="x", sources=[{"what": "audio", "sha256": "ab"}], counts={}, metrics={})
