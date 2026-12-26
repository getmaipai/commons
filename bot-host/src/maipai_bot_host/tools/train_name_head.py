"""Train a name-only wake head (any robot name) on the embeddings the wake word already computes.

Bot-neutral, host-side tool (commons ``bot-host``). A bot's spotter (``presence.soft_word.NameSpotter``) loads the ONNX head this writes and
scores the same 96-number embeddings openWakeWord's own head reads, so it adds one tiny model run per 80 ms block and no feature work.

The pieces, each testable on its own: ``Embedder`` (the mel and embedding models, run exactly as the listener runs them), ``windows`` and
``label_windows`` (what counts as a positive), ``train`` (a small numpy network), ``export_onnx`` (needs the ``onnx`` package, the ``train``
extra), and the numbers a threshold is chosen from: ``false_accepts_per_hour``, ``detected`` and ``false_reject_rate``. ``recipe_record`` is
the provenance file saved beside the model: every source with its license and hash.

Recipe, in order (the whole thing is in docs/dev/name-head.md): make positive clips (the name inside sentences, spoken by local text to
speech voices, with room, noise and speed changes) and negative audio (speech without the name, household sound), embed them all with
``Embedder``, ``train``, pick a threshold from ``false_accepts_per_hour`` on held-out audio, check ``false_reject_rate`` on held-out name
clips, ``export_onnx``, write ``recipe_record``.
"""

from __future__ import annotations

import json
import os
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np

RATE = 16000
BLOCK = 1280  # 80 ms, the block the wake listener feeds
BLOCK_S = BLOCK / RATE
EMB_DIM = 96
DEFAULT_N_EMB = 16  # openWakeWord's head reads the last 16 embeddings (1.28 s)


class Embedder:
    """The openWakeWord feature pipeline, block by block, as ``wake_listener.Detector`` runs it (checked against openwakeword 0.6.0)."""

    def __init__(self, models_dir: str | os.PathLike[str]) -> None:
        from maipai_bot_host import onnx_runtime

        ort = onnx_runtime.load()

        options = ort.SessionOptions()
        options.intra_op_num_threads = 1
        options.inter_op_num_threads = 1

        def load(name: str) -> Any:
            return ort.InferenceSession(os.path.join(models_dir, name), options, providers=["CPUExecutionProvider"])

        self.mel = load("melspectrogram.onnx")
        self.emb = load("embedding_model.onnx")

    def embed(self, pcm: np.ndarray) -> np.ndarray:
        """int16 mono 16 kHz audio in, one 96-number embedding per 80 ms block out (shape ``(blocks, 96)``)."""
        tail = np.zeros(0, dtype=np.float32)
        mels = np.ones((76, 32), dtype=np.float32)
        out: list[np.ndarray] = []
        for start in range(0, len(pcm) - BLOCK + 1, BLOCK):
            frame = pcm[start : start + BLOCK].astype(np.float32)
            buf = np.concatenate([tail[-480:], frame]) if tail.size else frame
            tail = buf
            mel = self.mel.run(None, {self.mel.get_inputs()[0].name: buf[None, :]})[0]
            mel = np.squeeze(mel) / 10.0 + 2.0
            mels = np.vstack([mels, mel[-8:]])[-76:]
            e = self.emb.run(None, {self.emb.get_inputs()[0].name: mels[None, :, :, None]})[0]
            out.append(np.squeeze(e).astype(np.float32))
        return np.stack(out) if out else np.zeros((0, EMB_DIM), dtype=np.float32)


def windows(embs: np.ndarray, n_emb: int) -> np.ndarray:
    """Every run of ``n_emb`` embeddings: window ``i`` covers frames ``i .. i + n_emb - 1`` (it ends at frame ``i + n_emb - 1``)."""
    count = len(embs) - n_emb + 1
    if count <= 0:
        return np.zeros((0, n_emb, embs.shape[1] if embs.ndim == 2 else EMB_DIM), dtype=np.float32)
    return np.stack([embs[i : i + n_emb] for i in range(count)])


def label_windows(*, n_windows: int, n_emb: int, name_end_frame: int, after_frames: int) -> np.ndarray:
    """1 for a window that ends from the name's last frame to ``after_frames`` later, 0 for every other window."""
    ends = np.arange(n_windows) + n_emb - 1
    return ((ends >= name_end_frame) & (ends <= name_end_frame + after_frames)).astype(np.float32)


@dataclass
class Head:
    """Flatten, Gemm, Relu, Gemm, Sigmoid: small enough for a Raspberry Pi to run on every 80 ms block."""

    w1: np.ndarray
    b1: np.ndarray
    w2: np.ndarray
    b2: np.ndarray
    n_emb: int
    emb_dim: int = EMB_DIM

    def score(self, x: np.ndarray) -> np.ndarray:
        flat = x.reshape(len(x), -1)
        hidden = np.maximum(flat @ self.w1 + self.b1, 0.0)
        return _sigmoid(hidden @ self.w2 + self.b2).reshape(-1)


def _sigmoid(z: np.ndarray) -> np.ndarray:
    return 1.0 / (1.0 + np.exp(-np.clip(z, -30, 30)))


def train(
    x: np.ndarray,
    y: np.ndarray,
    *,
    hidden: int = 32,
    epochs: int = 40,
    seed: int = 0,
    lr: float = 1e-3,
    batch: int = 256,
    weight_decay: float = 1e-4,
    pos_weight: float = 1.0,
) -> Head:
    """Adam on binary cross entropy. ``x`` is ``(n, n_emb, 96)``, ``y`` is 0 or 1. Deterministic for a given seed."""
    rng = np.random.default_rng(seed)
    n, n_emb, dim = x.shape
    flat = x.reshape(n, -1).astype(np.float32)
    mean, std = flat.mean(0), flat.std(0) + 1e-5
    flat = (flat - mean) / std  # folded into the first layer below, so the exported head needs no scaling step
    size = flat.shape[1]
    w1 = (rng.standard_normal((size, hidden)) * np.sqrt(2.0 / size)).astype(np.float32)
    b1 = np.zeros(hidden, dtype=np.float32)
    w2 = (rng.standard_normal((hidden, 1)) * np.sqrt(1.0 / hidden)).astype(np.float32)
    b2 = np.zeros(1, dtype=np.float32)
    params = [w1, b1, w2, b2]
    m = [np.zeros_like(p) for p in params]
    v = [np.zeros_like(p) for p in params]
    step = 0
    for _ in range(epochs):
        order = rng.permutation(n)
        for start in range(0, n, batch):
            idx = order[start : start + batch]
            xb, yb = flat[idx], y[idx].astype(np.float32)[:, None]
            h_pre = xb @ params[0] + params[1]
            h = np.maximum(h_pre, 0.0)
            p = _sigmoid(h @ params[2] + params[3])
            weight = np.where(yb > 0.5, pos_weight, 1.0).astype(np.float32)
            d_out = (p - yb) * weight / len(idx)
            grads = [None, None, h.T @ d_out, d_out.sum(0)]
            d_h = (d_out @ params[2].T) * (h_pre > 0)
            grads[0], grads[1] = xb.T @ d_h, d_h.sum(0)
            step += 1
            for i, g in enumerate(grads):
                if i in (0, 2):
                    g = g + weight_decay * params[i]
                m[i] = 0.9 * m[i] + 0.1 * g
                v[i] = 0.999 * v[i] + 0.001 * g * g
                params[i] -= lr * (m[i] / (1 - 0.9**step)) / (np.sqrt(v[i] / (1 - 0.999**step)) + 1e-8)
    w1f = (params[0] / std[:, None]).astype(
        np.float32
    )  # fold the scaling in: (x - mean) / std @ w1  ==  x @ (w1 / std) - (mean / std) @ w1
    b1f = (params[1] - (mean / std) @ params[0]).astype(np.float32)
    return Head(w1f, b1f, params[2].astype(np.float32), params[3].astype(np.float32), n_emb, dim)


def export_onnx(head: Head, path: str | os.PathLike[str]) -> None:
    """Write the head as an ONNX model: input ``[1, n_emb, 96]``, output ``[1, 1]``. Needs the ``onnx`` package."""
    import onnx
    from onnx import TensorProto, helper, numpy_helper

    size = head.n_emb * head.emb_dim
    graph = helper.make_graph(
        [
            helper.make_node("Flatten", ["x"], ["flat"], axis=1),
            helper.make_node("Gemm", ["flat", "w1", "b1"], ["h_pre"]),
            helper.make_node("Relu", ["h_pre"], ["h"]),
            helper.make_node("Gemm", ["h", "w2", "b2"], ["z"]),
            helper.make_node("Sigmoid", ["z"], ["score"]),
        ],
        "name_head",
        [helper.make_tensor_value_info("x", TensorProto.FLOAT, [1, head.n_emb, head.emb_dim])],
        [helper.make_tensor_value_info("score", TensorProto.FLOAT, [1, 1])],
        [
            numpy_helper.from_array(head.w1.reshape(size, -1), "w1"),
            numpy_helper.from_array(head.b1, "b1"),
            numpy_helper.from_array(head.w2, "w2"),
            numpy_helper.from_array(head.b2, "b2"),
        ],
    )
    model = helper.make_model(graph, opset_imports=[helper.make_opsetid("", 13)])
    model.ir_version = 8
    onnx.checker.check_model(model)
    onnx.save(model, str(path))


def false_accepts_per_hour(scores: np.ndarray, block_s: float, *, threshold: float, gap_s: float = 3.0) -> float:
    """Hits per hour of audio that held no name: a hit counts once, then the spotter is quiet for ``gap_s`` (as the listener does)."""
    hours = len(scores) * block_s / 3600.0
    if hours <= 0:
        return 0.0
    hits, quiet_until = 0, -1.0
    for i in np.flatnonzero(scores >= threshold):
        at = i * block_s
        if at >= quiet_until:
            hits += 1
            quiet_until = at + gap_s
    return hits / hours


def detected(scores: np.ndarray, *, name_end_window: int, after_windows: int, threshold: float) -> bool:
    """True when a window from the name's end to ``after_windows`` later scores at or above the threshold."""
    span = scores[name_end_window : name_end_window + after_windows + 1]
    return bool(len(span) and span.max() >= threshold)


def false_reject_rate(clips: list[tuple[np.ndarray, int]], *, after_windows: int, threshold: float) -> float:
    """Share of name clips (``(scores, name_end_window)``) the spotter missed."""
    if not clips:
        return 0.0
    missed = sum(not detected(s, name_end_window=end, after_windows=after_windows, threshold=threshold) for s, end in clips)
    return missed / len(clips)


def recipe_record(*, name: str, sources: list[dict[str, Any]], counts: dict[str, Any], metrics: dict[str, Any]) -> dict[str, Any]:
    """The provenance file kept with the model. Every source names its license; a source without one is refused."""
    for source in sources:
        if not source.get("license"):
            raise ValueError(f"source {source.get('what', '?')!r} has no license: record it before the model is shipped")
    return {"name": name, "sources": sources, "counts": counts, "metrics": metrics}


def save_record(record: dict[str, Any], path: str | os.PathLike[str]) -> None:
    Path(path).write_text(json.dumps(record, indent=2, sort_keys=True) + "\n")
