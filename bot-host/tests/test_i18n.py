import json
from pathlib import Path

from maipai_bot_host import i18n, i18n_tier1

PKG = Path(i18n.__file__).parent


def test_unknown_or_empty_language_gives_english():
    assert i18n.normalize(None) == i18n.DEFAULT
    assert i18n.normalize("xx") == i18n.DEFAULT
    assert i18n.normalize("ES_mx") == "es"


def test_missing_key_falls_back_to_the_key_itself():
    assert i18n.t("fr", "no such key anywhere") == "no such key anywhere"


def test_catalog_fills_gaps_with_english():
    english = i18n.catalog("en")
    for code in i18n.ALL_LANGUAGES:
        assert set(i18n.catalog(code)) >= set(english)


def test_every_language_has_a_catalog_and_tier1_codes_are_listed():
    assert set(i18n.ALL_LANGUAGES) == set(i18n.CATALOG)
    assert set(i18n_tier1.CODES) <= set(i18n.ALL_LANGUAGES)


def test_data_files_ship_inside_the_package():
    # The wheel must carry the JSON word files, not only the Python (a clean install reads them).
    for code in i18n_tier1.CODES:
        assert i18n_tier1.files(code), f"no tier 1 files for {code}"
    assert list((PKG / "i18n_fill").glob("*.json"))


def test_word_files_are_valid_json_with_a_lang_and_strings():
    for path in (PKG / "i18n_tier1").glob("*.json"):
        data = json.loads(path.read_text(encoding="utf-8"))
        assert "lang" in data and isinstance(data["strings"], dict), path.name


def test_bot_names_in_the_catalogs_only_shrink():
    # Debt, 2026-12-08: the moved catalogs still name the first bot in some strings. Replace them with a bot-name token and lower this
    # number; it may never grow (a new bot adds its own words through its repo, not here).
    ceiling = 147
    count = 0
    for path in PKG.rglob("*"):
        if path.is_file() and path.suffix in (".py", ".json"):
            count += path.read_text(encoding="utf-8").count("StackChan")
    assert count <= ceiling, f"{count} bot-name strings, the ceiling is {ceiling}"
