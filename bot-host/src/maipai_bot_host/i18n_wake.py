# ruff: noqa: E501
"""Page words for "Look around when I hear the wake word" (wake_look.py). English and Spanish; the other languages read English."""

from __future__ import annotations

EN = {
    "settings.ui.wake_look": "Look around when I hear the wake word",
    "settings.ui.wake_look_help": "A short head turn when you call it. Not while carried, locked or asleep.",
}
ES = {
    "settings.ui.wake_look": "Mirar a su alrededor cuando oiga la palabra de llamada",
    "settings.ui.wake_look_help": "Un giro corto de la cabeza cuando lo llamas. No mientras lo llevan, bloqueado o dormido.",
}
# French, German, Portuguese and Italian read English until a speaker writes them (the page asks for every key in every language).
CATALOGS: dict[str, dict[str, str]] = {"en": EN, "es": ES, "fr": EN, "de": EN, "pt": EN, "it": EN}
