"""numpy, loaded at first use.

A module a supervisor process imports only for its names and switches must not cost it numpy (heat and memory). Use it as
``from maipai_bot_host.lazy_numpy import np`` with ``import numpy as np`` under ``TYPE_CHECKING``.
"""

from __future__ import annotations

import importlib
from typing import Any


class _Numpy:
    def __getattr__(self, name: str) -> Any:
        value = getattr(importlib.import_module("numpy"), name)
        setattr(self, name, value)  # the next use is a plain attribute
        return value


np = _Numpy()
