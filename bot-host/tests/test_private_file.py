import os
import stat

from maipai_bot_host import private_file


def mode(path):
    return stat.S_IMODE(path.stat().st_mode)


def test_private_from_the_first_byte(tmp_path, monkeypatch):
    seen = []
    real = os.replace
    monkeypatch.setattr(os, "replace", lambda a, b: (seen.append(stat.S_IMODE(os.stat(a).st_mode)), real(a, b)))
    old = os.umask(0)
    try:
        target = private_file.write_private(tmp_path / "deep" / "token", "secret")
    finally:
        os.umask(old)
    assert seen == [0o600] and mode(target) == 0o600 and target.read_text() == "secret"


def test_replaces_a_readable_file_without_leftovers(tmp_path):
    target = tmp_path / "token"
    target.write_text("old")
    target.chmod(0o644)
    private_file.write_private(target, b"new")
    assert mode(target) == 0o600 and target.read_bytes() == b"new" and list(tmp_path.iterdir()) == [target]


def test_backup_is_private(tmp_path):
    assert private_file.keep_backup(tmp_path / "none") is None
    target = tmp_path / "token"
    target.write_text("old")
    backup = private_file.keep_backup(target)
    assert backup.name == "token.bak" and mode(backup) == 0o600 and backup.read_text() == "old"
