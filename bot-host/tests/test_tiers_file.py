"""The four Mini tiers live in brain_setup/tiers.json; the catalog reads it and nothing else carries a tier value."""

import json
import subprocess
import zipfile
from importlib import resources
from pathlib import Path

import pytest

from maipai_bot_host.brain_setup import catalog, updates

FILE = Path(catalog.__file__).with_name("tiers.json")


def raw() -> dict:
    return json.loads(FILE.read_text(encoding="utf-8"))


def test_tier_ids_are_tiny_small_medium_large_in_order():
    assert [t["id"] for t in raw()["tiers"]] == ["tiny", "small", "medium", "large"]
    assert list(catalog.TIERS) == ["tiny", "small", "medium", "large"]
    assert catalog.VISIBLE_CHOICES == ("tiny", "small", "medium", "large")


def test_catalog_tier_table_equals_the_file_exactly():
    assert catalog.TIERS_RAW == raw()
    assert list(catalog.TIERS.values()) == raw()["tiers"]
    assert catalog.SPEECH_MEMORY_MB == raw()["speech_memory_mb"]
    for tier in raw()["tiers"]:
        name = tier["id"]
        assert catalog.TIER_LABELS[name] == tier["label"] == updates.TIER_LABELS[name]
        assert catalog.MODEL_NAMES[name] == tier["model_name"]
        assert catalog.MODEL_MEMORY_MB[name] == tier["memory_mb"]
        assert catalog.STT_FOLDERS[name] == tier["stt_folder"]
        assert catalog.MODELS[name] is catalog.TIER_ITEMS[tier["model_item"]]
        assert [i.size for i in catalog.plan("linux-x64", name)[1:4]] == list(tier["sizes"].values())
    assert catalog.LARGE_FIRST_TOKEN_LIMIT_S == raw()["tiers"][3]["first_token_limit_s"]


def test_every_referenced_item_exists_and_sizes_equal_the_item_sizes():
    for tier in raw()["tiers"]:
        model, stt, tts = (catalog.TIER_ITEMS[i] for i in [tier["model_item"], *tier["speech_items"]])
        assert tier["sizes"] == {"model_bytes": model.size, "stt_bytes": stt.size, "tts_bytes": tts.size}
        assert stt.id == "stt" and tts.id == "tts" and model.id == "model"


def test_recommendation_thresholds_come_from_the_file():
    assert [t["recommend_from_memory_mb"] for t in raw()["tiers"]] == [0, 8000, 16000, 32000]
    assert catalog.recommended_choice(None) == "tiny"
    assert catalog.recommended_choice(16000) == "medium"
    assert catalog.recommended_choice(32000) == "large"
    assert catalog.recommended_choice(32000, large_first_token_s=0.9) == "medium"
    assert catalog.recommended_choice(32000, gpu_backend=False) == "medium"


def test_the_file_is_package_data():
    text = resources.files("maipai_bot_host.brain_setup").joinpath("tiers.json").read_text(encoding="utf-8")
    assert json.loads(text) == raw()


def test_the_built_wheel_carries_the_file(tmp_path):
    root = Path(__file__).resolve().parents[1]
    done = subprocess.run(["uv", "build", "--wheel", "--out-dir", str(tmp_path), str(root)], capture_output=True, text=True, timeout=300)
    if done.returncode != 0 and "uv" in done.stderr.lower() and "not found" in done.stderr.lower():
        pytest.skip("uv is not installed")
    assert done.returncode == 0, done.stdout + done.stderr
    wheel = next(tmp_path.glob("*.whl"))
    with zipfile.ZipFile(wheel) as z:
        assert json.loads(z.read("maipai_bot_host/brain_setup/tiers.json")) == raw()


@pytest.mark.parametrize(
    ("edit", "message"),
    [
        (lambda d: d["tiers"].pop(), "tiers: the ids must be"),
        (lambda d: d["tiers"][1].pop("memory_mb"), "tiers[small]: the key 'memory_mb' is missing"),
        (lambda d: d["tiers"][0].update(model_item="nope"), "tiers[tiny].model_item"),
        (lambda d: d["tiers"][2]["sizes"].update(model_bytes=1), "tiers[medium].sizes.model_bytes"),
        (lambda d: d["tiers"][3].update(memory_mb="9500"), "tiers[large].memory_mb"),
        (lambda d: d.pop("speech_memory_mb"), "speech_memory_mb"),
    ],
)
def test_a_malformed_file_names_the_file_and_the_key(edit, message):
    data = raw()
    edit(data)
    with pytest.raises(ValueError) as caught:
        catalog.parse_tiers(data)
    assert "brain_setup/tiers.json" in str(caught.value)
    assert message in str(caught.value)


def test_unreadable_json_names_the_file(monkeypatch):
    class Broken:
        def joinpath(self, name):
            return self

        def read_text(self, encoding):
            return "{not json"

    monkeypatch.setattr(catalog.resources, "files", lambda package: Broken())
    with pytest.raises(ValueError, match=r"brain_setup/tiers\.json: cannot read it as JSON"):
        catalog.load_tiers()


def test_python_carries_no_tier_table():
    source = Path(catalog.__file__).read_text(encoding="utf-8")
    for value in ("qwen3-1.7b-instruct", '"tiny": 800', "2700", "5500", "9500", "16000", "32000"):
        assert value not in source, value


def test_a_replaced_speech_item_reaches_the_plan(monkeypatch):
    """Tests and bots swap an Item on the module (monkeypatch.setattr(catalog, "SPEECH_TO_TEXT_BASE", fake)); the plan must use it."""
    import dataclasses

    fake = dataclasses.replace(catalog.SPEECH_TO_TEXT_BASE, url="https://example.test/stt.tar.bz2")
    monkeypatch.setattr(catalog, "SPEECH_TO_TEXT_BASE", fake)
    assert fake in catalog.plan("macos-arm64", "small")


def test_tier_items_accepts_monkeypatch_setitem_and_restores(monkeypatch):
    import dataclasses

    key = "moonshine-base-en-int8"
    original = catalog.TIER_ITEMS[key]
    fake = dataclasses.replace(original, url="https://example.test/other.tar.bz2")
    monkeypatch.setitem(catalog.TIER_ITEMS, key, fake)
    assert fake in catalog.plan("macos-arm64", "small")
    monkeypatch.undo()
    assert catalog.TIER_ITEMS[key] is original


def test_setattr_then_setitem_leaves_nothing_behind_after_undo(monkeypatch):
    """The bots' fixtures replace an Item on the module and in TIER_ITEMS; monkeypatch undoes attributes before items."""
    import dataclasses

    key = "moonshine-base-en-int8"
    original = catalog.TIER_ITEMS[key]
    fake = dataclasses.replace(original, source="example.test")
    monkeypatch.setattr(catalog, "SPEECH_TO_TEXT_BASE", fake)
    monkeypatch.setitem(catalog.TIER_ITEMS, key, fake)
    assert fake in catalog.plan("macos-arm64", "small")
    monkeypatch.undo()
    assert original in catalog.plan("macos-arm64", "small") and fake not in catalog.plan("macos-arm64", "small")
