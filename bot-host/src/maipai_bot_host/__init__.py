"""The shared host framework for MaiPai robot repos.

Each bot repo (stackchan, reachy-mini, later ones) pins a tag of this package and plugs its body in through the body plug-in
API. This package imports no bot and no MaiPai product.
"""

from importlib import metadata

try:
    __version__ = metadata.version("maipai-bot-host")
except metadata.PackageNotFoundError:  # run from a source tree that was never installed
    __version__ = "0.0.0+source"

__all__ = ["__version__"]
