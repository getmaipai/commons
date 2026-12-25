"""A ``pairing_flow.Send`` made of the standard library only, for a small body that has no ``requests``.

Each call carries the ``Origin`` header Home's cross-site check reads (the hub's own address). ``context`` is the TLS context
for a household certificate; it applies to calls to the hub only. A network fault raises ``OSError``/``URLError``; an HTTP
status is returned in the :class:`~maipai_bot_host.link.pairing_flow.Reply`, never raised, and the response body is read but
never put into a message.
"""

from __future__ import annotations

import json
import ssl
import urllib.error
import urllib.request

from maipai_bot_host.link.pairing_flow import Reply, Send, with_query


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    """Never follow a redirect: urllib would send the same body and query (a poll token, a device token) to the new address."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None  # the 3xx then surfaces as an HTTPError, which the sender returns as a Reply


def make_sender(context: ssl.SSLContext | None = None, opener=None) -> Send:
    opener = opener or urllib.request.build_opener(_NoRedirect, urllib.request.HTTPSHandler(context=context)).open

    def send(method: str, url: str, *, body: dict | None = None, params: dict[str, str] | None = None, timeout: float = 10.0) -> Reply:
        origin = url.split("/api/", 1)[0]
        data = json.dumps(body).encode() if body is not None else None
        headers = {"Origin": origin}
        if data is not None:
            headers["Content-Type"] = "application/json"
        request = urllib.request.Request(with_query(url, params), data=data, method=method, headers=headers)
        try:
            with opener(request, timeout=timeout) as response:
                return _reply(response.status, response.read(), response.headers.get("Set-Cookie", ""), response.headers.get("Date", ""))
        except urllib.error.HTTPError as exc:
            return _reply(exc.code, exc.read(), "", "")

    return send


def _reply(status: int, raw: bytes, set_cookie: str, date: str) -> Reply:
    try:
        parsed = json.loads(raw.decode("utf-8", "replace")) if raw.strip() else {}
    except json.JSONDecodeError:
        parsed = {}
    return Reply(status, parsed if isinstance(parsed, dict) else {}, set_cookie, date)
