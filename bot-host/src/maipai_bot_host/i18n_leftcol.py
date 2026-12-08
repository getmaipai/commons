# ruff: noqa: E501
"""Words of the left column (settings_ui_p_leftcol.py, lane leftcol): the English sentence is the key, like i18n_welcome.

The robot selector says "No robot yet" with no robot, "Not connected" for a robot that is offline and has no address, and "Plug in another robot" as the last row of its list.
The tier 1 drafts are in i18n_tier1/<code>_leftcol.json. Placement: host."""

from __future__ import annotations

KEYS = [
    "No robot yet",
    "Not connected",
    "Plug in another robot",
]

_ES = [
    "Aún no hay robot",
    "No conectado",
    "Conectar otro robot",
]

_FR = [
    "Pas encore de robot",
    "Non connecté",
    "Brancher un autre robot",
]

_DE = [
    "Noch kein Roboter",
    "Nicht verbunden",
    "Weiteren Roboter anschließen",
]

_PT = [
    "Ainda sem robô",
    "Não conectado",
    "Conectar outro robô",
]

_IT = [
    "Ancora nessun robot",
    "Non connesso",
    "Collega un altro robot",
]

EN = {k: k for k in KEYS}
CATALOGS: dict[str, dict[str, str]] = {"en": EN}
for _code, _words in (("es", _ES), ("fr", _FR), ("de", _DE), ("pt", _PT), ("it", _IT)):
    CATALOGS[_code] = dict(zip(KEYS, _words, strict=True))
