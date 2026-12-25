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


def test_every_area_parses_and_page_counts_are_correct():
    assert [a["id"] for a in FILE["areas"]] == ["settings"]
    assert len(FILE["areas"][0]["sections"]) == 15
    assert sum(s["scope"] == "person" for s in FILE["areas"][0]["sections"]) == 6
    assert sum(s["scope"] == "household" for s in FILE["areas"][0]["sections"]) == 9
    for area in FILE["areas"]:
        SettingsArea.model_validate(area)


def test_registry_groups_are_once_or_not_placed():
    drawn = defaultdict(int)
    for area in FILE["areas"]:
        for section in area["sections"]:
            for card in section.get("cards", []):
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


def test_tab_view_and_audience_constraints_and_robot_detail():
    home = FILE["areas"][0]
    assert [s["id"] for s in home["sections"] if s["scope"] == "household"] == [
        "household",
        "privacy",
        "stack",
        "media",
        "home-voice",
        "search",
        "apps",
        "backups",
        "advanced",
    ]
    apps = next(s for s in home["sections"] if s["id"] == "apps")
    assert apps["detail"]["param"] == "id"
    assert [t["id"] for t in apps["detail"]["tabs"]] == [
        "overview",
        "behaviour",
        "access",
    ]
    stack = next(s for s in home["sections"] if s["id"] == "stack")
    assert [t["id"] for t in stack["tabs"]] == [
        "general",
        "models",
        "engines",
        "styles",
        "monitor",
        "maintain",
    ]
    media = next(s for s in home["sections"] if s["id"] == "media")
    assert [t["id"] for t in media["tabs"]] == ["pictures", "videos", "music"]
    assert "media-library" not in {t["id"] for t in media["tabs"]}


def test_legacy_map_covers_every_old_section_and_targets_existing_page_tabs():
    ids = [f"{x['old']['area']}/{x['old']['section']}" for x in LEGACY]
    assert len(ids) == len(set(ids))
    assert set(ids) == OLD_IDS
    for row in LEGACY:
        target = row.get("new") or row.get("replacement")
        if target is None:
            assert row.get("reason")
            continue
        area = next(a for a in FILE["areas"] if a["id"] == target["area"])
        page = next(s for s in area["sections"] if s["id"] == target["section"])
        if "new" in row and "tab" in target:
            assert target["tab"] in {t["id"] for t in page["tabs"]}
