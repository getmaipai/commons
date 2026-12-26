# ruff: noqa: E501
"""`<command> service update`: install the new host beside the old, switch, start, and go back by itself if the new one is not healthy (decision 16e).
The new host comes from the signed GitHub release of the public repo, or a downloaded copy of one in a folder (decision 38): `host_release.py` checks the
minisign signature against `[update] host_key` and the wheel's SHA256 against the signed list first, and only a wheel that passed is installed.

Each version lives in its own folder with its own virtual environment under ``<data>/host-versions/``. A symlink named ``current`` points at the one the service runs.
The steps that touch the system (make an environment, stop, activate, ask for health) are passed in, so the rollback rule is tested without a service manager.
Nothing is installed silently: the person runs this command, and the result is kept in ``last-update.json`` for the status page."""

from __future__ import annotations

import hashlib
import json
import logging
import os
import re
import shutil
import subprocess
import sys
import time
from collections.abc import Callable, Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from pathlib import Path

from maipai_bot_host import identity
from maipai_bot_host.host_release import (
    NO_KEY_MESSAGE,
    ReleaseRefused,
    VerifiedRelease,
    github_fetcher,
    local_fetcher,
    verify_release,
)

logger = logging.getLogger(__name__)


def _cmd() -> str:
    return identity.current().command


HEALTH_WAIT_S = 60.0
KEEP_VERSIONS = 2  # the running one and the one before it
_CREDENTIALS = re.compile(r"(://)[^/@\s'\"]+@")


def redact(text: str) -> str:
    """Drop `user:password@` from every URL in the text, so a token in a source never reaches a file or the terminal."""
    return _CREDENTIALS.sub(r"\1", text)


def pip_failure_text(error: BaseException) -> str:
    """One plain sentence for a failed install; never the pip command line, which carries the source."""
    if isinstance(error, subprocess.TimeoutExpired):
        return "pip did not finish in 30 minutes"
    if isinstance(error, subprocess.CalledProcessError):
        return f"pip stopped with exit status {error.returncode}"
    return redact(str(error))[:160]


@contextmanager
def _update_lock(root: Path) -> Iterator[bool]:
    """An exclusive lock for the whole update; yields False when another update holds it. The lock goes away with the process, so a crash never leaves it stuck."""
    try:
        import fcntl
    except ImportError:  # Windows: no flock; the update still runs, without the guard
        yield True
        return
    with open(root / ".update.lock", "a+") as handle:
        try:
            fcntl.flock(handle.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError:
            yield False
            return
        try:
            yield True
        finally:
            fcntl.flock(handle.fileno(), fcntl.LOCK_UN)


@dataclass
class UpdateResult:
    ok: bool
    message: str
    version: str | None = None
    rolled_back: bool = False


def versions_root(data_dir: Path) -> Path:
    return data_dir / "host-versions"


def current_program(data_dir: Path) -> Path | None:
    """The `<command>` the service should run once an update has been done, or None while the install is still the original one."""
    link = versions_root(data_dir) / "current"
    exe = link / "bin" / _cmd()
    return exe if link.is_symlink() and exe.exists() else None


class HostUpdater:
    def __init__(
        self,
        root: Path,
        *,
        make_env: Callable[[Path, str], None],
        stop: Callable[[], bool],
        activate: Callable[[Path | None], bool],
        healthy: Callable[[], bool],
        clock: Callable[[], float] = time.monotonic,
        sleep: Callable[[float], None] = time.sleep,
        timeout_s: float = HEALTH_WAIT_S,
        poll_s: float = 2.0,
    ) -> None:
        self.root = root
        self._make_env, self._stop, self._activate, self._healthy = make_env, stop, activate, healthy
        self._clock, self._sleep, self._timeout, self._poll = clock, sleep, timeout_s, poll_s
        self.starting: Path | None = None  # the folder just started: the health check must hear an answer from this one

    @property
    def link(self) -> Path:
        return self.root / "current"

    def current(self) -> Path | None:
        return Path(os.readlink(self.link)) if self.link.is_symlink() else None

    def _switch(self, target: Path | None) -> None:
        """Point `current` at a version folder (atomic), or remove it so the service runs the original install again."""
        if target is None:
            if self.link.is_symlink():
                self.link.unlink()
            return
        tmp = self.root / ".current.new"
        if tmp.is_symlink() or tmp.exists():
            tmp.unlink()
        tmp.symlink_to(target)
        os.replace(tmp, self.link)

    def _next_dir(self) -> Path:
        numbers = [int(p.name[1:]) for p in self.root.glob("v[0-9]*") if p.name[1:].isdigit()]
        return self.root / f"v{max(numbers, default=0) + 1}"

    def _wait_healthy(self) -> bool:
        deadline = self._clock() + self._timeout
        while True:
            if self._healthy():
                return True
            if self._clock() >= deadline:
                return False
            self._sleep(self._poll)

    def _record(self, result: UpdateResult) -> UpdateResult:
        try:
            (self.root / "last-update.json").write_text(
                json.dumps(
                    {
                        "ok": result.ok,
                        "rolled_back": result.rolled_back,
                        "message": result.message,
                        "version": result.version,
                        "at": time.time(),
                    }
                ),
                encoding="utf-8",
            )
        except OSError:
            pass
        return result

    def _prune(self, keep: set[Path]) -> None:
        folders = sorted((p for p in self.root.glob("v[0-9]*") if p.is_dir()), key=lambda p: int(p.name[1:]))
        for old in folders[:-KEEP_VERSIONS]:
            if old not in keep:
                shutil.rmtree(old, ignore_errors=True)

    def update(self, source: str) -> UpdateResult:
        self.root.mkdir(parents=True, exist_ok=True)
        with _update_lock(self.root) as got:
            if not got:
                return UpdateResult(
                    False,
                    f"Another update is already running, so this one did not start. Nothing changed. Wait for it to finish, check `{_cmd()} service status`, then run the update again if you still need to.",
                )
            return self._update_locked(source)

    def _update_locked(self, source: str) -> UpdateResult:
        previous = self.current()
        new = self._next_dir()
        try:
            self._make_env(new, source)
        except Exception as error:  # nothing has been stopped or switched yet
            shutil.rmtree(new, ignore_errors=True)
            return self._record(
                UpdateResult(
                    False,
                    f"The new version could not be installed ({pip_failure_text(error)}). Nothing changed and the host is still running the old version. Check the network and the source, then run the update again.",
                )
            )
        if not self._stop():
            shutil.rmtree(new, ignore_errors=True)
            return self._record(
                UpdateResult(
                    False,
                    f"The host could not be stopped, so the update did not start. Nothing changed. Run `{_cmd()} service stop`, read why it failed, then run the update again.",
                )
            )
        reason = f"the new version was not healthy within {int(self._timeout)} seconds"
        self.starting = new
        try:
            self._switch(new)
            if self._activate(new) and self._wait_healthy():
                self._prune({new, *([previous] if previous else [])})
                return self._record(UpdateResult(True, f"Updated. The host now runs {new.name} and reports healthy.", new.name))
        except Exception as error:
            reason = f"the new version could not be started ({redact(str(error))[:120]})"
        # The new version did not come up healthy: stop it (a second try if needed), go back to the old one and say so.
        stopped = self._stop_with_retry()
        if not stopped:
            try:
                self._switch(
                    previous
                )  # a later `<command> service start` runs the old version; the new folder stays, the service file still names it
            except Exception:
                logger.warning(
                    "Could not point `current` back at the old host version while the new one could not be stopped. Run `%s service stop`, then `%s service install`.",
                    _cmd(),
                    _cmd(),
                    exc_info=True,
                )
            return self._record(
                UpdateResult(
                    False,
                    f"The update did not take: {reason}, and the new version could not be stopped, so the old version was not started beside it. Run `{_cmd()} service stop`, then `{_cmd()} service install`, and read `{_cmd()} service logs`.",
                    None,
                    True,
                )
            )
        back = False
        try:
            self._switch(previous)
            back = self._activate(previous)
        except Exception:
            logger.warning(
                "Could not switch back to the old host version after a failed update. Run `%s service start` and read `%s service logs`.",
                _cmd(),
                _cmd(),
                exc_info=True,
            )
            back = False
        shutil.rmtree(new, ignore_errors=True)
        tail = (
            "and the old version is running again."
            if back
            else f"but the old version did not start either: run `{_cmd()} service start` and `{_cmd()} service logs`."
        )
        return self._record(UpdateResult(False, f"The update did not take: {reason}, {tail} Nothing else changed.", None, True))

    def _stop_with_retry(self, tries: int = 3) -> bool:
        for attempt in range(tries):
            try:
                if self._stop():
                    return True
            except Exception:
                pass
            if attempt + 1 < tries:
                self._sleep(self._poll)
        return False


def health_is_from(doc: dict | None, folder: Path, *, old_pid: int | None, version: str | None) -> bool:
    """True only when the health document comes from the program that was just started: state ok, the same folder, the same package version
    and not the pid that answered before the update. An idle old process, or any other program on the port, does not pass."""
    if not isinstance(doc, dict) or doc.get("state") != "ok":
        return False
    pid, program = doc.get("pid"), doc.get("program")
    if not isinstance(pid, int) or isinstance(pid, bool) or not isinstance(program, str):
        return False
    if old_pid is not None and pid == old_pid:
        return False
    if version is not None and doc.get("version") != version:
        return False
    from maipai_bot_host.health import program_id

    return program == program_id(folder)


def make_health_check(
    updater: HostUpdater, *, fetch: Callable[[], dict | None], old_pid: int | None, version: str | Callable[[], str | None] | None
) -> Callable[[], bool]:
    """The health check the updater waits on: it asks for the folder the updater has just started."""

    def check() -> bool:
        folder = updater.starting
        want = version() if callable(version) else version
        return folder is not None and health_is_from(fetch(), folder, old_pid=old_pid, version=want)

    return check


def installed_version(folder: Path) -> str | None:
    """The package version installed in a version folder, or None when it cannot be read (the version is then not compared)."""
    try:
        done = subprocess.run(
            [str(folder / "bin" / "python"), "-c", f"import importlib.metadata as m; print(m.version({identity.current().dist_name!r}))"],
            capture_output=True,
            text=True,
            timeout=60,
        )
    except (OSError, subprocess.SubprocessError):
        return None
    return done.stdout.strip() or None if done.returncode == 0 else None


def check_source(source: str) -> str | None:
    """Why a source cannot be used, or None. A leading `-` would be read by pip as an option; only a downloaded release folder is a source."""
    if not source.strip():
        return "The update source is empty. Unset MAIPAI_HOST_UPDATE_SOURCE or give the folder of a downloaded release, or leave it out to use the latest release on github.com."
    if source.lstrip().startswith("-"):
        return "The update source starts with '-', which pip would read as an option, so nothing was installed. Give the folder of a downloaded release, or unset MAIPAI_HOST_UPDATE_SOURCE."
    if not Path(source).expanduser().is_dir():
        return f"The update source '{redact(source)}' is not a release folder, so nothing was installed. Give the folder of a downloaded release (it holds the wheel, SHA256SUMS and SHA256SUMS.minisig), or leave --from out to use the latest release on github.com."
    return None


def installed_host_version() -> str | None:
    """The version of the running host, or None when it cannot be read (the version rule is then not applied)."""
    try:
        from importlib.metadata import PackageNotFoundError, version

        return version(identity.current().dist_name)
    except (ImportError, PackageNotFoundError):
        return None


def configured_host_key() -> str:
    """The pinned release key from robot.toml (`[update] host_key`); empty when none is set."""
    from maipai_bot_host import services

    load_config = services.get(
        "load_config"
    )  # the bot registers it with services.configure; it returns the bot's config with an ``update`` table
    if load_config is None:
        raise ValueError(
            "The bot did not register its settings reader (services.configure({'load_config': ...})), so the update key could not be read."
        )
    return load_config().update.host_key.strip()


def make_env(folder: Path, source: str, say: Callable[[str], None] = print) -> None:
    """A fresh virtual environment with the new host installed, checked by importing it."""
    say(f"Installing from {redact(source)}")
    subprocess.run([sys.executable, "-m", "venv", str(folder)], check=True, capture_output=True, timeout=300)
    pip = folder / "bin" / "pip"
    done = subprocess.run([str(pip), "install", "--quiet", "--", source], capture_output=True, text=True, timeout=1800)
    if done.returncode != 0:
        raise RuntimeError(
            redact((done.stderr or done.stdout).strip().splitlines()[-1]) if (done.stderr or done.stdout).strip() else "pip failed"
        )
    check = subprocess.run(
        [str(folder / "bin" / "python"), "-c", f"import {identity.current().package}"], capture_output=True, text=True, timeout=120
    )
    if check.returncode != 0 or not (folder / "bin" / _cmd()).exists():
        raise RuntimeError("the installed package did not import")


def run_update(
    source: str | None = None,
    *,
    say: Callable[[str], None] = print,
    host_key: str | None = None,
    check: bool = False,
    allow_older: bool = False,
) -> int:
    """The command: check the signed release, then wire the updater to the real service and the real health page.

    `source` is a downloaded release folder; without one the latest release of the public repo is fetched from github.com (one run, three small downloads, no background checks).
    With `check` the release is downloaded and verified and nothing else happens. A release that is not newer than the installed host is refused unless `allow_older`."""
    import tempfile

    from maipai_bot_host.health import fetch_health
    from maipai_bot_host.service_cmd import Service, _data_dir

    chosen = source or os.environ.get("MAIPAI_HOST_UPDATE_SOURCE") or None
    refused = check_source(chosen) if chosen is not None else None
    if refused:
        say(refused)
        return 1
    try:
        key = configured_host_key() if host_key is None else host_key.strip()
    except (ValueError, OSError) as error:
        say(f"The settings file could not be read ({redact(str(error))[:160]}). Fix robot.toml, then run the update again.")
        return 1
    with tempfile.TemporaryDirectory(prefix=f"{_cmd()}-update-") as staging:
        try:
            if not key:
                raise ReleaseRefused(NO_KEY_MESSAGE)
            if chosen is None:
                say("Downloading the latest release from github.com (the one network request of this update).")
            release = verify_release(
                key,
                local_fetcher(Path(chosen).expanduser()) if chosen is not None else github_fetcher(),
                Path(staging) / "release",
                installed=installed_host_version(),
                allow_older=allow_older,
            )
        except ReleaseRefused as error:
            say(str(error))
            return 1
        say(f"Release {release.version} ({release.name}) is signed by the pinned key and its checksum matches.")
        if check:
            say(f"Version {release.version} is ready to install with `{_cmd()} service update`. Nothing was changed.")
            return 0
        return _install(release, say, _data_dir(), Service(), fetch_health)


def _install(release: VerifiedRelease, say: Callable[[str], None], data: Path, service, fetch_health) -> int:
    service_ = service

    def activate(folder: Path | None) -> bool:
        exe = (folder / "bin" / _cmd()) if folder else None
        service_.command = [str(exe), "run"] if exe else service_.original_command()
        return service_.install() == 0

    old_pid = (fetch_health() or {}).get("pid")
    versions: dict[str, str | None] = {}
    holder: dict[str, Callable[[], bool]] = {}

    def make_and_read(folder: Path, src: str) -> None:
        if hashlib.sha256(release.wheel.read_bytes()).hexdigest() != release.sha256:
            raise RuntimeError("the wheel changed after it was checked")
        make_env(folder, src, say)
        versions["new"] = installed_version(folder)

    updater = HostUpdater(
        versions_root(data),
        make_env=make_and_read,
        stop=lambda: service_.stop() == 0,
        activate=activate,
        healthy=lambda: holder["check"](),
    )
    holder["check"] = make_health_check(
        updater, fetch=fetch_health, old_pid=old_pid if isinstance(old_pid, int) else None, version=lambda: versions.get("new")
    )
    say("Installing the new version beside the old one. This can take a few minutes.")
    result = updater.update(str(release.wheel))
    say(result.message)
    return 0 if result.ok else 1
