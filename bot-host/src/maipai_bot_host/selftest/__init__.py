"""BOT-SELF-TEST-01: simple per-part checks anyone can run, one pass or fail per part with a plain "what to do" when it fails.
Nothing is kept.

The runner and report (``core``), the loopback client (``client``) and the terminal command (``__main__``) are shared. The bot's own
part checks come through ``seams.set_selftest_checks(source)``; ``checks()`` returns them (none by default).
"""

from __future__ import annotations

from maipai_bot_host.selftest.core import (
    Check,
    CheckResult,
    Status,
    format_report,
    overall_ok,
    run_selftest,
)

__all__ = [
    "Check",
    "CheckResult",
    "Status",
    "checks",
    "format_report",
    "overall_ok",
    "run_selftest",
]


def checks() -> list[Check]:
    """The checks the bot registered with ``seams.set_selftest_checks``, in its order; an empty list when it registered none."""
    from maipai_bot_host import seams

    source = seams.selftest_checks_source
    return list(source()) if source is not None else []
