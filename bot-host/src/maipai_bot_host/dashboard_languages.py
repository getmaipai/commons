"""The languages the dashboard itself can be shown in (the language switcher at the foot of the left navigation).

One entry per language of ``i18n.ALL_LANGUAGES``: the code, an emoji flag, the language's own name and whether it is a machine draft (the tier 1 languages,
which no native speaker has read yet: ``i18n_tier1.CODES``). A flag is two regional indicator letters, so there is no picture file and no network call; the
label (flag plus own name) is what a screen reader reads, and a flag never stands alone. This is the dashboard language, not the robot's: what the robot speaks
and shows is the Language row of Personalize. Placement: host dashboard. Upstream: none."""

from __future__ import annotations

from typing import Any

# code -> (flag country, own name). The six complete languages; the tier 1 drafts bring their own names from i18n_tier1.NATIVE.
SIX: dict[str, tuple[str, str]] = {
    "en": ("US", "English"),
    "es": ("ES", "Español"),
    "fr": ("FR", "Français"),
    "de": ("DE", "Deutsch"),
    "pt": ("PT", "Português"),
    "it": ("IT", "Italiano"),
}
TIER1_FLAGS: dict[str, str] = {"nl": "NL", "pl": "PL", "tr": "TR", "sv": "SE", "da": "DK", "nb": "NO", "cs": "CZ"}


def flag(country: str) -> str:
    """The emoji flag of a two letter country code: two regional indicator letters."""
    return "".join(chr(0x1F1E6 + ord(ch) - ord("A")) for ch in country.upper())


def entries() -> list[dict[str, Any]]:
    """Every dashboard language in catalog order: ``code``, ``flag``, ``native`` (its own name), ``label`` (flag and name) and ``draft``."""
    from maipai_bot_host import i18n, i18n_tier1

    out: list[dict[str, Any]] = []
    for code in i18n.ALL_LANGUAGES:
        country, native = SIX[code] if code in SIX else (TIER1_FLAGS[code], i18n_tier1.NATIVE[code])
        out.append({"code": code, "flag": flag(country), "native": native, "label": f"{flag(country)} {native}", "draft": code in i18n_tier1.CODES})
    return out
