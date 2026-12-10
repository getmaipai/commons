# ruff: noqa: E501
"""The host update channel (decision 38): check a signed release before anything is installed.

A release is a wheel, SHA256SUMS and SHA256SUMS.minisig (scripts/release.sh writes the list and its signature). The steps, in order:
the pinned key must be set, the minisign signature of SHA256SUMS must verify against it, and the wheel's SHA256 must equal the signed entry.
Only then is the wheel copied to a private folder and handed to the install path. Any failure raises ReleaseRefused with what went wrong and
what to do, and nothing has been installed, stopped or switched.

The signature check is plain Python (RFC 8032 Ed25519, minisign's "Ed" and prehashed "ED" modes), so the minisign program does not have to be installed.
Network: only when the person runs the update, only https to github.com (and the hosts GitHub redirects asset downloads to), never in the background."""

from __future__ import annotations

import base64
import binascii
import hashlib
import re
import urllib.error
import urllib.parse
import urllib.request
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path

from maipai_bot_host import identity

LIST_NAME, SIGNATURE_NAME = "SHA256SUMS", "SHA256SUMS.minisig"
LIST_LIMIT, SIGNATURE_LIMIT, WHEEL_LIMIT = 1024 * 1024, 4096, 300 * 1024 * 1024
NO_KEY_MESSAGE = "No update key is set. Add the release key to robot.toml under [update] host_key, then run the update again."
_NOTHING = "Nothing was installed and the host is still running the old version."
_SAFE_WHEEL = re.compile(r"^[A-Za-z0-9_][A-Za-z0-9_.+]*-[A-Za-z0-9_.!+]+(-[A-Za-z0-9_.]+)*\.whl$")
_LIST_LINE = re.compile(r"^([0-9a-fA-F]{64}) [ *](?:\./)?(.+)$")
Fetch = Callable[[str, int], bytes]  # (asset name, size limit in bytes) -> the bytes


class ReleaseRefused(Exception):
    """A release that cannot be trusted. The message says what went wrong and what to do."""


def repo() -> str:
    """The GitHub "owner/name" this bot's releases come from (``BotIdentity.repo``). Empty means the bot has no release channel: refused in plain words."""
    found = identity.current().repo.strip()
    if not found:
        raise ReleaseRefused(
            f"No release source is set for {identity.current().display_name}, so nothing was installed. Declare BotIdentity.repo (the GitHub owner/name), or give the folder of a downloaded release."
        )
    return found


def release_base() -> str:
    return f"https://github.com/{repo()}/releases/latest/download"


def __getattr__(name: str) -> str:  # REPO and RELEASE_BASE stay readable as module names; they come from the identity on each read
    if name == "REPO":
        return repo()
    if name == "RELEASE_BASE":
        return release_base()
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")


# Ed25519 (RFC 8032), verification only

_P = 2**255 - 19
_L = 2**252 + 27742317777372353535851937790883648493
_D = -121665 * pow(121666, _P - 2, _P) % _P
_SQRT_M1 = pow(2, (_P - 1) // 4, _P)


def _recover_x(y: int, sign: int) -> int | None:
    if y >= _P:
        return None
    x2 = (y * y - 1) * pow(_D * y * y + 1, _P - 2, _P) % _P
    if x2 == 0:
        return None if sign else 0
    x = pow(x2, (_P + 3) // 8, _P)
    if (x * x - x2) % _P:
        x = x * _SQRT_M1 % _P
    if (x * x - x2) % _P:
        return None
    return x if (x & 1) == sign else _P - x


_GY = 4 * pow(5, _P - 2, _P) % _P
_GX = _recover_x(_GY, 0) or 0
_BASE = (_GX, _GY, 1, _GX * _GY % _P)
_ZERO = (0, 1, 1, 0)


def _add(p: tuple[int, int, int, int], q: tuple[int, int, int, int]) -> tuple[int, int, int, int]:
    a = (p[1] - p[0]) * (q[1] - q[0]) % _P
    b = (p[1] + p[0]) * (q[1] + q[0]) % _P
    c = 2 * p[3] * q[3] * _D % _P
    d = 2 * p[2] * q[2] % _P
    e, f, g, h = b - a, d - c, d + c, b + a
    return (e * f % _P, g * h % _P, f * g % _P, e * h % _P)


def _mul(scalar: int, point: tuple[int, int, int, int]) -> tuple[int, int, int, int]:
    result = _ZERO
    while scalar:
        if scalar & 1:
            result = _add(result, point)
        point = _add(point, point)
        scalar >>= 1
    return result


def _same(p: tuple[int, int, int, int], q: tuple[int, int, int, int]) -> bool:
    return (p[0] * q[2] - q[0] * p[2]) % _P == 0 and (p[1] * q[2] - q[1] * p[2]) % _P == 0


def _decode(data: bytes) -> tuple[int, int, int, int] | None:
    y = int.from_bytes(data, "little")
    sign, y = y >> 255, y & ((1 << 255) - 1)
    x = _recover_x(y, sign)
    return None if x is None else (x, y, 1, x * y % _P)


def ed25519_verify(public: bytes, message: bytes, signature: bytes) -> bool:
    """True only for a valid Ed25519 signature of the message under the 32-byte public key."""
    if len(public) != 32 or len(signature) != 64:
        return False
    a, r = _decode(public), _decode(signature[:32])
    s = int.from_bytes(signature[32:], "little")
    if a is None or r is None or s >= _L:
        return False
    h = int.from_bytes(hashlib.sha512(signature[:32] + public + message).digest(), "little") % _L
    return _same(_mul(s, _BASE), _add(r, _mul(h, a)))


# minisign: public key and signature files


def parse_public_key(text: str) -> tuple[bytes, bytes]:
    """(key id, 32-byte key) from the bare `RW...` line or the whole minisign.pub file."""
    lines = [line.strip() for line in text.splitlines() if line.strip() and not line.strip().lower().startswith("untrusted comment:")]
    try:
        raw = base64.b64decode(lines[0], validate=True) if len(lines) == 1 else b""
    except (binascii.Error, ValueError):
        raw = b""
    if len(raw) != 42 or raw[:2] != b"Ed":
        raise ReleaseRefused(
            "The key under [update] host_key in robot.toml is not a minisign public key. Copy the line that starts with RW from the release's minisign.pub into host_key, then run the update again."
        )
    return raw[2:10], raw[10:]


def _signature_lines(data: bytes) -> tuple[bytes, bytes, bytes, bytes, bytes]:
    """(algorithm, key id, signature, trusted comment, global signature) of a .minisig file."""
    try:
        lines = data.decode("utf-8").splitlines()
        if len(lines) < 4 or not lines[0].startswith("untrusted comment:") or not lines[2].startswith("trusted comment:"):
            raise ValueError
        sig = base64.b64decode(lines[1].strip(), validate=True)
        glob = base64.b64decode(lines[3].strip(), validate=True)
        if len(sig) != 74 or len(glob) != 64:
            raise ValueError
    except (ValueError, binascii.Error):
        raise ReleaseRefused(
            f"{SIGNATURE_NAME} is not a minisign signature file, so the release cannot be checked. {_NOTHING} Download the release again, then run the update again."
        ) from None
    comment = lines[2][len("trusted comment:") :].lstrip(" ").encode("utf-8")
    return sig[:2], sig[2:10], sig[10:], comment, glob


def verify_minisign(host_key: str, message: bytes, signature_file: bytes) -> None:
    """Raise ReleaseRefused unless the minisign signature verifies against the pinned key (both the file signature and the trusted-comment signature)."""
    key_id, public = parse_public_key(host_key)
    alg, sig_id, sig, comment, global_sig = _signature_lines(signature_file)
    wrong = f"The signature on the release list does not verify against the key in robot.toml, so the release is not trusted. {_NOTHING} Check that host_key is the release key and download the release again; if it still fails, do not use it and report it."
    if sig_id != key_id or alg not in (b"Ed", b"ED"):
        raise ReleaseRefused(wrong)
    signed = hashlib.blake2b(message, digest_size=64).digest() if alg == b"ED" else message
    if not ed25519_verify(public, signed, sig) or not ed25519_verify(public, sig + comment, global_sig):
        raise ReleaseRefused(wrong)


# Fetching: a local release folder, or github.com


def local_fetcher(folder: Path) -> Fetch:
    def fetch(name: str, limit: int) -> bytes:
        path = folder / name
        if not path.is_file():
            raise ReleaseRefused(
                f"{name} is missing from the release folder {folder}. {_NOTHING} Download the whole release into one folder, then run the update again."
            )
        if path.stat().st_size > limit:
            raise ReleaseRefused(
                f"{name} in {folder} is too large to be part of a release. {_NOTHING} Download the release again, then run the update again."
            )
        return path.read_bytes()

    return fetch


def allowed_url(url: str) -> bool:
    """https only, no user name, and github.com or the hosts GitHub serves release assets from."""
    parts = urllib.parse.urlsplit(url)
    host = (parts.hostname or "").lower()
    return (
        parts.scheme == "https"
        and parts.username is None
        and parts.password is None
        and (host == "github.com" or host.endswith(".githubusercontent.com"))
    )


class _SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):  # noqa: ANN001
        if not allowed_url(newurl):
            raise urllib.error.URLError("redirected away from github.com")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def http_get(url: str, limit: int) -> bytes:
    """One https GET with a time limit and a size limit. Sends no cookies and no identifying header."""
    if not allowed_url(url):
        raise OSError("only https addresses on github.com are allowed")
    opener = urllib.request.build_opener(_SafeRedirect)
    request = urllib.request.Request(url, headers={"User-Agent": f"{identity.current().command}-host-update"})
    with opener.open(request, timeout=60) as response:
        data = response.read(limit + 1)
    if len(data) > limit:
        raise OSError("the download is larger than a release can be")
    return data


def github_fetcher(get: Callable[[str, int], bytes] = http_get) -> Fetch:
    """The latest release of the public repo. Assets are named in the signed list, so the wheel's name is never guessed."""

    def fetch(name: str, limit: int) -> bytes:
        try:
            return get(f"{release_base()}/{name}", limit)
        except (OSError, urllib.error.URLError) as error:
            raise ReleaseRefused(
                f"{name} could not be downloaded from github.com ({str(error)[:100]}). {_NOTHING} Check the network and that the latest release has this file, then run the update again."
            ) from error

    return fetch


# The release check


@dataclass(frozen=True)
class VerifiedRelease:
    name: str
    version: str
    sha256: str
    wheel: Path  # a private copy that has been checked; install this one


def _signed_wheels(listing: str) -> list[tuple[str, str]]:
    found = []
    for line in listing.splitlines():
        match = _LIST_LINE.match(line.rstrip("\r"))
        if match and match.group(2).endswith(".whl"):
            found.append((match.group(2), match.group(1).lower()))
    return found


def _not_newer(release: str, installed: str) -> bool | None:
    """True when `release` is not newer than `installed`, False when it is, None when either is not a version that can be compared."""
    try:
        from packaging.version import InvalidVersion, Version

        try:
            return Version(release) <= Version(installed)
        except InvalidVersion:
            return None
    except ImportError:  # packaging is not guaranteed: plain dotted numbers still compare
        if not (re.fullmatch(r"\d+(\.\d+)*", release) and re.fullmatch(r"\d+(\.\d+)*", installed)):
            return None
        pad = max(release.count("."), installed.count(".")) + 1
        as_numbers = lambda text: [*map(int, text.split(".")), *([0] * (pad - text.count(".") - 1))]  # noqa: E731
        return as_numbers(release) <= as_numbers(installed)


def check_newer(release: str, installed: str | None, allow_older: bool = False) -> None:
    """The downgrade guard: a validly signed release that is not newer than the installed host is refused unless the person asked for it."""
    if installed is None or allow_older:
        return
    if _not_newer(release, installed) is False:
        return
    raise ReleaseRefused(
        f"This release ({release}) is not newer than the installed host ({installed}). Nothing changed. Use --allow-older only to go back on purpose."
    )


def verify_release(host_key: str, fetch: Fetch, stage: Path, *, installed: str | None = None, allow_older: bool = False) -> VerifiedRelease:
    """Check a release and copy its wheel into `stage` (made only now, after every check passed except the final write). Raises ReleaseRefused.

    With `installed` (the running host's version) a release that is not newer is refused, before the wheel is downloaded, unless `allow_older`."""
    if not host_key.strip():
        raise ReleaseRefused(NO_KEY_MESSAGE)
    parse_public_key(host_key)
    listing_bytes = fetch(LIST_NAME, LIST_LIMIT)
    if len(listing_bytes) > LIST_LIMIT:
        raise ReleaseRefused(
            f"{LIST_NAME} is too large to be part of a release. {_NOTHING} Download the release again, then run the update again."
        )
    signature = fetch(SIGNATURE_NAME, SIGNATURE_LIMIT)
    verify_minisign(host_key, listing_bytes, signature)
    wheels = _signed_wheels(listing_bytes.decode("utf-8", "replace"))
    if not wheels:
        raise ReleaseRefused(
            f"The signed list names no wheel (a .whl file), so there is nothing to install. {_NOTHING} Use a release that carries the host wheel."
        )
    if len(wheels) > 1:
        raise ReleaseRefused(
            f"The signed list names more than one wheel, and the host cannot tell which to install. {_NOTHING} Use a release that carries one host wheel."
        )
    name, expected = wheels[0]
    if not _SAFE_WHEEL.match(name):
        raise ReleaseRefused(
            f"The signed list names a wheel file with an unsafe name ({name[:60]!r}). {_NOTHING} Do not use this release and report it."
        )
    check_newer(name.split("-")[1], installed, allow_older)
    data = fetch(name, WHEEL_LIMIT)
    if hashlib.sha256(data).hexdigest() != expected:
        raise ReleaseRefused(
            f"{name} does not match the signed SHA256 list, so it was changed or damaged. {_NOTHING} Download the release again, then run the update again."
        )
    stage.mkdir(parents=True, exist_ok=True, mode=0o700)
    target = stage / name
    target.write_bytes(data)
    return VerifiedRelease(name, name.split("-")[1], expected, target)
