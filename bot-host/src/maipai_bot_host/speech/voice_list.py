"""The voices the robot can speak with, for the Voice row on the settings page.

A speech server (``tts_url``) is asked for its list at ``/v1/audio/voices``; when it does not answer, or the robot speaks with the built-in engine,
the list is ``tts_voices`` under ``[llm]`` in robot.toml (for a built-in multi-speaker model the ids are "0", "1" and so on). No list means one voice.
"""

from __future__ import annotations

import re
import time
from collections.abc import Callable, Sequence
from typing import Any

import requests

MAX_VOICES = 100
MAX_ID = 40
_TTL_S = 60.0
_cache: dict[str, tuple[float, tuple[dict[str, str], ...]]] = {}


_QUALITY = {"x", "low", "medium", "high", "onnx", "xlow", "hq", "lq", "fast", "int8"}
_GENDER = {"male": "male", "female": "female", "m": "male", "f": "female"}
_ACCENT = {
    "american": "American English",
    "british": "British English",
    "australian": "Australian English",
    "irish": "Irish English",
    "scottish": "Scottish English",
    "indian": "Indian English",
    "canadian": "Canadian English",
    "english": "English",
}
_REGION = {
    "us": "American English",
    "gb": "British English",
    "au": "Australian English",
    "ie": "Irish English",
    "in": "Indian English",
    "ca": "Canadian English",
}
MAX_DESC = 80


def describe(voice_id: str) -> tuple[str, str]:
    """A person-friendly (name, description) for a raw voice id: ``dave_american_128k_male`` is ("Dave", "American English, male").

    Quality and bitrate words (128k, 22050, medium, onnx) are dropped, a trailing gender and a known accent move to the description, the rest is title-cased.
    Plain speaker numbers become "Voice 1", "Voice 2" and so on."""
    if voice_id.isdigit():
        return f"Voice {int(voice_id) + 1}", ""
    tokens = [t for t in re.split(r"[_\-\s]+", voice_id.lower()) if t]
    if len(tokens) >= 2 and len(tokens[0]) == 2 and tokens[1] in _REGION:  # a locale prefix such as en_US
        accent, tokens = _REGION[tokens[1]], tokens[2:]
    else:
        accent = ""
    gender = ""
    name: list[str] = []
    for t in tokens:
        if t in _QUALITY or re.fullmatch(r"\d+(k|khz|hz)?", t):
            continue
        if t in _ACCENT:
            accent = accent or _ACCENT[t]
        elif t in _GENDER:
            gender = _GENDER[t]
        else:
            name.append(t)
    label = " ".join(w.capitalize() for w in name) or " ".join(w.capitalize() for w in tokens) or voice_id
    if accent and gender:
        return label, f"{accent}, {gender}"
    return label, accent or (f"{gender.capitalize()} voice" if gender else "")


def entry(item: Any) -> dict[str, str] | None:
    """One list entry as {id, name, description}: a bare id string is described from the id, an object keeps the name and description it carries."""
    given: dict[str, Any] = item if isinstance(item, dict) else {}
    voice_id = item if isinstance(item, str) else given.get("id") or given.get("voice_id") or given.get("name")
    if not (isinstance(voice_id, str) and 0 < len(voice_id) <= MAX_ID and voice_id.isprintable()):
        return None
    name, desc = describe(voice_id)
    given_name, given_desc = given.get("name"), given.get("description")
    if isinstance(given_name, str) and given_name.strip() and "_" not in given_name:
        name = given_name.strip()[:MAX_ID]
    if isinstance(given_desc, str) and given_desc.strip():
        desc = given_desc.strip()[:MAX_DESC]
    return {"id": voice_id, "name": name, "description": desc.replace("_", " ")}


def _clean(items: Any) -> tuple[dict[str, str], ...]:
    """Entries from a server reply or from tts_voices: strings or objects with an id, name, voice_id or description; never more than the page can show."""
    if isinstance(items, dict):
        items = items.get("voices", items.get("data", ()))
    out: list[dict[str, str]] = []
    for item in items if isinstance(items, list) else ():
        e = entry(item)
        if e is not None and all(e["id"] != o["id"] for o in out):
            out.append(e)
    return tuple(out[:MAX_VOICES])


def server_voices(
    tts_url: str, *, session: Any = None, timeout_s: float = 3.0, now: Callable[[], float] = time.monotonic
) -> tuple[dict[str, str], ...]:
    """The server's own list, cached for a minute; empty when it has none or does not answer."""
    hit = _cache.get(tts_url)
    if hit and now() - hit[0] < _TTL_S:
        return hit[1]
    base = tts_url.rstrip("/")
    url = base + "/audio/voices" if base.endswith("/v1") else base + "/v1/audio/voices"
    try:
        reply = (session or requests).get(url, timeout=timeout_s)
        reply.raise_for_status()
        voices = _clean(reply.json())
    except (requests.RequestException, ValueError):
        voices = ()
    _cache[tts_url] = (now(), voices)
    return voices


def voices_for(llm: Any, *, session: Any = None) -> Sequence[dict[str, str]]:
    """The list for this robot's speech set-up: the server's, else the configured one."""
    configured = _clean(list(getattr(llm, "tts_voices", None) or ()))  # strings or {id, name, description}
    url = getattr(llm, "tts_url", None)
    if url:
        return server_voices(url, session=session) or configured
    if configured:
        return configured
    if getattr(llm, "tts_engine", "piper") in ("kokoro", "kitten"):
        from maipai_bot_host.speech.kokoro_tts import voice_entries

        return voice_entries(llm.tts_engine)  # a fixed list: no model is loaded to show it
    from maipai_bot_host.speech import piper_voices

    installed = piper_voices.scan(piper_voices.voices_dir_for(llm))
    return tuple({"id": v.id, "name": v.name, "description": v.description} for v in installed) if len(installed) > 1 else ()
