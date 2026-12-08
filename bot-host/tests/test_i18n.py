import json
from pathlib import Path

import pytest

from maipai_bot_host import i18n, i18n_tier1, identity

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
    # Version 0.7.0 set it to 101: every string true for any robot now uses @@bot@@ or @@command@@. What is left is true only for the
    # StackChan unit (flashing, the ESP32-S3 release check, its Wi-Fi hotspot name, its looks, its cloud, its doc titles) plus the English
    # sentences used as lookup keys. Removing those is the next step: they move to the StackChan repo.
    ceiling = 101
    count = 0
    for path in PKG.rglob("*"):
        if path.is_file() and path.suffix in (".py", ".json"):
            count += path.read_text(encoding="utf-8").count("StackChan")
    assert count <= ceiling, f"{count} bot-name strings, the ceiling is {ceiling}"


@pytest.fixture
def reachy(monkeypatch):
    monkeypatch.setattr(
        identity,
        "_current",
        identity.BotIdentity(command="reachy-mini", api_prefix="/api/reachy", settings_port_env="REACHY_PORT", product_name="Reachy Mini"),
    )


@pytest.fixture
def no_identity(monkeypatch):
    monkeypatch.setattr(identity, "_current", None)


def test_bot_name_token_is_filled_from_the_identity_in_every_language(reachy):
    for code in i18n.ALL_LANGUAGES:
        text = i18n.t(code, "settings.title")
        assert "Reachy Mini" in text and "StackChan" not in text and "@@" not in text, (code, text)
    assert i18n.t("en", "settings.title") == "Reachy Mini settings"
    assert i18n.t("es", "settings.title") == "Ajustes de Reachy Mini"


def test_command_token_is_filled_from_the_identity_in_every_language(reachy):
    for code in i18n.ALL_LANGUAGES:
        text = i18n.t(code, "settings.no_units")
        assert "reachy-mini pair" in text and "stackchan" not in text and "@@" not in text, (code, text)


def test_english_sentence_keys_use_the_token_too(reachy):
    assert i18n.t("en", "Switch on your StackChan and wait a moment.") == "Switch on your Reachy Mini and wait a moment."
    assert i18n.t("de", "Switch on your StackChan and wait a moment.") == "Schalten Sie Ihren Reachy Mini ein und warten Sie einen Moment."


def test_no_identity_gives_the_generic_wording(no_identity):
    assert i18n.t("en", "settings.title") == "robot settings"
    assert "robot pair" in i18n.t("en", "settings.no_units")
    for code in i18n.ALL_LANGUAGES:
        assert not any("@@" in v for v in i18n.catalog(code).values()), code


def test_identity_change_shows_at_once_and_nothing_is_cached(monkeypatch, reachy):
    assert i18n.t("en", "settings.title") == "Reachy Mini settings"
    other = identity.BotIdentity(command="bot", api_prefix="/api/bot", settings_port_env="BOT_PORT", product_name="Other Bot")
    monkeypatch.setattr(identity, "_current", other)
    assert i18n.t("en", "settings.title") == "Other Bot settings"
    assert i18n.catalog("en")["settings.title"] == "Other Bot settings"


def test_token_never_leaks_into_any_returned_catalog(reachy):
    for code in i18n.ALL_LANGUAGES:
        assert not [k for k, v in i18n.catalog(code).items() if "@@" in v], code
    for code in i18n_tier1.CODES:
        assert not [k for k, v in i18n_tier1.load(code).items() if "@@" in v], code


def test_names_with_braces_survive_str_format(monkeypatch):
    odd = identity.BotIdentity(command="b{x}", api_prefix="/api/b", settings_port_env="B_PORT", product_name="Bot {1}")
    monkeypatch.setattr(identity, "_current", odd)
    assert i18n.t("en", "settings.title") == "Bot {1} settings"
    monkeypatch.setitem(i18n.CATALOG["en"], "test.token_and_value", "@@bot@@ has {n}")
    assert i18n.t("en", "test.token_and_value", n=3) == "Bot {1} has 3"
