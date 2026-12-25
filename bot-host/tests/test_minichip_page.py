"""The shared Mini AI chip (settings_ui/p_minichip.py): the chip on the Home card that both bots drew. Names no bot, parses, reads the chip from the one shared route."""

from __future__ import annotations

import re
import shutil
import subprocess

import pytest

from maipai_bot_host import settings_ui

MODULE = settings_ui.shared("minichip")[0]


def test_it_names_no_bot_and_no_api_prefix() -> None:
    for text in (MODULE.JS, MODULE.CSS):
        assert not re.search(r"reachy|stackchan|/api/[a-z]", text, re.I)
    assert "__API__/brain/mini-ai" in MODULE.JS


def test_the_script_parses() -> None:
    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    result = subprocess.run(
        [node, "--check", "/dev/stdin"], input="async function _w(){" + MODULE.JS + "\n}", capture_output=True, text=True
    )
    assert result.returncode == 0, result.stderr


def test_it_defines_the_two_functions_the_home_pages_call() -> None:
    assert "function miniChipEl(k)" in MODULE.JS and "function miniChip(b)" in MODULE.JS
    assert ".mchip" in MODULE.CSS and ".mchip.failed .dotl" in MODULE.CSS


def test_the_words_are_translated() -> None:
    from maipai_bot_host import i18n_literals

    for code in ("en", "es", "fr", "de", "pt", "it"):
        for word in ("Updating", "Mini AI"):
            assert i18n_literals.CATALOGS[code][word], (code, word)
