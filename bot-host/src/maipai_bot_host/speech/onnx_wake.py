"""The openWakeWord pipeline with only numpy and onnxruntime (capability ``wake_word``'s on-bot detector, no openwakeword package).

16 kHz int16 audio -> melspectrogram (mel/10 + 2) -> embedding on the last 76 mel frames -> wake head on the last 16 embeddings.
Checked against the openwakeword 0.6.0 package: identical scores on test clips. ``NameHead`` is a second small head on the same
embeddings (a soft wake word: the name said in a sentence); without its model file the soft wake word is off and nothing is loaded.
The session loader is injectable so the pipeline is tested without onnxruntime.
"""

from __future__ import annotations

import os
from collections.abc import Callable
from typing import Any

import numpy as np

FRAME = 1280  # 80 ms at 16 kHz, the size openWakeWord expects
TAIL = 480  # samples of the last block kept so the mel window spans blocks


def ort_session(path: str) -> Any:
    from maipai_bot_host import onnx_runtime

    ort = onnx_runtime.load()

    options = ort.SessionOptions()
    options.intra_op_num_threads = 1
    options.inter_op_num_threads = 1
    return ort.InferenceSession(path, options, providers=["CPUExecutionProvider"])


class Detector:
    def __init__(self, models: str, head: str, load: Callable[[str], Any] = ort_session):
        self.mel = load(os.path.join(models, "melspectrogram.onnx"))
        self.emb = load(os.path.join(models, "embedding_model.onnx"))
        self.head = load(os.path.join(models, head))
        self.n_emb = self.head.get_inputs()[0].shape[1]
        self.reset()

    def reset(self) -> None:
        self.tail = np.zeros(0, dtype=np.float32)
        self.mels = np.ones((76, 32), dtype=np.float32)
        self.embs = np.zeros((self.n_emb, 96), dtype=np.float32)

    def feed(self, frame: np.ndarray) -> float:
        """One block of int16 samples; the wake head's score for the audio so far."""
        x = frame.astype(np.float32)
        buf = np.concatenate([self.tail[-TAIL:], x]) if self.tail.size else x
        self.tail = buf
        mel = self.mel.run(None, {self.mel.get_inputs()[0].name: buf[None, :]})[0]
        mel = np.squeeze(mel) / 10.0 + 2.0
        self.mels = np.vstack([self.mels, mel[-8:]])[-76:]
        e = self.emb.run(None, {self.emb.get_inputs()[0].name: self.mels[None, :, :, None]})[0]
        self.embs = np.vstack([self.embs, np.squeeze(e)[None, :]])[-self.n_emb :]
        s = self.head.run(None, {self.head.get_inputs()[0].name: self.embs[None, :, :]})[0]
        return float(np.squeeze(s))


class NameHead:
    """It adds one tiny model run per block and no feature work. The model is trained on the name alone."""

    def __init__(self, models: str, model_file: str, load: Callable[[str], Any] = ort_session):
        self.head = load(os.path.join(models, model_file))
        self.n_emb = self.head.get_inputs()[0].shape[1]

    def score(self, embs: np.ndarray) -> float:
        window = embs[-self.n_emb :]
        s = self.head.run(None, {self.head.get_inputs()[0].name: window[None, :, :]})[0]
        return float(np.squeeze(s))
