"""The shared on-bot wake pipeline (numpy and a session loader; no onnxruntime needed in the test)."""

import numpy as np
import pytest

from maipai_bot_host.speech import onnx_wake


class Session:
    def __init__(self, name, shape, out):
        self.name, self.shape, self.out, self.seen = name, shape, out, []

    def get_inputs(self):
        return [type("I", (), {"name": self.name, "shape": self.shape})()]

    def run(self, _outputs, feed):
        value = feed[self.name]
        self.seen.append(value.shape)
        return [self.out(value)]


def loader(sessions):
    return lambda path: sessions[path.rsplit("/", 1)[-1]]


def make():
    sessions = {
        "melspectrogram.onnx": Session("audio", [1, None], lambda v: np.full((1, 1, 8, 32), 10.0, dtype=np.float32)),
        "embedding_model.onnx": Session("mels", [1, 76, 32, 1], lambda v: np.full((1, 1, 1, 96), 0.5, dtype=np.float32)),
        "head.onnx": Session("embs", [1, 16, 96], lambda v: np.array([[float(v.mean())]], dtype=np.float32)),
    }
    return onnx_wake.Detector("/m", "head.onnx", loader(sessions)), sessions


def test_a_block_runs_mel_embedding_and_head_in_order_and_scores_the_newest_embeddings():
    det, sessions = make()
    block = np.zeros(onnx_wake.FRAME, dtype=np.int16)
    score = det.feed(block)
    assert sessions["melspectrogram.onnx"].seen == [(1, onnx_wake.FRAME)]
    assert sessions["embedding_model.onnx"].seen == [(1, 76, 32, 1)]
    assert sessions["head.onnx"].seen == [(1, 16, 96)]
    assert score == pytest.approx(0.5 / 16)  # one embedding of 0.5 among sixteen
    for _ in range(20):
        score = det.feed(block)
    assert score == pytest.approx(0.5)
    det.reset()
    assert det.embs.sum() == 0 and det.tail.size == 0


def test_the_next_block_keeps_the_tail_of_the_last():
    det, sessions = make()
    block = np.zeros(onnx_wake.FRAME, dtype=np.int16)
    det.feed(block)
    det.feed(block)
    assert sessions["melspectrogram.onnx"].seen[1] == (1, onnx_wake.FRAME + onnx_wake.TAIL)


def test_the_name_head_scores_the_newest_embeddings_and_a_missing_model_is_a_clean_off(tmp_path):
    head = Session("x", [1, 3, 96], lambda v: np.array([[0.8]]))
    named = onnx_wake.NameHead("/m", "name.onnx", lambda path: head)
    embs = np.arange(5 * 96, dtype=np.float32).reshape(5, 96)
    assert named.score(embs) == pytest.approx(0.8)
    assert head.seen == [(1, 3, 96)]

    def missing(path):
        raise FileNotFoundError(path)

    with pytest.raises(FileNotFoundError):
        onnx_wake.NameHead(str(tmp_path), "name.onnx", missing)
