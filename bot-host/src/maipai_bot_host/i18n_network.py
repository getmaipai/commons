# ruff: noqa: E501
"""Page words for the shared Network page (settings_ui/p_network.py). English and Spanish are written; the other languages read English until a speaker writes them.
Every key starts with ``settings.ui.nw.``."""

from __future__ import annotations

EN: dict[str, str] = {
    "nw.check": "Run a check",
    "nw.again": "Check again",
    "nw.checking": "Checking...",
    "nw.steps": "Each step",
    "nw.robots": "Robots",
    "nw.online": "Online",
    "nw.offline": "Offline",
    "nw.none": "No robot is paired yet. Pair a robot, then come back here.",
    "nw.computer": "This computer",
    "nw.address": "Address",
    "nw.away": "Away from home",
    "nw.status": "Status",
    "nw.id": "Robot ID",
    "nw.no_away": "This robot does not have an away connection. Use it on your home network.",
    "nw.phase.not_set_up": "Not set up",
    "nw.phase.joining": "Joining",
    "nw.phase.on": "On",
    "nw.phase.off": "Off",
}

ES: dict[str, str] = {
    "nw.check": "Hacer una comprobación",
    "nw.again": "Comprobar de nuevo",
    "nw.checking": "Comprobando...",
    "nw.steps": "Cada paso",
    "nw.robots": "Robots",
    "nw.online": "Conectado",
    "nw.offline": "Desconectado",
    "nw.none": "Todavía no hay ningún robot vinculado. Vincula un robot y vuelve aquí.",
    "nw.computer": "Este computador",
    "nw.address": "Dirección",
    "nw.away": "Fuera de casa",
    "nw.status": "Estado",
    "nw.id": "ID del robot",
    "nw.no_away": "Este robot no tiene conexión fuera de casa. Úsalo en tu red de casa.",
    "nw.phase.not_set_up": "Sin configurar",
    "nw.phase.joining": "Conectándose",
    "nw.phase.on": "Activado",
    "nw.phase.off": "Desactivado",
}

CATALOGS: dict[str, dict[str, str]] = {code: {f"settings.ui.{k}": v for k, v in (ES if code == "es" else EN).items()} for code in ("en", "es", "fr", "de", "pt", "it")}
