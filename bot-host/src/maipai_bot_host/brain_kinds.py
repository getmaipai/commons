"""The brain kinds a person can pick, and what each one means for privacy.

Three kinds are always there: ``home``, ``own`` and ``local`` (MaiPai Mini AI). A fourth, ``stock``, is listed only when the bot's
identity declares ``BotIdentity.stock_brain``: the label and description come from it, so no bot name appears here. The kind ``stock``
is the route the host saves as ``brain_route = "hosted"`` (see ``brain_route``); this module only describes it.
"""

from __future__ import annotations

from typing import Any

from maipai_bot_host import identity

STOCK = "stock"
BASE_KINDS: tuple[dict[str, str], ...] = (
    {"id": "home", "label": "MaiPai Home AI", "description": "Sends requests to a MaiPai Home hub on your network."},
    {"id": "own", "label": "Your own model", "description": "Connects to a model server and speech services that you run."},
    {
        "id": "local",
        "label": "MaiPai Mini AI",
        "description": "Downloads a language model and speech tools, then runs them on this computer.",
    },
)
CLOUD_NOTICE = "Conversations leave the home: your voice goes to the robot maker's cloud service."
ACCOUNT_LINE = "Needs an account with the robot maker."


def stock_brain() -> identity.StockBrain | None:
    """The configured bot's stock kind; None when it has none or no identity is configured."""
    current = identity._current
    return None if current is None else current.stock_brain


def kinds() -> list[dict[str, Any]]:
    """Each kind as a dict: id, label, description, notice (the privacy notice or ""), account_line ("" when none) and outside_address.
    The three base kinds come first and are unchanged; ``stock`` follows only when the identity declares one."""
    out: list[dict[str, Any]] = [{**kind, "notice": "", "account_line": "", "outside_address": False} for kind in BASE_KINDS]
    stock = stock_brain()
    if stock is not None:
        out.append(
            {
                "id": STOCK,
                "label": stock.label,
                "description": stock.description,
                "notice": CLOUD_NOTICE if stock.uses_cloud_service else "",
                "account_line": ACCOUNT_LINE if stock.needs_account else "",
                "outside_address": stock.uses_cloud_service,
            }
        )
    return out


def egress_kinds() -> list[str]:
    """The kinds that always talk to an address outside the home (the egress rule counts them). A base kind goes where the owner points it,
    so it is not listed here; only ``stock`` is, and only when its software uses a cloud service."""
    return [kind["id"] for kind in kinds() if kind["outside_address"]]
