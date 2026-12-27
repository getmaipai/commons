"""Python mirror of central settings area/tab structure checks."""

import json
from collections import defaultdict
from pathlib import Path

from gen.py.settings_area_schema import SettingsArea

ROOT = Path(__file__).resolve().parents[2]
SETTINGS = ROOT / "settings"
FILE = json.loads((SETTINGS / "areas.json").read_text())
REGISTRY = json.loads((SETTINGS / "keys.json").read_text())
LEGACY = json.loads((SETTINGS / "legacy-sections.json").read_text())["mappings"]
OLD_IDS = {
    f"{area}/{section}"
    for area, sections in {
        "home": [
            "general",
            "people",
            "search",
            "integrations",
            "ai",
            "pictures",
            "commands",
            "voices",
            "robot",
            "reference-library",
            "media-library",
            "storage",
            "maintenance",
            "privacy",
            "developer",
            "network",
            "coding",
        ],
        "account": [
            "profile",
            "appearance",
            "notifications",
            "voice",
            "pictures",
            "data",
            "device",
            "robot",
            "developer",
            "coding",
        ],
        "chat": [
            "general",
            "personalization",
            "skills",
            "shortcuts",
            "voice",
            "notifications",
            "memories",
            "parental-controls",
            "household",
        ],
    }.items()
    for section in sections
} | {"home/home", "account/account"}


PERSON_PAGES = ["account", "look", "assistant", "notifications", "privacy-memory"]
HOUSEHOLD_PAGES = ["people-safety", "ai-media", "devices", "connections", "system"]
# Section ids of the fifteen-page menu. legacy-sections.json still points at
# them; Home forwards each one to its place in the ten-page menu.
RETIRED_PAGES = {
    "profile",
    "appearance",
    "voice",
    "data",
    "chat",
    "household",
    "privacy",
    "stack",
    "media",
    "home-voice",
    "search",
    "apps",
    "backups",
    "advanced",
}


def test_every_area_parses_and_page_counts_are_correct():
    assert [a["id"] for a in FILE["areas"]] == ["settings"]
    sections = FILE["areas"][0]["sections"]
    assert [s["id"] for s in sections if s["scope"] == "person"] == PERSON_PAGES
    assert [s["id"] for s in sections if s["scope"] == "household"] == HOUSEHOLD_PAGES
    assert len(sections) == 10
    for area in FILE["areas"]:
        SettingsArea.model_validate(area)


def test_registry_groups_are_once_or_not_placed():
    drawn = defaultdict(int)
    for area in FILE["areas"]:
        for section in area["sections"]:
            pages = section.get("pages", [])
            paged = [card for page in pages for card in page.get("cards", [])]
            for card in section.get("cards", []) + paged:
                if card.get("group"):
                    drawn[(card["scope"], card["group"])] += 1
                for group in card.get("groups", []):
                    drawn[(card["scope"], group)] += 1
    for card in FILE.get("device_cards", []):
        drawn[(card["scope"], card["group"])] += 1
    parked = {(n["scope"], n["group"]) for n in FILE["not_placed"]}
    groups = {(k["scope"], k["lives_in"]) for k in REGISTRY}
    assert groups == set(drawn) | parked
    assert all(drawn[g] + (g in parked) == 1 for g in groups)


def test_no_page_has_tabs_and_a_device_has_a_detail_page():
    sections = FILE["areas"][0]["sections"]
    assert not any(s.get("tabs") for s in sections)
    devices = next(s for s in sections if s["id"] == "devices")
    assert devices["detail"]["param"] == "id"
    assert [t["id"] for t in devices["detail"]["tabs"]] == [
        "overview",
        "behaviour",
        "access",
    ]


def test_legacy_map_covers_every_old_section_and_targets_known_pages():
    ids = [f"{x['old']['area']}/{x['old']['section']}" for x in LEGACY]
    assert len(ids) == len(set(ids))
    assert set(ids) == OLD_IDS
    for row in LEGACY:
        target = row.get("new") or row.get("replacement")
        if target is None:
            assert row.get("reason")
            continue
        assert target["area"] == "settings"
        assert target["section"] in RETIRED_PAGES | set(PERSON_PAGES + HOUSEHOLD_PAGES)
