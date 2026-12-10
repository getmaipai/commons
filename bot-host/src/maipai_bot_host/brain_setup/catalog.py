"""The pinned downloads of the minimal local stack (docs/plan/minimal-stack.md).

Every file is named by its exact address, size and SHA-256. The installer refuses a file that does not match. A new version is a
deliberate change here, with its test.
"""

from __future__ import annotations

import json
import platform
import subprocess
import sys
from collections.abc import MutableMapping
from dataclasses import dataclass
from importlib import resources
from pathlib import Path
from typing import Any

LLAMA_RELEASE = "b12503"
_LLAMA = f"https://github.com/ggml-org/llama.cpp/releases/download/{LLAMA_RELEASE}/llama-{LLAMA_RELEASE}-bin-"
_SHERPA = "https://github.com/k2-fsa/sherpa-onnx/releases/download/"
_QWEN = "https://huggingface.co/Qwen/{repo}/resolve/{rev}/{file}"


@dataclass(frozen=True)
class Item:
    """One download. ``kind`` is "archive" (unpacked into ``dest``) or "file" (kept as ``dest`` / the file name)."""

    id: str
    label: str
    url: str
    sha256: str
    size: int
    kind: str
    dest: str
    license: str
    source: str  # who serves it, shown on the install page
    version: str = ""  # a short, readable release or revision; empty means the first 8 characters of the SHA-256 are shown
    changes: str = ""  # optional one plain sentence: what the new version changes (shown on the AI page's Updates block)
    released: str = ""  # optional release date, YYYY-MM-DD

    @property
    def shown_version(self) -> str:
        return self.version or self.sha256[:8]


RUNTIMES = {
    "macos-arm64": Item(
        "llama-server",
        "Language model runtime (llama.cpp)",
        _LLAMA + "macos-arm64.tar.gz",
        "e88d7e91198d0de6ceb3d33711ac01ee0d5b519cd9ba4e81854e3bba84f22214",
        17282183,
        "archive",
        "runtime",
        "MIT",
        "github.com",
        version=LLAMA_RELEASE,
    ),
    "macos-x64": Item(
        "llama-server",
        "Language model runtime (llama.cpp)",
        _LLAMA + "macos-x64.tar.gz",
        "4c42388726490b1ed7864dc621dd29526f0ced3d617a96c5ac111287a7a68ba5",
        13055174,
        "archive",
        "runtime",
        "MIT",
        "github.com",
        version=LLAMA_RELEASE,
    ),
    "linux-x64": Item(
        "llama-server",
        "Language model runtime (llama.cpp)",
        _LLAMA + "ubuntu-x64.tar.gz",
        "0d585f8a78ffdfdc4f6303a089aaa1379c15323b33483b6548c85c774a376a9d",
        23784463,
        "archive",
        "runtime",
        "MIT",
        "github.com",
        version=LLAMA_RELEASE,
    ),
    "linux-arm64": Item(
        "llama-server",
        "Language model runtime (llama.cpp)",
        _LLAMA + "ubuntu-arm64.tar.gz",
        "e2b566c5368e2e781b73e5c6222f9512c9e6bc563cf4863a42b675356fb6df6a",
        19377874,
        "archive",
        "runtime",
        "MIT",
        "github.com",
        version=LLAMA_RELEASE,
    ),
}

# Qwen3 0.6B Q4_K_M is not published by the official GGUF repo, so Tiny keeps
# the already-installed Qwen2.5 0.5B Apache-2.0 asset. The non-official 3B
# Qwen2.5 is excluded by its license.
_TINY_MODEL = Item(
    "model",
    "Language model (Qwen2.5 0.5B, Tiny)",
    _QWEN.format(
        repo="Qwen2.5-0.5B-Instruct-GGUF", rev="9217f5db79a29953eb74d5343926648285ec7e67", file="qwen2.5-0.5b-instruct-q4_k_m.gguf"
    ),
    "74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db",
    491400032,
    "file",
    "model/qwen2.5-0.5b-instruct-q4_k_m.gguf",
    "Apache-2.0",
    "huggingface.co",
    version="9217f5d",
)
_SMALL_MODEL = Item(
    "model",
    "Language model (Qwen3 1.7B Q4_K_M, Small)",
    "https://huggingface.co/bartowski/Qwen_Qwen3-1.7B-GGUF/resolve/822702a/Qwen_Qwen3-1.7B-Q4_K_M.gguf",
    "72c5c3cb38fa32d5256e2fe30d03e7a64c6c79e668ad84057e3bd66e250b24fb",
    1282439584,
    "file",
    "model/qwen3-1.7b-q4_k_m.gguf",
    "Apache-2.0",
    "huggingface.co",
    version="822702a",
)
_MEDIUM_MODEL = Item(
    "model",
    "Language model (Qwen3 4B Instruct 2507 Q4_K_M, Medium)",
    "https://huggingface.co/jc-builds/Qwen3-4B-Instruct-2507-GGUF/resolve/main/Qwen3-4B-Instruct-2507-Q4_K_M.gguf",
    "3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597",
    2497281120,
    "file",
    "model/qwen3-4b-instruct-2507-q4_k_m.gguf",
    "Apache-2.0",
    "huggingface.co",
)
_LARGE_MODEL = Item(
    "model",
    "Language model (Qwen3 8B Q4_K_M, Large)",
    "https://huggingface.co/Qwen/Qwen3-8B-GGUF/resolve/main/Qwen3-8B-Q4_K_M.gguf",
    "d98cdcbd03e17ce47681435b5150e34c1417f50b5c0019dd560e4882c5745785",
    5027783488,
    "file",
    "model/qwen3-8b-q4_k_m.gguf",
    "Apache-2.0",
    "huggingface.co",
)

# The small model behind "Smarter understanding" (brain/intent_router.py): all-MiniLM-L6-v2, Apache-2.0, Q8_0 GGUF from second-state,
# pinned at the repo commit below. It is a component of every tier. Q8_0 matches the F16 file at cosine 0.999 or better
# (docs/design/intent-router.md); Q4 is not used.
EMBED_MODEL = Item(
    "embed",
    "Small understanding model (all-MiniLM-L6-v2, Q8_0)",
    "https://huggingface.co/second-state/All-MiniLM-L6-v2-Embedding-GGUF/resolve/544f204f2eaa2d71361ffc74d6df7170285b286a/all-MiniLM-L6-v2-Q8_0.gguf",
    "263215c3cadd6e16740741a7624ab4cbb6c8e777688bd5331ecfbf5681c2f8ed",
    25008064,
    "file",
    "embed/all-minilm-l6-v2-q8_0.gguf",
    "Apache-2.0",
    "huggingface.co",
)
EMBED_MEMORY_MB = 175  # measured 92 to 159 MB resident (Metal and CPU, with the example vectors loaded), rounded up

SPEECH_TO_TEXT_TINY = Item(
    "stt",
    "Speech to text (Moonshine tiny, English)",
    _SHERPA + "asr-models/sherpa-onnx-moonshine-tiny-en-int8.tar.bz2",
    "d5fe6ec4334fef36255b2a4010412cad4c007e33103fec62fb5d17cad88086f2",
    107600538,
    "archive",
    "stt",
    "MIT",
    "github.com",
)
SPEECH_TO_TEXT_BASE = Item(
    "stt",
    "Speech to text (Moonshine base, English)",
    _SHERPA + "asr-models/sherpa-onnx-moonshine-base-en-int8.tar.bz2",
    "21870cecaa2e44e4e2bf63e02d1072bed183ccd10284871353bd9d24dad14e5e",
    250807309,
    "archive",
    "stt",
    "MIT",
    "github.com",
)
SPEECH_TO_TEXT = SPEECH_TO_TEXT_BASE  # the default speech model; the hearing upgrade downloads this one
TEXT_TO_SPEECH = Item(
    "tts",
    "Text to speech (Piper LJSpeech, English)",
    _SHERPA + "tts-models/vits-piper-en_US-ljspeech-medium-int8.tar.bz2",
    "24dc3bd77dd48c291e52c297878d3437c9492f245d823d7f6a06c4bbb67f4b6b",
    21090429,
    "archive",
    "tts",
    "Apache-2.0 runtime; public-domain voice data; GPL-3.0-or-later eSpeak-NG data",
    "github.com",
)
# Optional natural-sounding voices, installed on demand beside the bundled Piper voice (docs/design/voices.md). Each is the k2-fsa sherpa-onnx package,
# int8, pinned by the size and SHA-256 that the release lists and that were checked on download (2026-12-08). The Kokoro package is the multi-language
# v1.0 one because it carries the voices people know (Heart, Michael, Emma); only its English voices are offered. Memory is the engine's measured
# resident size on Apple silicon at 4 threads, rounded up. Piper stays the bundled voice: Kokoro's first audio took 1.5 s for one sentence there.
VOICE_PACKS = {
    "kokoro": Item(
        "tts-kokoro",
        "Voice (Kokoro, natural English)",
        _SHERPA + "tts-models/kokoro-int8-multi-lang-v1_0.tar.bz2",
        "72c347230107ef8a31098ec4d468a605244beef5f1ed00db97efa13518800653",
        132353410,
        "archive",
        "tts-kokoro",
        "Apache-2.0 model and runtime; GPL-3.0-or-later eSpeak-NG data",
        "github.com",
        version="v1.0 int8",
    ),
    "kitten": Item(
        "tts-kitten",
        "Voice (Kitten nano, small English)",
        _SHERPA + "tts-models/kitten-nano-en-v0_8-int8.tar.bz2",
        "6fa5be852612ce761094ba74ee6123b4fc4acfefa79bf64dc63acae4a83af2fd",
        31220690,
        "archive",
        "tts-kitten",
        "Apache-2.0 model and runtime; GPL-3.0-or-later eSpeak-NG data",
        "github.com",
        version="nano 0.8 int8",
    ),
}
VOICE_PACK_FOLDERS = {"kokoro": "kokoro-int8-multi-lang-v1_0", "kitten": "kitten-nano-en-v0_8-int8"}  # inside the unpacked archive
VOICE_PACK_LANGUAGES = {"kokoro": "English (American and British)", "kitten": "English (American)"}
VOICE_PACK_MEMORY_MB = {"kokoro": 650, "kitten": 350}


def voice_pack_dir(stack_folder: Path | str, engine: str) -> Path:
    """Where the installer unpacks this voice package under the stack folder; it holds model.int8.onnx, voices.bin and tokens.txt."""
    return Path(stack_folder) / VOICE_PACKS[engine].dest / VOICE_PACK_FOLDERS[engine]


# Extra built-in voices the Voice page can download on demand (docs/design/voices.md). Nothing here is bundled or fetched without a click.
# Each one is the sherpa-onnx package of a rhasspy/piper-voices medium voice (int8, the same kind as the default voice): sherpa-onnx cannot read the
# raw Piper files without its tokens and metadata, so the converted package from the k2-fsa "tts-models" release is the pinned file. Licenses are the
# ones in each voice's own MODEL_CARD (credits for the CC BY and CC BY-SA voices are in docs/design/voices.md); only voices that allow a plain download and household use are listed (not Lessac: a research agreement; not
# Ryan or Hi-Fi Captain: non-commercial share-alike; not Alan: all rights reserved).
def _voice(stem: str, sha256: str, size: int, license: str) -> Item:
    return Item(
        stem,
        "Piper voice " + stem,
        _SHERPA + f"tts-models/vits-piper-{stem}-int8.tar.bz2",
        sha256,
        size,
        "archive",
        "tts-voices",
        license,
        "github.com",
        version="tts-models",
    )


VOICES: dict[str, Item] = {
    item.id: item
    for item in (
        _voice("en_US-joe-medium", "644527f29eca0ada5595d7b6e4daf6388f5ac0c4870b4d42996a6687fcefeb37", 21230019, "CC0 1.0"),
        _voice("en_US-kristin-medium", "16289d7ee8e6b2311a0a0af6531a55f498f82499644a1bb6fddb991fe6fa950c", 20882061, "Public domain"),
        _voice("en_US-norman-medium", "cb481a514bc213ccf3899391c0f27fdcc4e4b814ec30496f28089a027b5aa01b", 20987233, "Public domain"),
        _voice("en_GB-alba-medium", "f7581d123ae977f64f3032bb247d4deeac8440e881d918d36fdd36d8f1030fb7", 21104326, "CC BY 4.0"),
        _voice(
            "en_GB-northern_english_male-medium",
            "9b2afdc8f35426f6b2739f255e67841679a52b56d19ece874a1eae208cb88ad1",
            21100291,
            "CC BY-SA 4.0",
        ),
    )
}
VOICE_FILE_MEMBERS = (
    "{stem}.onnx",
    "{stem}.onnx.json",
    "tokens.txt",
    "MODEL_CARD",
)  # what is kept from a voice package; the espeak data is shared
STT_BASE_FOLDER = "sherpa-onnx-moonshine-base-en-int8"  # inside the unpacked archive
STT_TINY_FOLDER = "sherpa-onnx-moonshine-tiny-en-int8"  # kept for Tiny and for existing installs
STT_FOLDER = STT_BASE_FOLDER
TTS_FOLDER = "vits-piper-en_US-ljspeech-medium-int8"

# The four Mini tiers (Tiny, Small, Medium, Large) live in tiers.json beside this file: which model and speech parts, their sizes, memory and
# labels. The file names each download by an id in TIER_ITEMS; the URL, SHA-256 and size of the download stay on its Item above.
TIERS_FILE = "tiers.json"
_ITEM_NAMES = {  # item id in tiers.json -> the module name that holds the Item (looked up when used, so a test may replace the Item)
    "qwen2.5-0.5b-instruct-q4_k_m": "_TINY_MODEL",
    "qwen3-1.7b-q4_k_m": "_SMALL_MODEL",
    "qwen3-4b-instruct-2507-q4_k_m": "_MEDIUM_MODEL",
    "qwen3-8b-q4_k_m": "_LARGE_MODEL",
    "moonshine-tiny-en-int8": "SPEECH_TO_TEXT_TINY",
    "moonshine-base-en-int8": "SPEECH_TO_TEXT_BASE",
    "piper-ljspeech-medium-int8": "TEXT_TO_SPEECH",
}


class _TierItems(MutableMapping):
    """Tier item id -> Item. A read returns the Item the module name holds right now (so ``monkeypatch.setattr(catalog, "SPEECH_TO_TEXT_BASE", ...)``
    works) unless an item was assigned here (``monkeypatch.setitem(catalog.TIER_ITEMS, id, item)``); assigning the module's own Item back clears the override."""

    def __init__(self) -> None:
        self._override: dict[str, Item] = {}

    def __getitem__(self, item_id: str) -> Item:
        if item_id in self._override:
            return self._override[item_id]
        return globals()[_ITEM_NAMES[item_id]]

    def __setitem__(self, item_id: str, item: Item) -> None:
        if item_id in _ITEM_NAMES and item is globals()[_ITEM_NAMES[item_id]]:
            self._override.pop(item_id, None)
        else:
            self._override[item_id] = item

    def __delitem__(self, item_id: str) -> None:
        if item_id not in self._override:
            raise KeyError(item_id)
        del self._override[item_id]

    def __iter__(self):
        return iter({**_ITEM_NAMES, **dict.fromkeys(self._override)})

    def __len__(self) -> int:
        return len({**_ITEM_NAMES, **dict.fromkeys(self._override)})


TIER_ITEMS = _TierItems()
TIER_IDS = ("tiny", "small", "medium", "large")
_TIER_SIZES = {"model_bytes": 0, "stt_bytes": 1, "tts_bytes": 2}  # size key -> position among the item ids (model, then speech items)


def _tiers_error(where: str, problem: str) -> ValueError:
    return ValueError(f"brain_setup/{TIERS_FILE}: {where}: {problem}. Fix that key in the file.")


def _need(obj: dict[str, Any], key: str, kind: type | tuple[type, ...], where: str) -> Any:
    if key not in obj:
        raise _tiers_error(where, f"the key {key!r} is missing")
    value = obj[key]
    if isinstance(value, bool) or not isinstance(value, kind):
        raise _tiers_error(f"{where}.{key}", f"expected {kind.__name__ if isinstance(kind, type) else 'a number'}, found {value!r}")
    return value


def _item(item_id: Any, where: str) -> Item:
    if item_id not in TIER_ITEMS:
        raise _tiers_error(where, f"the item id {item_id!r} is not in the catalog (known: {', '.join(TIER_ITEMS)})")
    return TIER_ITEMS[item_id]


def parse_tiers(raw: Any) -> list[dict[str, Any]]:
    """Check the parsed tiers.json and return its tier list; raises ValueError naming the file and the key that is wrong."""
    if not isinstance(raw, dict):
        raise _tiers_error("top level", "expected an object")
    _need(raw, "speech_memory_mb", int, "top level")
    tiers = _need(raw, "tiers", list, "top level")
    if tuple(t.get("id") if isinstance(t, dict) else None for t in tiers) != TIER_IDS:
        raise _tiers_error("tiers", f"the ids must be {', '.join(TIER_IDS)} in that order")
    for tier in tiers:
        where = f"tiers[{tier['id']}]"
        for key in ("label", "model_item", "model_name", "stt_folder"):
            _need(tier, key, str, where)
        _need(tier, "memory_mb", int, where)
        _need(tier, "recommend_from_memory_mb", int, where)
        speech = _need(tier, "speech_items", list, where)
        sizes = _need(tier, "sizes", dict, where)
        if len(speech) != 2:
            raise _tiers_error(f"{where}.speech_items", "expected two ids: speech to text, then text to speech")
        items = [_item(tier["model_item"], f"{where}.model_item")] + [_item(i, f"{where}.speech_items") for i in speech]
        for key, position in _TIER_SIZES.items():
            size = _need(sizes, key, int, f"{where}.sizes")
            if size != items[position].size:
                raise _tiers_error(f"{where}.sizes.{key}", f"{size} does not match the catalog item size {items[position].size}")
        if "first_token_limit_s" in tier or tier["id"] == "large":
            _need(tier, "first_token_limit_s", (int, float), where)
    return tiers


def load_tiers() -> dict[str, Any]:
    """Read tiers.json from the package data; a missing or unreadable file raises ValueError naming it."""
    try:
        raw = json.loads(resources.files(__package__).joinpath(TIERS_FILE).read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        raise ValueError(f"brain_setup/{TIERS_FILE}: cannot read it as JSON ({exc}). Restore the file from the package.") from exc
    parse_tiers(raw)
    return raw


TIERS_RAW = load_tiers()
TIERS: dict[str, dict[str, Any]] = {t["id"]: t for t in TIERS_RAW["tiers"]}

MODELS = {name: TIER_ITEMS[t["model_item"]] for name, t in TIERS.items()}
LEGACY_MODELS = {
    "legacy_small": _TINY_MODEL,
    "legacy_better": Item(
        "model",
        "Legacy language model (Qwen2.5 1.5B)",
        _QWEN.format(
            repo="Qwen2.5-1.5B-Instruct-GGUF", rev="91cad51170dc346986eccefdc2dd33a9da36ead9", file="qwen2.5-1.5b-instruct-q4_k_m.gguf"
        ),
        "6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e",
        1117320736,
        "file",
        "model/qwen2.5-1.5b-instruct-q4_k_m.gguf",
        "Apache-2.0",
        "huggingface.co",
    ),
}
LEGACY_MODELS["better"] = LEGACY_MODELS["legacy_better"]  # old robot.toml choice
TIER_LABELS = {name: t["label"] for name, t in TIERS.items()}
MODEL_NAMES = {
    **{name: t["model_name"] for name, t in TIERS.items()},
    "legacy_small": "qwen2.5-0.5b-instruct",
    "legacy_better": "qwen2.5-1.5b-instruct",
    "better": "qwen2.5-1.5b-instruct",
}
# Budgets round up the highest measured CPU/GPU RSS; reserve 600 MB for speech.
# See the 2026-12-07 CPU and GPU snapshots in docs/design/mini-models.md.
MODEL_MEMORY_MB = {**{name: t["memory_mb"] for name, t in TIERS.items()}, "legacy_small": 800, "legacy_better": 1400, "better": 1400}
SPEECH_MEMORY_MB = TIERS_RAW["speech_memory_mb"]
VISIBLE_CHOICES = tuple(TIERS)
LARGE_FIRST_TOKEN_LIMIT_S = TIERS["large"]["first_token_limit_s"]
MEASURED_LARGE_FIRST_TOKEN_S = 0.034  # 5-run Mac GPU median in docs/design/mini-models.md
STT_FOLDERS = {
    **{name: t["stt_folder"] for name, t in TIERS.items()},
    "legacy_small": "sherpa-onnx-moonshine-tiny-en-int8",
    "legacy_better": "sherpa-onnx-moonshine-tiny-en-int8",
    "better": "sherpa-onnx-moonshine-tiny-en-int8",
}
KWS_ASSET_ID = "sherpa-kws-zipformer-gigaspeech-3_3m"  # the stop-word model pin in the shared robot asset list


def kws_item() -> Item:
    """The stop-word model archive, read from the shared spec pin so its address, size and SHA-256 never drift from the host's check."""
    from maipai_bot_host.services import get

    load_spec_assets = get("load_spec_assets")
    if load_spec_assets is None:
        raise RuntimeError("The body has not provided its asset directory.")
    pin = next(a for a in load_spec_assets() if a.id == KWS_ASSET_ID)
    spec_license = "Apache-2.0"  # as the spec pin lists it
    return Item(
        "kws", "Stop-word model (keyword spotter)", pin.source_url, pin.sha256, pin.bytes, "file", pin.file, spec_license, "github.com"
    )


VISION_ASSET_IDS = {  # the look models a host without Home needs for following a person and a face: asset id -> license as the spec pin lists it
    "yolox-nano-0_1_1rc0": ("Person detector (head follows you)", "Apache-2.0"),
    "yunet-2026may": ("Face detector", "MIT"),
}


def vision_items() -> list[Item]:
    """The person and face detectors, read from the shared spec pins. Home syncs them when paired; a host without Home gets them here."""
    from maipai_bot_host.services import get

    load_spec_assets = get("load_spec_assets")
    if load_spec_assets is None:
        raise RuntimeError("The body has not provided its asset directory.")
    pins = {a.id: a for a in load_spec_assets()}
    out = []
    for asset_id, (label, license) in VISION_ASSET_IDS.items():
        pin = pins[asset_id]
        host = pin.source_url.split("/")[2]
        out.append(Item(asset_id, label, pin.source_url, pin.sha256, pin.bytes, "file", pin.file, license, host))
    return out


SHERPA_PACKAGE = "sherpa-onnx==1.13.8"  # Apache-2.0, from the Python package index; the speech models above run on it
SHERPA_SOURCE = "pypi.org"
LLAMA_PORT = 8081
DISK_MARGIN = 1.25  # the download plus a quarter, for unpacking


def detect_platform(system: str | None = None, machine: str | None = None) -> str | None:
    """macos-arm64, macos-x64, linux-x64 or linux-arm64; None on anything else (the page says it is not supported yet)."""
    system = (system or sys.platform).lower()
    machine = (machine or platform.machine()).lower()
    arm = machine in ("arm64", "aarch64")
    x64 = machine in ("x86_64", "amd64")
    if system == "darwin":
        return "macos-arm64" if arm else "macos-x64" if x64 else None
    if system.startswith("linux"):
        return "linux-arm64" if arm else "linux-x64" if x64 else None
    return None


def plan(platform_id: str, choice: str) -> list[Item]:
    """The files to fetch, in order, for this computer and model choice. Raises ValueError with a plain message."""
    if platform_id not in RUNTIMES:
        raise ValueError("This computer type is not supported by the local stack yet. Use your own stack or MaiPai Home.")
    if choice not in MODELS and choice not in LEGACY_MODELS:
        raise ValueError("Pick Tiny, Small, Medium or Large.")
    model = MODELS.get(choice, LEGACY_MODELS.get(choice))
    if choice in TIERS:
        stt, tts = (TIER_ITEMS[i] for i in TIERS[choice]["speech_items"])
    else:
        stt, tts = SPEECH_TO_TEXT_TINY if choice in ("legacy_small", "legacy_better") else SPEECH_TO_TEXT_BASE, TEXT_TO_SPEECH
    return [RUNTIMES[platform_id], model, stt, tts, EMBED_MODEL]


def needs(platform_id: str, choice: str) -> dict[str, int]:
    """Download bytes, disk bytes and memory megabytes the install and the running stack need."""
    items = plan(platform_id, choice)
    download = sum(i.size for i in items) + kws_item().size + sum(i.size for i in vision_items())
    return {
        "download_bytes": download,
        "disk_bytes": int(download * DISK_MARGIN) + 250_000_000,
        "memory_mb": MODEL_MEMORY_MB[choice] + SPEECH_MEMORY_MB + EMBED_MEMORY_MB,
    }


def gpu_backend_available(server: str | None = None, platform_id: str | None = None, *, devices: str | None = None) -> bool:
    """Detect Metal/CUDA/Vulkan from llama-server; infer GPU hardware before first install."""
    if devices is None and server:
        try:
            result = subprocess.run([server, "--list-devices"], capture_output=True, text=True, timeout=10)
            devices = (result.stdout + result.stderr).strip()
        except (OSError, subprocess.TimeoutExpired):
            devices = ""
    if devices:
        # llama-server names a Mac GPU "MTL0: Apple ..." (not "Metal"); BLAS and CPU lines are not GPUs.
        return any(tag in devices.lower() for tag in ("metal", "mtl0", "mtl1", "cuda", "vulkan", "rocm", "sycl", "gpu"))
    if platform_id == "macos-arm64":
        return True
    if platform_id and platform_id.startswith("linux"):
        return Path("/dev/nvidia0").exists() or Path("/dev/nvidiactl").exists() or any(Path("/dev/dri").glob("renderD*"))
    return False


def recommended_choice(
    memory_mb: int | None, gpu_backend: bool = True, *, large_first_token_s: float | None = MEASURED_LARGE_FIRST_TOKEN_S
) -> str:
    """Suggest a tier from memory and backend; Large requires a measured first token within 0.5 seconds."""
    rank = 0
    for index, name in enumerate(TIERS):
        if memory_mb is not None and memory_mb >= TIERS[name]["recommend_from_memory_mb"]:
            rank = index
    limit = TIERS[VISIBLE_CHOICES[rank]].get("first_token_limit_s")
    if limit is not None and (large_first_token_s is None or large_first_token_s > limit):
        rank -= 1
    if not gpu_backend:
        rank = max(0, rank - 1)
    return VISIBLE_CHOICES[rank]
