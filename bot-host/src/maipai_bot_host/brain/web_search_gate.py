"""Lazy bridge to the optional web-search package. This module imports no package code."""

from __future__ import annotations

import sys
from collections.abc import Callable


class WebSearchGate:
    built_in_only = True

    def __init__(self, load_config: Callable[[], object], child_present: Callable[[], bool], route: Callable[[str], object] | None = None):
        self._load_config = load_config
        self._child_present = child_present
        self._route = route  # intent router: text -> Route or None; None keeps the regexes in the package
        self._handler = None

    def handle(self, text: str, speaker: str | None = None):
        try:
            config = self._load_config()
            from maipai_bot_host.brain.local_tools import built_in_model_active

            if not built_in_model_active(config) or not config.packages.web_search.enabled:
                self._handler = None
                for name in tuple(sys.modules):
                    if name == "maipai_packages.web_search" or name.startswith("maipai_packages.web_search."):
                        del sys.modules[name]
                    elif name == "ddgs" or name.startswith("ddgs."):
                        del sys.modules[name]
                return None
        except Exception:
            return None
        routed = self._route(text) if self._route is not None else None
        if routed is not None and routed.intent != "search":
            return None  # the router says this sentence needs no search (chat, a command or a local tool)
        from maipai_packages.web_search import WebSearch

        if self._handler is None:
            self._handler = WebSearch(child_present=self._child_present)
        if routed is None:
            return self._handler.handle(text, speaker)
        return self._handler.handle(text, speaker, forced=True)
