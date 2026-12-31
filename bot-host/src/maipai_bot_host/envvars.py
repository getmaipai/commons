"""Read a setting from the environment. An unset, blank or unreadable value gives the default."""

from __future__ import annotations

import os
from collections.abc import Callable, Mapping


def env_str(name: str, default: str = "", env: Mapping[str, str] | None = None) -> str:
    return (os.environ if env is None else env).get(name, "").strip() or default


def env_value[T](name: str, default: T, cast: Callable[[str], T] = float, env: Mapping[str, str] | None = None) -> T:
    text = env_str(name, env=env)
    if not text:
        return default
    try:
        return cast(text)
    except ValueError:
        return default


def env_flag(name: str, default: bool = False, env: Mapping[str, str] | None = None) -> bool:
    text = env_str(name, env=env).lower()
    if text in ("1", "true", "yes", "on"):
        return True
    if text in ("0", "false", "no", "off"):
        return False
    return default
