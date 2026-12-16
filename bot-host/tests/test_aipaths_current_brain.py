"""The AI page honors a bot-supplied current brain (``BRAIN_NOW``): a bot that knows what it really runs says so, and the page marks that path "In use now", or none."""

from __future__ import annotations

from maipai_bot_host.settings_ui import p_aipaths

JS = p_aipaths.JS


def test_the_seam_is_declared_and_defaults_to_none() -> None:
    assert "let BRAIN_NOW=null;" in JS


def test_the_page_asks_the_bot_before_it_marks_a_path_in_use() -> None:
    assert "const NOW=typeof BRAIN_NOW==='function'?await BRAIN_NOW():null;" in JS
    assert "const act=()=>NOW?(NOW.path||null):" in JS  # a bot answer wins, an empty path marks nothing
    assert "B.was==='stock'?'stock'" in JS  # without a bot answer the old rule is unchanged


def test_the_page_names_what_the_bot_runs_when_no_path_matches() -> None:
    assert "aipnow" in JS and "NOW.label" in JS
