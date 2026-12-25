"""Clip making for the name head: sentences, augmentation and the end of the name in a clip."""

import numpy as np

from maipai_bot_host.tools import name_head_data as d


def test_positive_sentences_hold_the_name_once_and_report_where_it_ends():
    items = d.positive_sentences("Reachy")
    assert len(items) >= 60
    for text, prefix in items:
        assert text.count("Reachy") == 1 and text.startswith(prefix) and prefix.endswith("Reachy")


def test_negative_sentences_never_hold_the_name_but_include_sound_alikes():
    items = d.negative_sentences("Reachy")
    assert len(items) >= 150 and not any("reachy" in s.lower() for s in items)
    assert any("peachy" in s.lower() or "reach " in s.lower() for s in items)


def test_the_split_keeps_held_out_sentences_apart_from_training_sentences():
    items = d.positive_sentences("Reachy")
    train, held = d.split(items, held_out=0.25, seed=3)
    assert not {t for t, _ in train} & {t for t, _ in held} and len(held) >= len(items) // 5


def test_augment_changes_audio_keeps_int16_and_is_deterministic_per_seed():
    pcm = (np.sin(np.arange(16000) / 10) * 8000).astype(np.int16)
    a = d.augment(pcm, np.random.default_rng(5))
    b = d.augment(pcm, np.random.default_rng(5))
    assert a.dtype == np.int16 and (a == b).all() and not np.array_equal(a[: len(pcm)], pcm)


def test_resample_to_16k_scales_length():
    x = np.zeros(24000, dtype=np.float32)
    assert abs(len(d.to_pcm16k(x, 24000)) - 16000) <= 2


def test_name_end_frame_counts_80ms_blocks_after_the_lead_in():
    assert d.name_end_frame(end_sample=16000, lead_samples=8000) == (24000 // 1280)


def test_noise_at_snr_has_the_requested_level():
    sig = (np.random.default_rng(1).standard_normal(16000) * 3000).astype(np.float32)
    noise = np.random.default_rng(2).standard_normal(16000).astype(np.float32)
    mixed = d.mix_noise(sig, noise, snr_db=10.0)
    resid = mixed - sig
    assert abs(10 * np.log10((sig**2).mean() / (resid**2).mean()) - 10) < 0.5


def test_noise_chunk_returns_none_without_a_pool_and_a_slice_with_one():
    from maipai_bot_host.tools import name_head_run as r

    rng = np.random.default_rng(0)
    assert r.noise_chunk([], rng) is None
    pool = [np.arange(200000, dtype=np.int16)]
    assert len(r.noise_chunk(pool, rng, 2.0)) == 32000


def test_feature_cache_makes_once_and_a_second_cache_on_the_same_folder_resumes(tmp_path):
    from maipai_bot_host.tools import name_head_run as r

    calls = []

    def make():
        calls.append(1)
        return np.ones((5, 96), np.float32), 3

    first = r.FeatureCache(str(tmp_path))
    first.get("a", make)
    resumed = r.FeatureCache(str(tmp_path))
    embs, end = resumed.get("a", make)
    assert len(calls) == 1 and embs.shape == (5, 96) and end == 3 and resumed.hits == 1 and resumed.made == 0
    r.FeatureCache("").get("a", make)
    assert len(calls) == 2  # no folder, no caching


def test_key_rng_is_the_same_for_a_key_and_differs_between_keys():
    from maipai_bot_host.tools import name_head_run as r

    assert r.key_rng(1, "x").random() == r.key_rng(1, "x").random()
    assert r.key_rng(1, "x").random() != r.key_rng(1, "y").random()


def test_progress_prints_every_n_ticks(capsys):
    from maipai_bot_host.tools import name_head_run as r

    p = r.Progress(0.0, every=2)
    for _ in range(4):
        p.tick("clips")
    assert capsys.readouterr().err.count("clips: ") == 2
