"""One call to Home signed in as this bot: a lapsed sign-in (401) is renewed once.

``session`` is the body's: a ``cookie`` attribute (``name=value`` or None) and ``sign_in()``, which returns a new one. A
redirect is never followed, because urllib would send the session cookie to the new address. An HTTP error status is raised
as ``urllib.error.HTTPError`` and a network fault as ``OSError``, so each caller keeps its own words for them.
"""

from __future__ import annotations

import ssl
import urllib.error
import urllib.request
from typing import Any

from maipai_bot_host.link.plain_sender import _NoRedirect


def redirect_handler() -> urllib.request.HTTPRedirectHandler:
    return _NoRedirect()


def signed_request(
    session: Any,
    base: str,
    path: str,
    *,
    data: bytes | None = None,
    method: str = "GET",
    content_type: str | None = None,
    timeout: float = 10.0,
    context: ssl.SSLContext | None = None,
    opener: Any = None,
) -> tuple[int, bytes]:
    """``(status, body)`` of one call to ``base + path``. A second 401 is raised and leaves ``session.cookie`` empty."""
    send = opener or urllib.request.build_opener(redirect_handler(), urllib.request.HTTPSHandler(context=context)).open
    for attempt in (1, 2):
        headers = {"Origin": base, "Cookie": session.cookie or session.sign_in()}
        if content_type:
            headers["Content-Type"] = content_type
        request = urllib.request.Request(base + path, data=data, method=method, headers=headers)
        try:
            with send(request, timeout=timeout) as response:
                return int(response.status), response.read()
        except urllib.error.HTTPError as exc:
            if exc.code != 401:
                raise
            session.cookie = None
            if attempt == 2:
                raise
    raise AssertionError("unreachable")
