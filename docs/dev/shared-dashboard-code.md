# Rule: one dashboard and settings code for every bot

**Type:** rule. **Status:** accepted 2026-12-15.

**Summary:** the dashboard, the settings engine and the left column live in `bot-host` once. A bot fills seams (identity, nav, settings table, dashboard hooks, left-top block) and never copies a shared module. The drift guard fails a bot check that does.

## What a bot may keep

- Hardware, firmware and wording that only that robot has: its page modules, its settings backend routes, its own pages.
- A module named like a shared dashboard or settings module only when the bot's allow file lists it with a reason (for example, a settings row that exists only for one robot's hardware).

## What a bot may not keep

- A module at the same path as one in `maipai_bot_host` (`shell_style.py`, `dashboard/server.py`, `settings_keys.py`, and the rest).
- A module with the role of a shared one: names starting `dashboard`, `settings_ui`, `shell_style`, `home_page`, `brain_page` or `settings_server`.
- Its own left column, search field or phone bar. Put a robot picker or other block in `seams.set_left_top`.

## How a bot enforces it

Add to the bot's `check.sh`, after the pin is installed:

```
python -m maipai_bot_host.drift_guard host/maipai_body --allow docs/design/shared-code-allow.txt
```

The allow file is one line per module: `<path inside the package>  # <why it stays>`. A line without a reason, or naming a module that is gone, fails. The list may only shrink. Both bots pin the same `bot-host` tag; a bot on an older tag is a drift too.

## The parity test

`bot-host/tests/test_drift_guard.py` renders one page for two bot identities and compares the left column, nav and search markup with the labels removed. A change to the shared shell that makes two bots differ fails there.
