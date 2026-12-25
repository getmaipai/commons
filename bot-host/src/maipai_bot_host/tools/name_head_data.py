"""Clip making for ``train_name_head``: sentences, augmentation, and where the name ends in a clip. Bot-neutral: pass the name."""

from __future__ import annotations

import numpy as np
from scipy.signal import fftconvolve, resample_poly

from maipai_bot_host.tools.train_name_head import BLOCK, RATE

_ASKS = (
    "what time is it",
    "what is the weather today",
    "can you hear me",
    "turn on the light",
    "tell me a joke",
    "are you awake",
    "come over here",
    "look at me",
    "what is on my calendar",
    "say hello to my friend",
    "play some music",
    "how are you today",
    "set a timer for ten minutes",
    "what is that noise",
    "do you want to play a game",
    "stop moving",
    "I am home",
    "good morning",
    "good night",
    "wake up",
    "what are you looking at",
    "can you help me with something",
    "where is my phone",
    "read me a story",
)
_HEAD_ONLY = ("hey {n}", "okay {n}", "{n}", "hi {n}", "excuse me, {n}")
_LEADS = (
    "can you ask {n} to",
    "I told you about {n} and",
    "did you see what {n} did, it",
    "my kids love {n} because",
    "I think {n} is",
    "tell {n} that",
    "yesterday {n}",
    "do you know if {n} can",
    "we got {n} for the",
    "everyone says {n} is",
    "please ask {n}",
    "look, {n}",
)
_TAILS = (
    "turn left",
    "is sleeping",
    "was funny this morning",
    "needs charging",
    "likes the music",
    "can wait until later",
    "said hello",
    "is in the living room",
    "knows my name",
    "never gets tired",
    "should rest now",
    "learned a new trick",
    "is a good listener",
)
_NEG_SUBJECTS = (
    "the dog",
    "my sister",
    "the news",
    "the neighbor",
    "dinner",
    "the game",
    "the movie",
    "our teacher",
    "the car",
    "the baby",
)
_NEG_VERBS = (
    "is ready",
    "starts at seven",
    "was loud last night",
    "needs more time",
    "looks great today",
    "forgot the keys",
    "called again",
)
_NEG_ASKS = tuple(a for a in _ASKS)
_NEG_LEADS = ("hey buddy,", "okay Alexa,", "hi mom,", "excuse me,", "listen,", "wait,", "come here,", "so anyway,", "honestly,", "look,")
_SOUND_ALIKES = ("Richie", "Peachy", "Reese", "Reagan", "Beechy", "Teachy", "Rachel", "Ricky", "Reach", "Reaching", "Preachy", "Beachy")
_FILLER = (
    "I went to the store and bought some bread",
    "the football game is on at eight",
    "it is going to rain this afternoon",
    "pass the salt please",
    "we should leave before the traffic gets bad",
    "she said the movie was too long",
    "the kids are playing in the yard",
    "I will call you back in a few minutes",
    "that is the best pizza I have had in years",
    "the meeting moved to Thursday",
    "he reached the top of the hill",
    "it was a peachy day at the beach",
    "breaking news tonight from the capital",
    "and now back to our program",
    "the forecast for tomorrow is sunny and warm",
    "coming up next, the evening headlines",
    "stay tuned for more after the break",
    "welcome back to the show",
)


def positive_sentences(name: str) -> list[tuple[str, str]]:
    """``(text, prefix)`` pairs: the name inside many kinds of speech. ``prefix`` is the text up to and including the name."""
    out: list[tuple[str, str]] = []
    for head in _HEAD_ONLY:
        for ask in _ASKS:
            prefix = head.format(n=name)
            out.append((f"{prefix}, {ask}", prefix))
        out.append((prefix, prefix))
    for lead in _LEADS:
        for tail in _TAILS:
            text = f"{lead.format(n=name)} {tail}"
            prefix = text[: text.index(name) + len(name)]
            out.append((text, prefix))
    for ask in _ASKS:
        text = f"{ask}, {name}"
        out.append((text, text))
    return out


def negative_sentences(name: str) -> list[str]:
    """Speech without the name, with sound-alike words, television-like lines and ordinary requests."""
    out = [f"{lead} {ask}" for lead in _NEG_LEADS for ask in _NEG_ASKS]
    out += [f"{s} {v}" for s in _NEG_SUBJECTS for v in _NEG_VERBS]
    out += [f"{w}, {ask}" for w in _SOUND_ALIKES for ask in _NEG_ASKS[:6]]
    out += [f"I told {w} about it" for w in _SOUND_ALIKES]
    out += list(_FILLER)
    return [s for s in out if name.lower() not in s.lower()]


def split(items: list, *, held_out: float, seed: int) -> tuple[list, list]:
    """Split once, by sentence, so no held-out sentence is ever trained on."""
    order = np.random.default_rng(seed).permutation(len(items))
    cut = max(1, int(len(items) * held_out))
    held = {int(i) for i in order[:cut]}
    return [x for i, x in enumerate(items) if i not in held], [x for i, x in enumerate(items) if i in held]


def to_pcm16k(samples: np.ndarray, rate: int) -> np.ndarray:
    """Float samples at ``rate`` in, float 16 kHz out (not yet int16)."""
    if rate == RATE:
        return samples.astype(np.float32)
    from math import gcd

    g = gcd(rate, RATE)
    return resample_poly(samples, RATE // g, rate // g).astype(np.float32)


def mix_noise(signal: np.ndarray, noise: np.ndarray, *, snr_db: float) -> np.ndarray:
    """Add ``noise`` (repeated or cut to length) to ``signal`` so the speech to noise ratio is ``snr_db``."""
    reps = int(np.ceil(len(signal) / max(1, len(noise))))
    tiled = np.tile(noise, reps)[: len(signal)].astype(np.float32)
    p_sig = float((signal.astype(np.float64) ** 2).mean()) + 1e-9
    p_noise = float((tiled.astype(np.float64) ** 2).mean()) + 1e-9
    scale = np.sqrt(p_sig / (p_noise * 10 ** (snr_db / 10)))
    return signal.astype(np.float32) + tiled * scale


def _room(rng: np.random.Generator) -> np.ndarray:
    """A synthetic room impulse: decaying noise, 0.1 to 0.5 s (no recorded impulse set, so no license to track)."""
    t60 = rng.uniform(0.1, 0.5)
    n = int(RATE * t60)
    ir = rng.standard_normal(n) * np.exp(-6.9 * np.arange(n) / n)
    ir[0] = 1.0
    return (ir / np.abs(ir).sum() * 3).astype(np.float32)


def augment(pcm: np.ndarray, rng: np.random.Generator, noise: np.ndarray | None = None) -> np.ndarray:
    """Gain, a little speed change, a synthetic room and noise (colored by default, ``noise`` when given). int16 in and out."""
    x = pcm.astype(np.float32)
    speed = rng.uniform(0.92, 1.08)
    x = resample_poly(x, 100, int(round(100 * speed))).astype(np.float32)
    if rng.random() < 0.7:
        x = fftconvolve(x, _room(rng))[: len(x)].astype(np.float32)
    if noise is None:
        color = rng.standard_normal(len(x) + 1).astype(np.float32)
        noise = np.cumsum(color)[:-1] * 0.01 if rng.random() < 0.5 else color[:-1]
    x = mix_noise(x, noise, snr_db=float(rng.uniform(5, 30)))
    x *= float(rng.uniform(0.3, 1.0)) * 12000 / (np.abs(x).max() + 1e-6)
    return np.clip(x, -32768, 32767).astype(np.int16)


def name_end_frame(*, end_sample: int, lead_samples: int) -> int:
    """The 80 ms block in which the name ends, given the end inside the speech and the silence put before it."""
    return (end_sample + lead_samples) // BLOCK
