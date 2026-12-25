"""Run the behavior table generator from a commons checkout: ``python scripts/behavior_table.py --out FILE``."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))

from maipai_bot_host.behavior_table import main  # noqa: E402

if __name__ == "__main__":
    raise SystemExit(main())
