"""The shared host framework for MaiPai robot repos.

Each bot repo (stackchan, reachy-mini, later ones) pins a tag of this package and plugs its body in through the body plug-in
API. This package imports no bot and no MaiPai product.
"""

import os
from importlib import metadata

# Zero phone-home. onnxruntime (PyPI wheel, 1.30.0, macOS arm64) opens a TLS connection to a Microsoft telemetry endpoint
# (mobile.events.data.microsoft.com, port 443) about 12 s after the first InferenceSession is created, about 5 KB out. The
# call onnxruntime.disable_telemetry_events() does NOT stop it (measured: still connects). Only this variable, set before
# onnxruntime is imported, does (measured: 0 bytes). Setting it here covers third-party packages that import onnxruntime
# themselves, as long as they load after maipai_bot_host. Linux was not measured.
os.environ["ORT_DISABLE_TELEMETRY"] = "1"

try:
    __version__ = metadata.version("maipai-bot-host")
except metadata.PackageNotFoundError:  # run from a source tree that was never installed
    __version__ = "0.0.0+source"

__all__ = ["__version__"]
