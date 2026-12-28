# @maipai/code-agent

Developer-tier shared Pi definition for MaiPai coding sessions. It pins Pi and describes available tools and extensions; consumers decide which features are enabled.

- `manifest.json` lists the pinned version, base tools, features, and extension paths.
- `extensions/guards.mjs` blocks shell file writes and git writes (a single plain `cp` or `mv` inside the workspace is allowed), with optional commit access, a per-turn step budget, and repeat-call termination.
- `extensions/approval.mjs` applies per-action approval rules.
- `extensions/todo.mjs` provides a headless todo tool.
- `tests/` checks rules, manifest paths, and loading in Pi.

Environment variables: `MAIPAI_GUARD_ALLOW_COMMIT=1` permits `git commit` and `git add`; `MAIPAI_GUARD_MAX_STEPS` sets the tool-call limit for one turn (default 200, `0` turns it off), and a run also ends on the sixth identical call in a row or the third refusal of the same call; `MAIPAI_APPROVAL` accepts the JSON approval configuration documented in the extension. With `"interactive": true` it asks on screen before each write or command (the terminal interface), and blocks when there is no screen. With `"wait": true` the call is held instead: the extension posts it to `$MAIPAI_GATEWAY_URL/approvals` (with what it changes: old and new text, or the file count and unsaved files of a delete), waits for the answer and lets the same call run or refuses it. If Home cannot be asked, it falls back to the `MAIPAI_NEEDS_APPROVAL` block.
