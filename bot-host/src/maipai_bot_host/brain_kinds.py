"""The brain kinds a person can pick, and what each one means for privacy.

Three kinds are always there: ``home``, ``own`` and ``local`` (MaiPai Mini AI). A fourth, ``stock``, is listed only when the bot's
identity declares ``BotIdentity.stock_brain``: the label and description come from it, so no bot name appears here. The kind ``stock``
is the route the host saves as ``brain_route = "hosted"`` (see ``brain_route``); this module only describes it.

When ``StockBrain.uses_cloud_service`` is true, choosing ``stock`` needs the person's consent to the notice. The record lives in the bot's
config file under ``[stock]``: ``consent_at`` (ISO 8601 UTC) and ``notice_version`` (the ``NOTICE_VERSION`` then).
Changing the notice text means raising ``NOTICE_VERSION``, which asks again. With the flag false nothing is asked and nothing is written.
"""

from __future__ import annotations

import tomllib
from datetime import UTC, datetime
from pathlib import Path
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
NOTICE_VERSION = 1  # carried by CLOUD_NOTICE: raise it when the notice text changes, and every person is asked again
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


def _record(config_path: Path) -> dict[str, Any]:
    """The ``[stock]`` table of the config file; empty when the file or table is missing or unreadable."""
    try:
        path = Path(config_path)
        table = tomllib.loads(path.read_text(encoding="utf-8")).get(STOCK, {}) if path.exists() else {}
    except (OSError, tomllib.TOMLDecodeError):
        return {}
    return table if isinstance(table, dict) else {}


def _given(config_path: Path) -> bool:
    record = _record(config_path)
    version = record.get("notice_version")
    return isinstance(version, int) and not isinstance(version, bool) and version == NOTICE_VERSION and bool(record.get("consent_at"))


def needs_consent(config_path: Path) -> bool:
    """True when the bot declares a stock brain that uses a cloud service and there is no record for the current ``NOTICE_VERSION``."""
    stock = stock_brain()
    return stock is not None and stock.uses_cloud_service and not _given(config_path)


def record_consent(config_path: Path, now: datetime | None = None) -> None:
    """Write ``consent_at`` (ISO 8601, UTC) and ``notice_version`` under ``[stock]``. Other lines of the file stay as they are."""
    from maipai_bot_host.brain_setup import modes  # imported here: brain_setup imports this module

    moment = (now or datetime.now(UTC)).astimezone(UTC).replace(microsecond=0)
    modes.set_values(Path(config_path), STOCK, {"consent_at": moment.isoformat().replace("+00:00", "Z"), "notice_version": NOTICE_VERSION})


def consent_state(config_path: Path) -> dict[str, Any]:
    """What a settings page needs: ``required`` (a confirm step is needed before choosing stock), ``given`` (a record for this
    notice version exists), ``notice`` (the text to show; "" when the flag is false) and ``notice_version``."""
    stock = stock_brain()
    uses_cloud = stock is not None and stock.uses_cloud_service
    return {
        "required": needs_consent(config_path),
        "given": uses_cloud and _given(config_path),
        "notice": CLOUD_NOTICE if uses_cloud else "",
        "notice_version": NOTICE_VERSION,
    }
