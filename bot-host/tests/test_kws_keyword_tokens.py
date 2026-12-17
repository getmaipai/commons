"""The committed keyword lines use tokens the pinned model has. One unknown token stops the whole spotter from loading."""

from __future__ import annotations

from maipai_bot_host.speech.kws import KEYWORDS_FILE, UNMUTE_KEYWORDS_FILE

# Rendered with sentencepiece from the pinned model's bpe.model (2026-12-17); the old lines used a "LIST" piece it lacks.
LISTEN_AGAIN = "▁LI S T EN ▁AGAIN @listen_again"
STOP_LISTENING = "▁ST O P ▁LI S T EN ING @stop_listening"


def test_the_listen_lines_match_the_models_own_tokenization():
    lines = KEYWORDS_FILE.read_text(encoding="utf-8").splitlines()
    assert LISTEN_AGAIN in lines and STOP_LISTENING in lines
    assert UNMUTE_KEYWORDS_FILE.read_text(encoding="utf-8").splitlines() == [LISTEN_AGAIN]
