# @maipai/code-agent

Developer-tier shared Pi definition for MaiPai coding sessions. It pins Pi and describes available tools and extensions; consumers decide which features are enabled.

- `manifest.json` lists the pinned version, base tools, features, and extension paths.
- `extensions/guards.mjs` blocks shell file writes and git writes, with optional commit access, repeat-call termination, and a step budget.
- `extensions/approval.mjs` applies per-action approval rules.
- `extensions/todo.mjs` provides a headless todo tool.
- `tests/` checks rules, manifest paths, and loading in Pi.

Environment variables: `MAIPAI_GUARD_ALLOW_COMMIT=1` permits `git commit` and `git add`; `MAIPAI_GUARD_MAX_STEPS` sets a hard tool-call limit; `MAIPAI_APPROVAL` accepts the JSON approval configuration documented in the extension. With `"interactive": true` it asks on screen before each write or command (the terminal interface), and blocks when there is no screen.
