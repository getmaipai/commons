"""Write a secret file that only this user can read, from its first byte.

``write_text`` then ``chmod`` leaves a moment where a token is readable by others. Here the data goes into a new ``0600``
file beside the target, which then replaces it in one step, so a reader sees the old file or the whole new one.
"""

from __future__ import annotations

import os
import tempfile
from pathlib import Path


def write_private(path: str | Path, data: str | bytes) -> Path:
    target = Path(path)
    target.parent.mkdir(parents=True, exist_ok=True)
    handle, temporary = tempfile.mkstemp(dir=target.parent, prefix=f".{target.name}.")  # mkstemp creates the file 0600
    try:
        with os.fdopen(handle, "wb") as out:
            out.write(data.encode() if isinstance(data, str) else data)
            out.flush()
            os.fsync(out.fileno())
        os.replace(temporary, target)
    finally:
        Path(temporary).unlink(missing_ok=True)  # already gone after a good replace
    return target


def keep_backup(path: str | Path) -> Path | None:
    """Copy a file that is about to be replaced to ``<name>.bak``, readable by this user only. None when there is none."""
    source = Path(path)
    if not source.is_file():
        return None
    return write_private(source.with_name(f"{source.name}.bak"), source.read_bytes())
