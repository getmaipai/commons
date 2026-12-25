"""Every English catalog key has a tier 1 draft in all seven languages.

A shared page adds its words to the catalog in commons, so a bot that pins the new tag fails its own tier 1 test (every catalog key has a
draft) until commons carries the drafts. This test fails here, at the source, the day a key is added without them."""

from __future__ import annotations

import pytest

from maipai_bot_host import i18n, i18n_tier1


@pytest.mark.parametrize("code", list(i18n_tier1.CODES))
def test_every_catalog_key_has_a_tier_1_draft(code: str) -> None:
    missing = [key for key in i18n.CATALOG["en"] if not i18n.CATALOG[code].get(key)]
    groups = sorted({key.rsplit(".", 1)[0] for key in missing})
    assert not missing, (
        f"{code}: {len(missing)} catalog keys have no draft (first: {missing[:3]}; groups: {groups[:6]}). "
        f"Add them to src/maipai_bot_host/i18n_tier1/{code}_<name>.json."
    )
