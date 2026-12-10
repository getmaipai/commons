# ruff: noqa: E501
"""The host update channel (decision 38): the signed GitHub release of the public repo.

A release is a wheel, SHA256SUMS and SHA256SUMS.minisig. The host checks the minisign signature against the key pinned in robot.toml
(`[update] host_key`), then the wheel's SHA256 against the signed list, and only then hands the wheel to the install path.
Everything runs on a generated key, a temporary release folder and a fake downloader: no network."""

from __future__ import annotations

import base64
import hashlib
import shutil
import subprocess
from pathlib import Path

import pytest

from maipai_bot_host import host_release, host_update, identity
from maipai_bot_host.host_release import (
    _BASE,
    _L,
    NO_KEY_MESSAGE,
    ReleaseRefused,
    allowed_url,
    ed25519_verify,
    github_fetcher,
    local_fetcher,
    parse_public_key,
    verify_minisign,
    verify_release,
)

pytestmark = pytest.mark.usefixtures("bot")  # each test runs once with StackChan's identity and once with Reachy's

WHEEL = "maipai_bot-1.2.3-py3-none-any.whl"
WHEEL_BYTES = b"PK-pretend-wheel-bytes" * 50


def _encode(point: tuple[int, int, int, int]) -> bytes:
    p = host_release._P
    zinv = pow(point[2], p - 2, p)
    x, y = point[0] * zinv % p, point[1] * zinv % p
    return (y | ((x & 1) << 255)).to_bytes(32, "little")


def ed25519_sign(seed: bytes, message: bytes) -> tuple[bytes, bytes]:
    """(public key, signature): RFC 8032 section 5.1.6, so the tests need neither OpenSSL nor a crypto package."""
    h = hashlib.sha512(seed).digest()
    a = int.from_bytes(h[:32], "little")
    a &= (1 << 254) - 8
    a |= 1 << 254
    public = _encode(host_release._mul(a, _BASE))
    r = int.from_bytes(hashlib.sha512(h[32:] + message).digest(), "little") % _L
    big_r = _encode(host_release._mul(r, _BASE))
    k = int.from_bytes(hashlib.sha512(big_r + public + message).digest(), "little") % _L
    return public, big_r + ((r + k * a) % _L).to_bytes(32, "little")


class Key:
    """An Ed25519 key made from a seed, plus a minisign-format signer for it."""

    def __init__(self, tmp: Path, name: str = "k") -> None:
        self.seed = hashlib.sha256(name.encode()).digest()
        self.public = ed25519_sign(self.seed, b"")[0]
        self.key_id = hashlib.sha256(name.encode()).digest()[:8]

    def sign(self, data: bytes) -> bytes:
        return ed25519_sign(self.seed, data)[1]

    def public_text(self) -> str:
        body = base64.b64encode(b"Ed" + self.key_id + self.public).decode()
        return f"untrusted comment: minisign public key: TEST\n{body}\n"

    def public_line(self) -> str:
        return self.public_text().splitlines()[1]

    def minisig(self, message: bytes, *, prehashed: bool = True, comment: str = "timestamp:1 file:SHA256SUMS") -> bytes:
        signed = hashlib.blake2b(message, digest_size=64).digest() if prehashed else message
        sig = self.sign(signed)
        alg = b"ED" if prehashed else b"Ed"
        line = base64.b64encode(alg + self.key_id + sig).decode()
        global_sig = base64.b64encode(self.sign(sig + comment.encode())).decode()
        return f"untrusted comment: signature from minisign secret key\n{line}\ntrusted comment: {comment}\n{global_sig}\n".encode()


def make_release(folder: Path, key: Key, *, wheel_bytes: bytes = WHEEL_BYTES, prehashed: bool = True) -> Path:
    """A release folder as scripts/release.sh writes the list: `hash  ./name` lines, sorted, then signed."""
    folder.mkdir(parents=True, exist_ok=True)
    (folder / WHEEL).write_bytes(wheel_bytes)
    (folder / "notes.txt").write_text("release notes\n")
    lines = "".join(f"{hashlib.sha256((folder / n).read_bytes()).hexdigest()}  ./{n}\n" for n in sorted([WHEEL, "notes.txt"]))
    (folder / "SHA256SUMS").write_text(lines)
    (folder / "SHA256SUMS.minisig").write_bytes(key.minisig(lines.encode(), prehashed=prehashed))
    return folder


@pytest.fixture
def key(tmp_path):
    return Key(tmp_path, "release")


@pytest.fixture
def release(tmp_path, key):
    return make_release(tmp_path / "rel", key)


def verify(folder: Path, key: Key | str, tmp_path: Path):
    host_key = key if isinstance(key, str) else key.public_text()
    return verify_release(host_key, local_fetcher(folder), tmp_path / "stage")


# The verifier itself


def test_ed25519_matches_the_rfc_8032_vector_for_the_empty_message():
    public = bytes.fromhex("d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a")
    sig = bytes.fromhex(
        "e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b"
    )
    assert ed25519_verify(public, b"", sig)
    assert not ed25519_verify(public, b"x", sig)
    assert not ed25519_verify(public, b"", sig[:-1] + bytes([sig[-1] ^ 1]))
    assert not ed25519_verify(public, b"", sig[:10])


def test_the_test_signer_matches_the_rfc_8032_vector_for_the_empty_message():
    seed = bytes.fromhex("9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60")
    public, sig = ed25519_sign(seed, b"")
    assert public.hex() == "d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a"
    assert (
        sig.hex()
        == "e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b"
    )


def test_a_signature_from_the_test_signer_and_a_changed_message_does_not(tmp_path, key):
    sig = key.sign(b"hello")
    assert ed25519_verify(key.public, b"hello", sig)
    assert not ed25519_verify(key.public, b"hellp", sig)


@pytest.mark.parametrize("prehashed", [True, False])
def test_both_minisign_signature_modes_verify(tmp_path, key, prehashed):
    verify_minisign(key.public_text(), b"list\n", key.minisig(b"list\n", prehashed=prehashed))


def test_the_key_can_be_given_as_the_bare_line_or_the_whole_pub_file(key):
    assert parse_public_key(key.public_line()) == parse_public_key(key.public_text())


def test_a_key_that_is_not_a_minisign_key_is_refused_with_what_to_do():
    with pytest.raises(ReleaseRefused) as err:
        parse_public_key("not a key")
    assert "host_key" in str(err.value) and "minisign.pub" in str(err.value)


@pytest.mark.skipif(shutil.which("minisign") is None, reason="the minisign program is not installed")
def test_a_signature_made_by_the_real_minisign_program_verifies(tmp_path):
    secret, public = tmp_path / "m.key", tmp_path / "m.pub"
    subprocess.run(["minisign", "-G", "-W", "-f", "-p", str(public), "-s", str(secret)], check=True, capture_output=True)
    message = tmp_path / "SHA256SUMS"
    message.write_text("abc  ./x\n")
    subprocess.run(
        ["minisign", "-S", "-s", str(secret), "-m", str(message), "-x", str(tmp_path / "SHA256SUMS.minisig")],
        check=True,
        capture_output=True,
    )
    sig = (tmp_path / "SHA256SUMS.minisig").read_bytes()
    verify_minisign(public.read_text(), message.read_bytes(), sig)
    with pytest.raises(ReleaseRefused):
        verify_minisign(public.read_text(), b"abd  ./x\n", sig)


# The release check


def test_a_good_release_is_verified_and_the_wheel_is_staged(tmp_path, key, release):
    got = verify(release, key, tmp_path)
    assert got.name == WHEEL and got.version == "1.2.3"
    assert got.wheel.read_bytes() == WHEEL_BYTES and got.wheel.parent == tmp_path / "stage"
    assert got.sha256 == hashlib.sha256(WHEEL_BYTES).hexdigest()


def test_an_empty_host_key_is_refused_before_anything_is_read(tmp_path, release):
    calls: list[str] = []

    def fetch(name, limit):
        calls.append(name)
        return b""

    with pytest.raises(ReleaseRefused) as err:
        verify_release("  ", fetch, tmp_path / "stage")
    assert str(err.value) == "No update key is set. Add the release key to robot.toml under [update] host_key, then run the update again."
    assert str(err.value) == NO_KEY_MESSAGE and calls == []


def test_a_release_signed_by_another_key_is_refused(tmp_path, release):
    other = Key(tmp_path, "other")
    with pytest.raises(ReleaseRefused) as err:
        verify(release, other, tmp_path)
    assert "key" in str(err.value) and "Nothing was installed" in str(err.value)
    assert not (tmp_path / "stage").exists()


def test_a_key_with_the_right_id_but_different_bytes_is_refused(tmp_path, key, release):
    other = Key(tmp_path, "other")
    other.key_id = key.key_id
    with pytest.raises(ReleaseRefused):
        verify(release, other, tmp_path)


def test_a_tampered_list_is_refused(tmp_path, key, release):
    sums = release / "SHA256SUMS"
    sums.write_text(sums.read_text().replace(hashlib.sha256(WHEEL_BYTES).hexdigest(), "0" * 64))
    with pytest.raises(ReleaseRefused) as err:
        verify(release, key, tmp_path)
    assert "signature" in str(err.value) and "Nothing was installed" in str(err.value)


def test_a_tampered_trusted_comment_is_refused(tmp_path, key, release):
    sig = release / "SHA256SUMS.minisig"
    sig.write_bytes(sig.read_bytes().replace(b"timestamp:1", b"timestamp:2"))
    with pytest.raises(ReleaseRefused):
        verify(release, key, tmp_path)


def test_a_wheel_that_does_not_match_the_signed_hash_is_refused_and_not_staged(tmp_path, key, release):
    (release / WHEEL).write_bytes(WHEEL_BYTES + b"x")
    with pytest.raises(ReleaseRefused) as err:
        verify(release, key, tmp_path)
    assert "does not match" in str(err.value) and "download" in str(err.value).lower()
    assert not (tmp_path / "stage" / WHEEL).exists()


@pytest.mark.parametrize("missing", ["SHA256SUMS", "SHA256SUMS.minisig", WHEEL])
def test_a_missing_asset_is_refused_and_named(tmp_path, key, release, missing):
    (release / missing).unlink()
    with pytest.raises(ReleaseRefused) as err:
        verify(release, key, tmp_path)
    assert missing in str(err.value) and "Nothing was installed" in str(err.value)


def test_a_signed_list_with_no_wheel_is_refused(tmp_path, key):
    folder = tmp_path / "rel"
    folder.mkdir()
    lines = f"{'a' * 64}  ./notes.txt\n"
    (folder / "SHA256SUMS").write_text(lines)
    (folder / "SHA256SUMS.minisig").write_bytes(key.minisig(lines.encode()))
    with pytest.raises(ReleaseRefused) as err:
        verify(folder, key, tmp_path)
    assert "wheel" in str(err.value)


def test_a_signed_list_with_two_wheels_is_refused(tmp_path, key):
    folder = tmp_path / "rel"
    folder.mkdir()
    lines = f"{'a' * 64}  ./a-1-py3-none-any.whl\n{'b' * 64}  ./b-1-py3-none-any.whl\n"
    (folder / "SHA256SUMS").write_text(lines)
    (folder / "SHA256SUMS.minisig").write_bytes(key.minisig(lines.encode()))
    with pytest.raises(ReleaseRefused) as err:
        verify(folder, key, tmp_path)
    assert "more than one" in str(err.value)


@pytest.mark.parametrize("name", ["../evil-1-py3-none-any.whl", "sub/evil-1-py3-none-any.whl", "evil.whl.sh"])
def test_a_signed_entry_with_an_unsafe_name_is_never_used_as_a_path(tmp_path, key, name):
    folder = tmp_path / "rel"
    folder.mkdir()
    lines = f"{'a' * 64}  {name}\n{'b' * 64}  ./ok-1-py3-none-any.whl\n" if name.endswith(".sh") else f"{'a' * 64}  {name}\n"
    (folder / "SHA256SUMS").write_text(lines)
    (folder / "SHA256SUMS.minisig").write_bytes(key.minisig(lines.encode()))
    (tmp_path / "evil-1-py3-none-any.whl").write_bytes(b"x")
    with pytest.raises(ReleaseRefused):
        verify(folder, key, tmp_path)
    assert not (tmp_path / "stage").exists() or not any((tmp_path / "stage").iterdir())


def test_an_oversize_list_is_refused(tmp_path, key, release):
    (release / "SHA256SUMS").write_bytes(b"x" * (2 * 1024 * 1024))
    with pytest.raises(ReleaseRefused) as err:
        verify(release, key, tmp_path)
    assert "too large" in str(err.value)


# The GitHub fetch: github.com only, https only, and only through the same check


def test_the_github_fetcher_asks_only_github_com_over_https(tmp_path, key, release):
    asked: list[str] = []
    files = {n: (release / n).read_bytes() for n in ("SHA256SUMS", "SHA256SUMS.minisig", WHEEL)}

    def get(url, limit):
        asked.append(url)
        return files[url.rsplit("/", 1)[1]]

    got = verify_release(key.public_text(), github_fetcher(get), tmp_path / "stage")
    assert got.name == WHEEL
    repo = identity.current().repo
    assert repo and asked and all(u.startswith(f"https://github.com/{repo}/releases/latest/download/") for u in asked)
    assert len(asked) == 3 and host_release.RELEASE_BASE == f"https://github.com/{repo}/releases/latest/download"


def test_a_tampered_github_download_is_refused(tmp_path, key, release):
    files = {n: (release / n).read_bytes() for n in ("SHA256SUMS", "SHA256SUMS.minisig", WHEEL)}
    files[WHEEL] = b"evil"
    with pytest.raises(ReleaseRefused):
        verify_release(key.public_text(), github_fetcher(lambda url, limit: files[url.rsplit("/", 1)[1]]), tmp_path / "stage")


def test_a_failed_download_says_what_to_do(tmp_path, key):
    def get(url, limit):
        raise OSError("name resolution failed")

    with pytest.raises(ReleaseRefused) as err:
        verify_release(key.public_text(), github_fetcher(get), tmp_path / "stage")
    assert "github.com" in str(err.value) and "Nothing was installed" in str(err.value)


@pytest.mark.parametrize(
    "url,ok",
    [
        ("https://github.com/getmaipai/example/releases/latest/download/SHA256SUMS", True),
        ("https://release-assets.githubusercontent.com/github-production-release-asset/1", True),
        ("http://github.com/getmaipai/example/releases/latest/download/x", False),
        ("https://github.com.evil.example/x", False),
        ("https://evilgithub.com/x", False),
        ("https://example.com/x", False),
        ("https://user:pw@github.com/x", False),
        ("file:///etc/passwd", False),
    ],
)
def test_only_https_github_addresses_are_allowed(url, ok):
    assert allowed_url(url) is ok


# The command: refusals change nothing; a good release goes through the existing install path


class FakeService:
    def __init__(self) -> None:
        self.command: list[str] = []
        self.log: list[str] = []

    def original_command(self):
        return [f"/orig/{identity.current().command}", "run"]

    def install(self):
        self.log.append("install " + " ".join(self.command))
        return 0

    def stop(self):
        self.log.append("stop")
        return 0


@pytest.fixture
def wired(tmp_path, monkeypatch):
    from maipai_bot_host import health, service_cmd

    monkeypatch.setenv("MAIPAI_BOT_DATA_DIR", str(tmp_path / "data"))
    service = FakeService()
    installed: list[tuple[Path, str, bytes]] = []

    def fake_make_env(folder, source, say=print):
        (folder / "bin").mkdir(parents=True)
        (folder / "bin" / identity.current().command).write_text("")
        installed.append((folder, source, Path(source).read_bytes()))

    monkeypatch.setattr(service_cmd, "Service", lambda: service)
    monkeypatch.setattr(health, "fetch_health", lambda: None)
    monkeypatch.setattr(host_update, "make_env", fake_make_env)
    monkeypatch.setattr(host_update, "installed_version", lambda folder: "1.2.3")
    monkeypatch.setattr(
        host_update, "installed_host_version", lambda: "1.0.0"
    )  # older than the test release, so the downgrade guard stays out of the way
    monkeypatch.setattr(host_update, "make_health_check", lambda *a, **k: lambda: True)
    return service, installed, tmp_path / "data" / "host-versions"


def test_a_good_release_folder_installs_through_the_beside_the_old_path(tmp_path, key, release, wired):
    service, installed, root = wired
    said: list[str] = []
    assert host_update.run_update(str(release), say=said.append, host_key=key.public_text()) == 0
    assert len(installed) == 1 and installed[0][2] == WHEEL_BYTES and installed[0][1].endswith(WHEEL)
    assert (root / "current").resolve().name == "v1"
    assert service.log[0] == "stop" and service.log[-1] == f"install {root / 'v1' / 'bin' / identity.current().command} run"
    assert any("Updated" in line for line in said)


def test_the_wheel_is_checked_again_just_before_the_install(tmp_path, key, release, wired, monkeypatch):
    _service, installed, root = wired
    real = host_update.verify_release

    def swap_after_verify(*args, **kwargs):
        got = real(*args, **kwargs)
        got.wheel.write_bytes(b"swapped after the check")
        return got

    monkeypatch.setattr(host_update, "verify_release", swap_after_verify)
    said: list[str] = []
    assert host_update.run_update(str(release), say=said.append, host_key=key.public_text()) == 1
    assert installed == [] and not (root / "current").exists()
    assert any("changed after it was checked" in line for line in said)


def test_run_update_with_no_key_says_so_and_changes_nothing(tmp_path, release, wired):
    service, installed, root = wired
    said: list[str] = []
    assert host_update.run_update(str(release), say=said.append, host_key="") == 1
    assert said == [NO_KEY_MESSAGE] and installed == [] and service.log == [] and not root.exists()


@pytest.mark.parametrize("damage", ["wrong-key", "list", "wheel", "missing-wheel"])
def test_run_update_refusals_change_nothing(tmp_path, key, release, wired, damage):
    service, installed, root = wired
    host_key = key.public_text()
    if damage == "wrong-key":
        host_key = Key(tmp_path, "other").public_text()
    elif damage == "list":
        (release / "SHA256SUMS").write_text("tampered\n")
    elif damage == "wheel":
        (release / WHEEL).write_bytes(b"other")
    else:
        (release / WHEEL).unlink()
    said: list[str] = []
    assert host_update.run_update(str(release), say=said.append, host_key=host_key) == 1
    assert installed == [] and service.log == [] and not root.exists()
    assert said and "Nothing was installed" in said[-1]


def test_a_source_that_is_not_a_release_folder_is_refused(tmp_path, wired, key):
    _service, installed, root = wired
    said: list[str] = []
    assert host_update.run_update("git+https://example.com/x.git", say=said.append, host_key=key.public_text()) == 1
    assert installed == [] and not root.exists() and any("release folder" in line for line in said)


def test_with_no_folder_the_latest_github_release_is_used(tmp_path, key, release, wired, monkeypatch):
    _service, installed, _root = wired
    files = {n: (release / n).read_bytes() for n in ("SHA256SUMS", "SHA256SUMS.minisig", WHEEL)}
    asked: list[str] = []

    def get(url, limit):
        asked.append(url)
        return files[url.rsplit("/", 1)[1]]

    monkeypatch.delenv("MAIPAI_HOST_UPDATE_SOURCE", raising=False)
    monkeypatch.setattr(host_update, "github_fetcher", lambda: github_fetcher(get))
    assert host_update.run_update(None, say=lambda _m: None, host_key=key.public_text()) == 0
    assert len(installed) == 1 and all(u.startswith("https://github.com/") for u in asked)


def test_check_verifies_and_installs_nothing(tmp_path, key, release, wired):
    service, installed, root = wired
    said: list[str] = []
    assert host_update.run_update(str(release), say=said.append, host_key=key.public_text(), check=True) == 0
    assert installed == [] and service.log == [] and not root.exists()
    assert any("1.2.3" in line and "Nothing was changed" in line for line in said)


def test_check_with_a_bad_release_fails(tmp_path, key, release, wired):
    (release / "SHA256SUMS").write_text("tampered\n")
    assert host_update.run_update(str(release), say=lambda _m: None, host_key=key.public_text(), check=True) == 1


# The downgrade guard: a validly signed release that is not newer than the installed host is refused unless the person asks for it


def _rule(this: str, installed: str) -> str:
    return f"This release ({this}) is not newer than the installed host ({installed}). Nothing changed. Use --allow-older only to go back on purpose."


@pytest.mark.parametrize("installed", ["1.2.3", "1.2.4", "1.10.0", "2.0.0", "1.2.3.post1"])
def test_a_release_that_is_not_newer_than_the_installed_host_is_refused(tmp_path, release, key, installed):
    asked: list[str] = []
    fetch = local_fetcher(release)

    def watching(name, limit):
        asked.append(name)
        return fetch(name, limit)

    with pytest.raises(ReleaseRefused) as refused:
        verify_release(key.public_text(), watching, tmp_path / "stage", installed=installed)
    assert str(refused.value) == _rule("1.2.3", installed)
    assert WHEEL not in asked and not (tmp_path / "stage").exists()  # refused before the wheel is downloaded or staged


@pytest.mark.parametrize("installed", ["1.2.2", "1.2.3rc1", "1.1.99", "0.2.105", None])
def test_a_newer_release_is_accepted(tmp_path, release, key, installed):
    assert verify_release(key.public_text(), local_fetcher(release), tmp_path / "stage", installed=installed).version == "1.2.3"


def test_versions_are_compared_as_numbers_not_as_text(tmp_path, key):
    folder = make_release(tmp_path / "rel10", key)
    (folder / WHEEL).rename(folder / "maipai_bot-1.10.0-py3-none-any.whl")
    lines = f"{hashlib.sha256(WHEEL_BYTES).hexdigest()}  ./maipai_bot-1.10.0-py3-none-any.whl\n"
    (folder / "SHA256SUMS").write_text(lines)
    (folder / "SHA256SUMS.minisig").write_bytes(key.minisig(lines.encode()))
    assert verify_release(key.public_text(), local_fetcher(folder), tmp_path / "stage", installed="1.9.0").version == "1.10.0"
    with pytest.raises(ReleaseRefused, match="not newer"):
        verify_release(key.public_text(), local_fetcher(folder), tmp_path / "stage2", installed="1.11.0")


def test_allow_older_lets_a_signed_older_or_equal_release_through(tmp_path, release, key):
    for installed in ("1.2.3", "2.0.0"):
        got = verify_release(
            key.public_text(), local_fetcher(release), tmp_path / f"stage-{installed}", installed=installed, allow_older=True
        )
        assert got.version == "1.2.3" and got.wheel.read_bytes() == WHEEL_BYTES


def test_a_version_that_cannot_be_compared_is_refused_with_the_same_rule(tmp_path, release, key):
    with pytest.raises(ReleaseRefused, match="Nothing changed.*--allow-older"):
        verify_release(key.public_text(), local_fetcher(release), tmp_path / "stage", installed="not-a-version")
    assert (
        verify_release(key.public_text(), local_fetcher(release), tmp_path / "stage2", installed="not-a-version", allow_older=True).version
        == "1.2.3"
    )


def test_the_bad_signature_is_still_reported_before_the_version_rule(tmp_path, release, key):
    (release / "SHA256SUMS").write_text("tampered\n")
    with pytest.raises(ReleaseRefused, match="does not verify"):
        verify_release(key.public_text(), local_fetcher(release), tmp_path / "stage", installed="9.9.9")


@pytest.mark.parametrize("installed", ["1.2.3", "5.0.0"])
def test_run_update_refuses_a_release_that_is_not_newer_and_changes_nothing(tmp_path, key, release, wired, monkeypatch, installed):
    service, made, root = wired
    monkeypatch.setattr(host_update, "installed_host_version", lambda: installed)
    said: list[str] = []
    assert host_update.run_update(str(release), say=said.append, host_key=key.public_text()) == 1
    assert said[-1] == _rule("1.2.3", installed)
    assert made == [] and service.log == [] and not root.exists()


def test_run_update_check_obeys_the_same_rule(tmp_path, key, release, wired, monkeypatch):
    monkeypatch.setattr(host_update, "installed_host_version", lambda: "1.2.3")
    said: list[str] = []
    assert host_update.run_update(str(release), say=said.append, host_key=key.public_text(), check=True) == 1
    assert said[-1] == _rule("1.2.3", "1.2.3")


def test_run_update_with_allow_older_installs_it(tmp_path, key, release, wired, monkeypatch):
    service, made, root = wired
    monkeypatch.setattr(host_update, "installed_host_version", lambda: "5.0.0")
    assert host_update.run_update(str(release), say=lambda _m: None, host_key=key.public_text(), allow_older=True) == 0
    assert len(made) == 1 and (root / "current").is_symlink()


def test_run_update_installs_a_newer_release_without_the_flag(tmp_path, key, release, wired, monkeypatch):
    monkeypatch.setattr(host_update, "installed_host_version", lambda: "1.2.2")
    assert host_update.run_update(str(release), say=lambda _m: None, host_key=key.public_text()) == 0


def test_the_installed_host_version_is_read_from_the_package_metadata():
    from importlib.metadata import PackageNotFoundError, version

    try:
        expected = version(identity.current().dist_name)
    except PackageNotFoundError:
        expected = None  # neither bot's package is installed here: the version rule is then not applied
    assert host_update.installed_host_version() == expected
