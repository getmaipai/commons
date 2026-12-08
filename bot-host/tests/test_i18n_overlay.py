import pytest

from maipai_bot_host import i18n, identity


@pytest.fixture(autouse=True)
def clean_overlays(monkeypatch):
    monkeypatch.setattr(i18n, "_OVERLAYS", {})
    monkeypatch.setattr(
        identity,
        "_current",
        identity.BotIdentity(command="reachy-mini", api_prefix="/api/reachy", settings_port_env="REACHY_PORT", product_name="Reachy Mini"),
    )


def test_overlay_adds_a_word_to_t_and_catalog():
    i18n.register_overlay("en", {"reachy.antennas": "Antennas"})
    assert i18n.t("en", "reachy.antennas") == "Antennas"
    assert i18n.catalog("en")["reachy.antennas"] == "Antennas"


def test_overlay_wins_over_the_base_word_for_that_language():
    i18n.register_overlay("de", {"settings.save": "Sichern"})
    assert i18n.t("de", "settings.save") == "Sichern"
    assert i18n.catalog("de")["settings.save"] == "Sichern"
    assert i18n.t("fr", "settings.save") != "Sichern"
    assert i18n.t("en", "settings.save") == "Save"


def test_english_overlay_fills_gaps_for_other_languages_like_the_base():
    i18n.register_overlay("en", {"reachy.antennas": "Antennas"})
    assert i18n.t("nl", "reachy.antennas") == "Antennas"
    assert i18n.catalog("pl")["reachy.antennas"] == "Antennas"
    i18n.register_overlay("nl", {"reachy.antennas": "Antennes"})
    assert i18n.t("nl", "reachy.antennas") == "Antennes"
    assert i18n.t("pl", "reachy.antennas") == "Antennas"


def test_english_overlay_overrides_a_base_english_word_but_not_a_translation():
    i18n.register_overlay("en", {"settings.save": "Keep"})
    assert i18n.t("en", "settings.save") == "Keep"
    assert i18n.t("fr", "settings.save") == i18n.CATALOG["fr"]["settings.save"]


def test_overlay_words_can_use_the_tokens_and_format_values():
    i18n.register_overlay("en", {"reachy.hello": "Hello from @@bot@@, {n} times"})
    assert i18n.t("en", "reachy.hello", n=2) == "Hello from Reachy Mini, 2 times"
    assert i18n.catalog("en")["reachy.hello"] == "Hello from Reachy Mini, {n} times"


def test_calling_again_with_the_same_words_is_harmless():
    words = {"reachy.antennas": "Antennas"}
    i18n.register_overlay("en", words)
    before = i18n.catalog("en")
    i18n.register_overlay("en", words)
    assert i18n.catalog("en") == before
    i18n.register_overlay("en", {"reachy.eyes": "Eyes"})
    assert i18n.t("en", "reachy.antennas") == "Antennas" and i18n.t("en", "reachy.eyes") == "Eyes"


def test_all_languages_is_unchanged_and_an_unknown_language_is_refused():
    before = i18n.ALL_LANGUAGES
    i18n.register_overlay("pt-BR", {"reachy.antennas": "Antenas"})
    assert i18n.ALL_LANGUAGES == before
    assert i18n.t("pt", "reachy.antennas") == "Antenas"
    with pytest.raises(ValueError, match="Unknown language"):
        i18n.register_overlay("xx", {"a": "b"})


def test_no_token_leaks_with_an_overlay_and_an_identity():
    i18n.register_overlay("en", {"reachy.title": "@@bot@@ page"})
    for code in i18n.ALL_LANGUAGES:
        assert not any("@@" in v for v in i18n.catalog(code).values()), code
