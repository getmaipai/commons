import io
import urllib.error

import pytest

from maipai_bot_host.link import signed_request


class Session:
    def __init__(self, cookie="s=old"):
        self.cookie, self.signed = cookie, 0

    def sign_in(self):
        self.signed += 1
        self.cookie = f"s=new{self.signed}"
        return self.cookie


def opener(statuses, seen):
    def open_(request, timeout):
        seen.append(request)
        status = statuses.pop(0)
        if status >= 300:
            raise urllib.error.HTTPError(request.full_url, status, "no", {}, io.BytesIO(b""))
        reply = io.BytesIO(b"ok")
        reply.status = status
        return reply

    return open_


def call(session, statuses, seen, **kw):
    return signed_request.signed_request(session, "http://192.0.2.1:62910", "/api/tts", opener=opener(statuses, seen), **kw)


def test_renews_once_on_401():
    session, seen = Session(), []
    assert call(session, [401, 200], seen, data=b"x", method="POST") == (200, b"ok")
    assert [r.get_header("Cookie") for r in seen] == ["s=old", "s=new1"]
    assert seen[0].get_header("Origin") == "http://192.0.2.1:62910"


def test_second_401_raises_and_forgets_the_cookie():
    session, seen = Session(), []
    with pytest.raises(urllib.error.HTTPError):
        call(session, [401, 401], seen)
    assert len(seen) == 2 and session.cookie is None


def test_403_is_not_retried():
    session, seen = Session(), []
    with pytest.raises(urllib.error.HTTPError):
        call(session, [403], seen)
    assert len(seen) == 1 and session.signed == 0


def test_signs_in_when_there_is_no_cookie():
    session, seen = Session(cookie=None), []
    call(session, [200], seen)
    assert seen[0].get_header("Cookie") == "s=new1"


def test_default_opener_never_follows_a_redirect():
    assert signed_request.redirect_handler().redirect_request(None, None, 302, "", {}, "http://example.com") is None
