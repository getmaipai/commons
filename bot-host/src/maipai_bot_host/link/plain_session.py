"""A session made of the standard library only, for a small body that has no ``requests``.

It has the one call the shared posting code uses, ``post(url, params=, data=, headers=, timeout=)``, and answers with
``status_code`` and ``json()``, so it fits wherever that code takes ``session=``. ``context`` is the TLS context for a
household certificate. A redirect is never followed. An HTTP error status is returned, never raised; a network fault raises
``OSError`` (``urllib.error.URLError`` is one).
"""

from __future__ import annotations

import json
import ssl
import urllib.error
import urllib.request
from typing import Any

from maipai_bot_host.link.pairing_flow import with_query
from maipai_bot_host.link.plain_sender import _NoRedirect


class PlainResponse:
    def __init__(self, status_code: int, content: bytes) -> None:
        self.status_code, self.content = status_code, content

    def json(self) -> Any:
        """The body as JSON. Raises ValueError when it is not JSON, as ``requests`` does."""
        return json.loads(self.content.decode("utf-8", "replace"))


class PlainSession:
    def __init__(self, context: ssl.SSLContext | None = None, opener: Any = None) -> None:
        self._open = opener or urllib.request.build_opener(_NoRedirect, urllib.request.HTTPSHandler(context=context)).open

    def post(
        self,
        url: str,
        *,
        params: dict[str, Any] | None = None,
        data: bytes | str | None = None,
        headers: dict[str, str] | None = None,
        timeout: float = 10.0,
    ) -> PlainResponse:
        body = data.encode() if isinstance(data, str) else data
        query = {key: str(value) for key, value in params.items()} if params else None
        request = urllib.request.Request(with_query(url, query), data=body, method="POST", headers=dict(headers or {}))
        try:
            with self._open(request, timeout=timeout) as response:
                return PlainResponse(int(response.status), response.read())
        except urllib.error.HTTPError as exc:
            return PlainResponse(int(exc.code), exc.read())
