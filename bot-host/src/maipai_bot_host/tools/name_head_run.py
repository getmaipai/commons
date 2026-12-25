"""Run the name head recipe end to end: ``python -m maipai_bot_host.tools.name_head_run --name Robot ...``.

Local text to speech only (a sherpa-onnx Kokoro package folder); no outside service is called. Real negative audio
comes from folders
you name with ``--negatives label=dir`` (any format ffmpeg reads); every folder is split by file, so a file used to
train is never used to evaluate.
Needs the ``train`` extra plus ``sherpa-onnx`` (older than 1.12.5 for the English-only Kokoro v0.19 package) and
``ffmpeg`` on the path.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
import time
from pathlib import Path
from typing import Any

import numpy as np

from maipai_bot_host.tools import name_head_data as data
from maipai_bot_host.tools import train_name_head as t

AFTER_FRAMES = 10  # a window counts as "just after the name" up to 0.8 s later
SKIP_BEFORE = 6  # windows ending in the last 0.5 s before the name's end are left out of training (half a name is neither answer)
THRESHOLDS = {"low": 0.8, "medium": 0.65, "high": 0.5}
HELD_OUT_VOICES = (9, 10)


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def read_audio(path: Path) -> np.ndarray:
    """Any audio file as int16 mono 16 kHz, through ffmpeg."""
    out = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-f", "s16le", "-ac", "1", "-ar", str(t.RATE), "-"], capture_output=True, check=True
    ).stdout
    return np.frombuffer(out, dtype=np.int16)


class Speaker:
    def __init__(self, pack: Path) -> None:
        import sherpa_onnx as s

        cfg = s.OfflineTtsConfig(
            model=s.OfflineTtsModelConfig(
                kokoro=s.OfflineTtsKokoroModelConfig(
                    model=str(pack / "model.int8.onnx"),
                    voices=str(pack / "voices.bin"),
                    tokens=str(pack / "tokens.txt"),
                    data_dir=str(pack / "espeak-ng-data"),
                ),
                num_threads=2,
            )
        )
        self.tts = s.OfflineTts(cfg)
        self.voices = self.tts.num_speakers

    def say(self, text: str, sid: int, speed: float) -> np.ndarray:
        audio = self.tts.generate(text, sid=sid, speed=speed)
        if not audio.samples:
            raise RuntimeError(
                f"the voice produced no audio for {text!r}: "
                "check the Kokoro package folder (model.int8.onnx, voices.bin, tokens.txt, espeak-ng-data)"
            )
        return data.to_pcm16k(np.asarray(audio.samples, dtype=np.float32), audio.sample_rate)


def trimmed_len(x: np.ndarray) -> int:
    """Length of ``x`` without its trailing silence."""
    loud = np.flatnonzero(np.abs(x) > 0.02 * (np.abs(x).max() + 1e-9))
    return int(loud[-1]) + 1 if len(loud) else len(x)


def noise_chunk(pool: list[np.ndarray], rng: np.random.Generator, seconds: float = 8.0) -> np.ndarray | None:
    """A random stretch of a random noise file (None without a pool, so augment makes colored noise)."""
    if not pool:
        return None
    x = pool[int(rng.integers(len(pool)))]
    n = int(seconds * t.RATE)
    if len(x) <= n:
        return x.astype(np.float32)
    start = int(rng.integers(len(x) - n))
    return x[start : start + n].astype(np.float32)


def positive_clip(
    spk: Speaker, text: str, prefix: str, sid: int, speed: float, rng: np.random.Generator, pool: list[np.ndarray] | None = None
) -> tuple[np.ndarray, int]:
    full = spk.say(text, sid, speed)
    end = min(trimmed_len(spk.say(prefix, sid, speed)), len(full))
    lead = int(rng.uniform(0.3, 1.0) * t.RATE)
    pcm = np.concatenate([np.zeros(lead, np.float32), full, np.zeros(int(1.5 * t.RATE), np.float32)])
    pcm = (pcm * 12000 / (np.abs(pcm).max() + 1e-9)).astype(np.int16)
    return data.augment(pcm, rng, noise_chunk(pool or [], rng)), data.name_end_frame(end_sample=end, lead_samples=lead)


def negative_clip(
    spk: Speaker, text: str, sid: int, speed: float, rng: np.random.Generator, pool: list[np.ndarray] | None = None
) -> np.ndarray:
    full = spk.say(text, sid, speed)
    pcm = np.concatenate([np.zeros(int(0.4 * t.RATE), np.float32), full, np.zeros(int(0.8 * t.RATE), np.float32)])
    return data.augment((pcm * 12000 / (np.abs(pcm).max() + 1e-9)).astype(np.int16), rng, noise_chunk(pool or [], rng))


def labeled(embs: np.ndarray, n_emb: int, end_frame: int) -> tuple[np.ndarray, np.ndarray]:
    w = t.windows(embs, n_emb)
    y = t.label_windows(n_windows=len(w), n_emb=n_emb, name_end_frame=end_frame, after_frames=AFTER_FRAMES)
    ends = np.arange(len(w)) + n_emb - 1
    keep = ~((ends >= end_frame - SKIP_BEFORE) & (ends < end_frame))
    return w[keep], y[keep]


def real_files(directory: Path) -> tuple[list[Path], list[Path]]:
    files = sorted(p for p in directory.rglob("*") if p.is_file() and p.suffix.lower() in {".wav", ".flac", ".mp3", ".ogg", ".m4a"})
    train = [p for p in files if int(hashlib.sha256(p.name.encode()).hexdigest(), 16) % 5 != 0]
    held = [p for p in files if int(hashlib.sha256(p.name.encode()).hexdigest(), 16) % 5 == 0]
    return train, held


class FeatureCache:
    """Embeddings kept on disk by a text key, so a stopped run resumes where it was (``--cache DIR``; no folder, no caching)."""

    def __init__(self, folder: str | None) -> None:
        self.folder = Path(folder) if folder else None
        if self.folder:
            self.folder.mkdir(parents=True, exist_ok=True)
        self.hits = 0
        self.made = 0

    def get(self, key: str, make: Any) -> tuple[np.ndarray, int]:
        """``make()`` returns ``(embeddings, end_frame)`` (end_frame -1 when there is no name); it runs only when the key is not on disk."""
        path = self.folder / (hashlib.sha256(key.encode()).hexdigest()[:32] + ".npz") if self.folder else None
        if path and path.is_file():
            with np.load(path) as z:
                self.hits += 1
                return z["embs"], int(z["end"])
        embs, end = make()
        self.made += 1
        if path:
            tmp = path.with_suffix(".tmp.npz")
            np.savez(tmp, embs=embs, end=np.int64(end))
            tmp.replace(path)
        return embs, end


def key_rng(seed: int, key: str) -> np.random.Generator:
    """A random generator that depends only on the seed and the key, so a clip made again after a restart is the same clip."""
    return np.random.default_rng([seed, int(hashlib.sha256(key.encode()).hexdigest()[:12], 16)])


class Progress:
    def __init__(self, started: float, every: int = 100) -> None:
        self.started, self.every, self.n = started, every, 0

    def tick(self, what: str) -> None:
        self.n += 1
        if self.n % self.every == 0:
            print(f"[{round(time.time() - self.started)} s] {what}: {self.n} done", file=sys.stderr, flush=True)


def run(args: argparse.Namespace) -> dict[str, Any]:
    started = time.time()
    emb = t.Embedder(args.models)
    cache = FeatureCache(getattr(args, "cache", None))
    progress = Progress(started)
    spk = Speaker(Path(args.kokoro))
    n_emb = t.DEFAULT_N_EMB
    voices = [v for v in range(spk.voices)]
    train_voices = [v for v in voices if v not in HELD_OUT_VOICES][: args.voices]
    held_voices = [v for v in HELD_OUT_VOICES if v < spk.voices]
    pos_train, pos_held = data.split(data.positive_sentences(args.name), held_out=0.25, seed=args.seed)
    neg_train, neg_held = data.split(data.negative_sentences(args.name), held_out=0.25, seed=args.seed)
    speeds = [float(s) for s in args.speeds.split(",")]
    noise_train: list[np.ndarray] = []
    noise_held: list[np.ndarray] = []
    if args.noise_dir:
        n_train, n_held = real_files(Path(args.noise_dir))
        noise_train = [read_audio(p) for p in n_train[: args.max_noise]]
        noise_held = [read_audio(p) for p in n_held[: args.max_noise]]
    xs: list[np.ndarray] = []
    ys: list[np.ndarray] = []

    def add(embs: np.ndarray, end: int | None) -> None:
        w, y = (
            labeled(embs, n_emb, end) if end is not None else (t.windows(embs, n_emb), np.zeros(max(0, len(embs) - n_emb + 1), np.float32))
        )
        xs.append(w)
        ys.append(y)

    for text, prefix in pos_train[: args.max_sentences]:
        for sid in train_voices:
            for speed in speeds:
                key = f"pos|{args.name}|{text}|{sid}|{speed}|{args.seed}"

                def make_pos(key=key, text=text, prefix=prefix, sid=sid, speed=speed):
                    pcm, end = positive_clip(spk, text, prefix, sid, speed, key_rng(args.seed, key), noise_train)
                    return emb.embed(pcm), end

                embs, end = cache.get(key, make_pos)
                add(embs, end)
                progress.tick("positive clips")
    for text in neg_train[: args.max_sentences * 2]:
        for sid in train_voices:
            key = f"neg|{text}|{sid}|{args.seed}"

            def make_neg(key=key, text=text, sid=sid):
                r = key_rng(args.seed, key)
                return emb.embed(negative_clip(spk, text, sid, float(r.choice(speeds)), r, noise_train)), -1

            add(cache.get(key, make_neg)[0], None)
            progress.tick("negative clips")
    sources: list[dict[str, Any]] = [
        {
            "what": "Kokoro v0.19 text to speech, run locally (synthetic positives and negatives)",
            "license": "Apache-2.0",
            "sha256": sha256(Path(args.kokoro) / "model.int8.onnx"),
        },
        {
            "what": "openWakeWord melspectrogram.onnx and embedding_model.onnx feature models (pinned in agent/install.sh)",
            "license": "none stated by the publisher; get written confirmation before shipping",
            "sha256": sha256(Path(args.models) / "embedding_model.onnx"),
        },
        {"what": "synthetic room impulse and colored noise, generated in name_head_data.augment", "license": "generated, ours"},
    ]
    held_audio: dict[str, list[tuple[str, Any]]] = {}

    def noisy(a: np.ndarray, key: str) -> np.ndarray:
        r = key_rng(args.seed, key)
        mixed = data.mix_noise(a.astype(np.float32), noise_chunk(noise_held, r, len(a) / t.RATE), snr_db=float(r.uniform(5, 15)))
        return mixed.clip(-32768, 32767).astype(np.int16)

    for spec in args.negatives:
        label, _, folder = spec.partition("=")
        train_files, held_files = real_files(Path(folder))
        for p in train_files[: args.max_real]:
            key = f"real|{p}|{args.seed}|{bool(noise_train)}"

            def make_real(key=key, p=p):
                r = key_rng(args.seed, key)
                pcm = read_audio(p)
                if noise_train and r.random() < 0.5:
                    mixed = data.mix_noise(
                        pcm.astype(np.float32), noise_chunk(noise_train, r, len(pcm) / t.RATE), snr_db=float(r.uniform(5, 20))
                    )
                    pcm = mixed.clip(-32768, 32767).astype(np.int16)
                return emb.embed(pcm), -1

            xs.append(t.windows(cache.get(key, make_real)[0], n_emb))
            ys.append(np.zeros(len(xs[-1]), np.float32))
            progress.tick("real training files")
        held_audio[label] = [(f"held|{label}|{p}", lambda p=p: read_audio(p)) for p in held_files[: args.max_held]]
        if noise_held:
            held_audio[f"{label}+noise"] = [
                (f"heldnoise|{label}|{p}|{args.seed}", lambda p=p, k=f"heldnoise|{label}|{p}|{args.seed}": noisy(read_audio(p), k))
                for p in held_files[: args.max_held]
            ]
        lic = args.license_of.get(label, "") if hasattr(args, "license_of") else ""
        sources.append(
            {
                "what": f"real negative audio {label} ({len(train_files)} train files, {len(held_files)} held out)",
                "license": lic or "UNSET: pass --license label=license",
            }
        )
    x = np.concatenate([a for a in xs if len(a)])
    y = np.concatenate([b for a, b in zip(xs, ys, strict=True) if len(a)])
    head = t.train(x, y, hidden=args.hidden, epochs=args.epochs, seed=args.seed, pos_weight=args.pos_weight)

    # Held-out evaluation: unseen voices and unseen sentences for name clips; held-out files and synthetic speech for the false accept rate.
    clips: list[tuple[np.ndarray, int]] = []
    mention = {"asks": [], "mentions": []}
    for text, prefix in pos_held[: args.max_sentences]:
        for sid in held_voices:
            key = f"heldpos|{args.name}|{text}|{sid}|{args.seed}"

            def make_hp(key=key, text=text, prefix=prefix, sid=sid):
                pcm, end = positive_clip(spk, text, prefix, sid, 1.0, key_rng(args.seed, key), noise_held)
                return emb.embed(pcm), end

            embs, end = cache.get(key, make_hp)
            s = head.score(t.windows(embs, n_emb))
            progress.tick("held-out name clips")
            end_w = max(0, end - (n_emb - 1))
            clips.append((s, end_w))
            mention[
                "mentions"
                if text.startswith(("I told you", "did you see", "my kids", "yesterday", "everyone", "we got", "do you know", "I think"))
                else "asks"
            ].append((s, end_w))
    held_audio["synthetic_speech"] = [
        (
            f"heldneg|{text}|{sid}|{args.seed}",
            lambda text=text, sid=sid: negative_clip(spk, text, sid, 1.0, key_rng(args.seed, f"heldneg|{text}|{sid}"), noise_held),
        )
        for text in neg_held[: args.max_sentences * 2]
        for sid in held_voices
    ]
    if noise_held:
        held_audio["noise_alone"] = [(f"noisealone|{i}", lambda a=a: a) for i, a in enumerate(noise_held)]
        sources.append(
            {
                "what": f"noise folder {args.noise_dir} ({len(noise_train)} train, {len(noise_held)} held out)",
                "license": args.noise_license or "UNSET: pass --noise-license",
            }
        )
    metrics: dict[str, Any] = {"far_per_hour": {}, "false_reject": {}, "hours": {}}
    for label, audios in held_audio.items():
        parts = []
        for key, make_pcm in audios:
            embs = cache.get(key, lambda make_pcm=make_pcm: (emb.embed(make_pcm()), -1))[0]
            if len(embs) > n_emb:
                parts.append(head.score(t.windows(embs, n_emb)))
            progress.tick(f"held-out {label}")
        scores = np.concatenate(parts or [np.zeros(0)])
        metrics["hours"][label] = round(len(scores) * t.BLOCK_S / 3600, 3)
        metrics["far_per_hour"][label] = {
            k: round(t.false_accepts_per_hour(scores, t.BLOCK_S, threshold=v), 2) for k, v in THRESHOLDS.items()
        }
    for group, items in (("all", clips), ("asks", mention["asks"]), ("mentions", mention["mentions"])):
        metrics["false_reject"][group] = {
            k: round(t.false_reject_rate(items, after_windows=AFTER_FRAMES, threshold=v), 3) for k, v in THRESHOLDS.items()
        }
    counts = {
        "windows": int(len(x)),
        "positive_windows": int(y.sum()),
        "train_voices": train_voices,
        "held_out_voices": held_voices,
        "held_out_name_clips": len(clips),
        "seconds": round(time.time() - started),
    }
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    model = out / f"{args.name.lower()}_name.onnx"
    t.export_onnx(head, model)
    record = t.recipe_record(name=args.name, sources=sources, counts=counts, metrics=metrics)
    record["model_sha256"] = sha256(model)
    t.save_record(record, out / "recipe.json")
    return record


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--name", required=True)
    p.add_argument("--models", required=True, help="folder with melspectrogram.onnx and embedding_model.onnx")
    p.add_argument("--kokoro", required=True, help="a sherpa-onnx Kokoro package folder")
    p.add_argument("--out", required=True)
    p.add_argument("--negatives", action="append", default=[], metavar="LABEL=DIR")
    p.add_argument("--license", action="append", default=[], metavar="LABEL=LICENSE")
    p.add_argument("--speeds", default="0.9,1.0,1.1")
    p.add_argument("--voices", type=int, default=9)
    p.add_argument("--max-sentences", type=int, default=10_000)
    p.add_argument("--max-real", type=int, default=10_000)
    p.add_argument("--hidden", type=int, default=32)
    p.add_argument("--epochs", type=int, default=40)
    p.add_argument("--pos-weight", type=float, default=3.0)
    p.add_argument(
        "--noise-dir", default="", help="folder of noise files: mixed into training clips, and held-out files make the noise test sets"
    )
    p.add_argument("--noise-license", default="")
    p.add_argument("--max-noise", type=int, default=400)
    p.add_argument("--max-held", type=int, default=300)
    p.add_argument("--cache", default="", help="folder where embeddings are kept so a stopped run resumes (default: no cache)")
    p.add_argument("--seed", type=int, default=0)
    args = p.parse_args(argv)
    args.license_of = dict(x.split("=", 1) for x in args.license)
    record = run(args)
    print(json.dumps(record["metrics"], indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
