"""Adds `source_evidence` to the turn stream: `EvidenceSession` wraps a `requests.Session` and a POST to the turn stream gets the
evidence from `provider()` added to its JSON body."""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

import requests

TURN_STREAM_PATH = "/api/turn/stream"


class EvidenceSession:
    def __init__(self, provider: Callable[[], dict[str, Any] | None], inner: requests.Session | None = None) -> None:
        self._provider = provider
        self._inner = inner or requests.Session()

    def post(self, url: str, **kwargs: Any) -> Any:
        body = kwargs.get("json")
        if url.endswith(TURN_STREAM_PATH) and isinstance(body, dict):
            evidence = self._provider()
            if evidence is not None:
                kwargs["json"] = {**body, "source_evidence": evidence}
        return self._inner.post(url, **kwargs)

    def __getattr__(self, name: str) -> Any:
        return getattr(self._inner, name)
