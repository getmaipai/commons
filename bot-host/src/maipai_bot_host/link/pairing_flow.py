"""The hub pairing protocol, with no transport: ask for a code, wait for approval, redeem the device token for a session.

ONE definition of the routes, the request body, the statuses and the plain-words errors. A bot supplies only ``send``: one
callable that makes the HTTP call and returns a :class:`Reply`. It never raises for an HTTP status, only for a network fault,
and it never follows a redirect (a redirect would send a token to another address). ``HubLinkClient`` supplies a ``requests``
sender; a small body with only the standard library supplies ``plain_sender.make_sender``.

The flow never reads or writes a file and never logs. A secret (the enrollment code, the poll token, the device token) is a
value passed in and out, and no error sentence carries a response body. One known exposure: the poll token travels as a GET
query parameter because the hub's route requires it, so it can appear in a hub or proxy access log. It is single use and
dies with its code.
"""

from __future__ import annotations

import ipaddress
import time
import urllib.parse
from collections.abc import Callable
from dataclasses import dataclass

CODE_PATH = "/api/auth/quick-connect/code"
POLL_PATH = "/api/auth/quick-connect/poll"
REDEEM_PATH = "/api/auth/devices/redeem"
KIND = "robot"
POLL_INTERVAL_S = 2.0
LEASE_PORTS = range(62900, 63000)  # the control ports Add a robot leases

# What a fault says when Home itself is gone (not a pairing or settings mistake): used to tell "try again later" from "fix it".
UNREACHABLE_PREFIXES = ("could not reach MaiPai Home at", "could not reach Home at", "Home answered 5")


@dataclass(frozen=True)
class Reply:
    """What one call to Home came back with. ``body`` is the parsed JSON object, ``{}`` when there was none."""

    status: int
    body: dict
    set_cookie: str = ""
    date: str = ""  # the HTTP Date header, for a bot that measures its clock drift against Home


# send(method, url, *, body=None, params=None, timeout=10.0) -> Reply
Send = Callable[..., Reply]
VerifyIdentity = Callable[[str], None]


class HttpStatusError(RuntimeError):
    """Home answered a status the flow did not expect. The text names the route and status, never the body."""

    def __init__(self, status: int, path: str) -> None:
        self.status, self.path = status, path
        super().__init__(f"Home answered {status} on {path}; check Home and retry")


class Revoked(HttpStatusError):
    """The redeem got 401 or 403: the device token is dead. Only a new pairing replaces it."""


class UnexpectedReply(RuntimeError):
    """Home answered 200 but not with what pairing needs (no JSON, or a field missing). Names the route, never the body."""

    def __init__(self, path: str) -> None:
        super().__init__(f"Home answered {path} with something other than the pairing reply; check that this is MaiPai Home and retry")


class CodeExpired(RuntimeError):
    def __init__(self) -> None:
        super().__init__("the pairing code expired before anyone approved it; pair again and approve it in Home within five minutes")


class ApprovalTimedOut(RuntimeError):
    def __init__(self, seconds: float) -> None:
        super().__init__(f"Home did not approve the code within {seconds:.0f} seconds; pair again and approve it in Home")


class NoSessionCookie(RuntimeError):
    def __init__(self) -> None:
        super().__init__("Home redeemed the token but sent no session cookie; check the Home session settings and retry")


def _field(reply: Reply, name: str, path: str) -> str:
    """A field Home must send. Missing means Home (or something in front of it) answered with the wrong kind of page."""
    value = reply.body.get(name)
    if not value:
        raise UnexpectedReply(path)
    return str(value)


def unreachable(why: str) -> bool:
    return why.startswith(UNREACHABLE_PREFIXES)


def code_body(label: str, capabilities: list[str] | None, pairing_secret: str | None = None) -> dict:
    """The body of the code request. ``pairing_secret`` is the Add a robot enrollment code, taken as a string (file reading and
    its permission checks belong to the caller)."""
    body: dict = {"label": label, "kind": KIND, "capabilities": list(capabilities or [])}
    if pairing_secret is not None:
        body["pairing_secret"] = pairing_secret
    return body


def request_code(
    send: Send, base: str, *, label: str, capabilities: list[str] | None = None, pairing_secret: str | None = None, timeout: float = 10.0
) -> tuple[str, str]:
    """Ask Home for a pairing code. Returns ``(code, poll_token)``."""
    reply = send("POST", f"{base}{CODE_PATH}", body=code_body(label, capabilities, pairing_secret), timeout=timeout)
    if not 200 <= reply.status < 300:
        raise HttpStatusError(reply.status, CODE_PATH)
    return _field(reply, "code", CODE_PATH), _field(reply, "poll_token", CODE_PATH)


def wait_for_approval(
    send: Send,
    base: str,
    poll_token: str,
    *,
    timeout_s: float,
    interval_s: float = POLL_INTERVAL_S,
    timeout: float = 10.0,
    sleep: Callable[[float], None] | None = None,
    monotonic: Callable[[], float] | None = None,
) -> str:
    """Poll until Home approves the code, then return the device token. Always asks once, even with no time left."""
    sleep, monotonic = sleep or time.sleep, monotonic or time.monotonic  # looked up now, so a test can patch ``time``
    deadline = monotonic() + timeout_s
    while True:
        reply = send("GET", f"{base}{POLL_PATH}", params={"poll_token": poll_token}, timeout=timeout)
        if not 200 <= reply.status < 300:
            raise HttpStatusError(reply.status, POLL_PATH)
        status = str(reply.body.get("status", ""))
        if status == "approved":
            return _field(reply, "device_token", POLL_PATH)
        if status == "expired":
            raise CodeExpired
        if monotonic() >= deadline:
            raise ApprovalTimedOut(timeout_s)
        sleep(interval_s)


def redeem(send: Send, base: str, device_token: str, verify_identity: VerifyIdentity, *, timeout: float = 10.0) -> Reply:
    """Trade the device token for a session. ``verify_identity(base)`` runs first and is required, so no caller can leave the
    check out by omission; a body with nothing to verify passes an explicit no-op that says why. It raises to refuse."""
    verify_identity(base)
    reply = send("POST", f"{base}{REDEEM_PATH}", body={"token": device_token}, timeout=timeout)
    if reply.status in (401, 403):
        raise Revoked(reply.status, REDEEM_PATH)
    if not 200 <= reply.status < 300:
        raise HttpStatusError(reply.status, REDEEM_PATH)
    return reply


def cookie_line(reply: Reply) -> str:
    """The session cookie as ``name=value`` from a redeem reply."""
    line = reply.set_cookie.split(";", 1)[0].strip()
    if not line or "=" not in line:
        raise NoSessionCookie
    return line


TAILNET_V4 = ipaddress.ip_network("100.64.0.0/10")


def _plain_http_is_safe(host: str) -> bool:
    """Plain http only where the path is encrypted or never leaves the machine: a tailnet address (WireGuard) or loopback."""
    if host == "localhost":
        return True
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        return False
    return address.is_loopback or address in TAILNET_V4


def leased_url(address: str, control_port: int) -> str:
    """The control address Add a robot hands out: plain http, so only for a tailnet or loopback address (the tailnet encrypts it; any
    other address is refused), and a leased port. IPv6 is not supported yet."""
    host = address.strip().removeprefix("https://").removeprefix("http://").rstrip("/")
    if not host or "/" in host or ":" in host:
        raise ValueError(
            f"the address wants the bare address from Add a robot, such as 100.64.0.1, not {address!r}; copy it again and retry"
        )
    if control_port not in LEASE_PORTS:
        raise ValueError(f"the control port {control_port} is outside 62900 to 62999; copy the control port from Add a robot and retry")
    if not _plain_http_is_safe(host):
        raise ValueError(
            f"the address {host!r} is not a tailnet or loopback address, so plain http to it would cross the network unencrypted; "
            "copy the tailnet address (100.64.0.0 to 100.127.255.255) from Add a robot and retry"
        )
    return f"http://{host}:{control_port}"


def with_query(url: str, params: dict[str, str] | None) -> str:
    """``url`` with ``params`` as a query string, for a sender that has no params argument."""
    return f"{url}?{urllib.parse.urlencode(params)}" if params else url
