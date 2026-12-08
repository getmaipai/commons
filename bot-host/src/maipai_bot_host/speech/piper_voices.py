"""The Piper voices installed on this computer: one package per voice in a voices folder.

A package is ``<lang>-<name>-<quality>.onnx`` with its ``.onnx.json`` beside it. Tokens come from ``<stem>.tokens.txt`` (or the folder's shared
``tokens.txt``) and the espeak data from the folder's one shared ``espeak-ng-data``. A voice's id is its file stem; the name and description for the
settings page are made from the stem, never shown raw.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

_ACCENT = {"en_US": "American English", "en_GB": "British English", "en_AU": "Australian English", "en_IN": "Indian English"}
_LANGUAGE = {"en_US": "English (US)", "en_GB": "English (UK)", "en_AU": "English (Australia)", "en_IN": "English (India)"}
_NAMES = {"ljspeech": "LJ Speech", "jenny_dioco": "Jenny", "northern_english_male": "Northern", "southern_english_female": "Southern"}
_GENDER = {
    "amy": "female",
    "kristin": "female",
    "lessac": "female",
    "jenny_dioco": "female",
    "alba": "female",
    "cori": "female",
    "ljspeech": "female",
    "ryan": "male",
    "joe": "male",
    "norman": "male",
    "alan": "male",
    "john": "male",
    "bryce": "male",
    "sam": "male",
    "kusal": "male",
    "northern_english_male": "male",
    "southern_english_female": "female",
    "hfc_female": "female",
    "hfc_male": "male",
}
_STEM = re.compile(r"^([a-z]{2}_[A-Z]{2})-(.+)-(x_low|low|medium|high)$")
MAX_VOICES = 40


@dataclass(frozen=True)
class PiperVoice:
    id: str
    name: str
    description: str
    model: Path
    tokens: Path


def describe(stem: str) -> tuple[str, str]:
    """("Ryan", "American English, male, high quality") for ``en_US-ryan-high``; a stem of another shape gets a title-cased name and no description."""
    m = _STEM.match(stem)
    if not m:
        return stem.replace("_", " ").replace("-", " ").title(), ""
    locale, raw, quality = m.groups()
    name = _NAMES.get(raw) or raw.replace("_", " ").title()
    parts = [_ACCENT.get(locale, locale)]
    if raw in _GENDER:
        parts.append(_GENDER[raw])
    parts.append(f"{quality.replace('_', ' ')} quality")
    return name, ", ".join(parts)


def language_and_quality(stem: str) -> tuple[str, str]:
    """("English (US)", "medium") for ``en_US-joe-medium``; empty strings for a stem of another shape."""
    m = _STEM.match(stem)
    if not m:
        return "", ""
    locale, _raw, quality = m.groups()
    return _LANGUAGE.get(locale, locale), quality.replace("_", " ")


def scan(folder: Path | str | None) -> tuple[PiperVoice, ...]:
    """Every installed voice in ``folder``, sorted by name; a package missing its tokens or its espeak data is not offered. A missing folder is no voices."""
    if not folder:
        return ()
    root = Path(folder)
    try:
        models = sorted(root.glob("*.onnx"))
    except OSError:
        return ()
    if not (root / "espeak-ng-data").is_dir():
        return ()
    found: list[PiperVoice] = []
    for model in models:
        tokens = next((p for p in (model.with_name(model.stem + ".tokens.txt"), root / "tokens.txt") if p.is_file()), None)
        if tokens is None:
            continue
        name, desc = describe(model.stem)
        found.append(PiperVoice(model.stem, name, desc, model, tokens))
    found.sort(key=lambda v: (v.name.lower(), v.id))
    return tuple(found[:MAX_VOICES])


def voices_dir_for(llm: object) -> Path | None:
    """The folder to scan: ``tts_voices_dir`` under [llm], else the folder holding ``tts_model``."""
    given = getattr(llm, "tts_voices_dir", None)
    if given:
        return Path(given)
    model = getattr(llm, "tts_model", None)
    return Path(model).parent if model else None
