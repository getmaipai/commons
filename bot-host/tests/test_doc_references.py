"""Every ``docs/...md`` path cited in bot-host source must exist.

A cited page is looked for under the repo root, the bot-host folder and ``bot-host/docs`` (where ``docs/user/x.md`` lives as ``bot-host/docs/user/x.md``).
``NOT_IN_THIS_REPO`` lists citations that predate this check and point at pages kept in a bot repo; the list may only shrink: a new missing page fails the test."""

from __future__ import annotations

import re
from pathlib import Path

BOT_HOST = Path(__file__).resolve().parents[1]
ROOT = BOT_HOST.parent
PATTERN = re.compile(r"docs/[\w/.-]+\.md")

NOT_IN_THIS_REPO = {
    "docs/BACKLOG.md",
    "docs/design/duplex-wire-messages.md",
    "docs/design/intent-router.md",
    "docs/design/languages.md",
    "docs/design/mini-models.md",
    "docs/design/mini-personality.md",
    "docs/design/mini-updates.md",
    "docs/design/spelling-aliases.md",
    "docs/design/stop-words.md",
    "docs/design/voices.md",
    "docs/dev.md",
    "docs/dev/design-vision-still-image-2026-09-28.md",
    "docs/dev/measure-runbook.md",
    "docs/dev/measurements.md",
    "docs/dev/offline-ladder-unit-checks.md",
    "docs/dev/reachy-mini-gap-audit-2026-09-27.md",
    "docs/dev/robot-streaming-turn-2026-09-28.md",
    "docs/plan/cloud-brain-firmware-test.md",
    "docs/plan/languages-tiers.md",
    "docs/plan/minimal-stack.md",
    "docs/plan/service-and-supervision.md",
}


def _exists(ref: str) -> bool:
    rest = ref.removeprefix("docs/")
    return any(p.is_file() for p in (ROOT / ref, BOT_HOST / ref, BOT_HOST / "docs" / rest))


def test_cited_docs_exist() -> None:
    missing: dict[str, str] = {}
    for py in sorted((BOT_HOST / "src").rglob("*.py")):
        for ref in set(PATTERN.findall(py.read_text(encoding="utf-8"))):
            if ref not in NOT_IN_THIS_REPO and not _exists(ref):
                missing[ref] = str(py.relative_to(BOT_HOST))
    assert not missing, f"cited docs that do not exist: {missing}"
