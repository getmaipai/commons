# ROBOT-NET-02d result

- Forwarded syntactically valid bearers to Home by HTTP and WebSocket.
- Kept optional deprecated `--device-token` exact-match mode.
- Stamped upstream requests with the bound device id.
- Replaced client-supplied device stamp.
- Counted Home HTTP and WebSocket 401/403 responses for source limiting.
- Kept `--device-id` required and made token optional.
- Updated robot gateway docs for Home token validation and binding.
- Bumped bot-host to 0.55.0 and added changelog entry.
- Gateway tests: 12 passed.
- Ruff check and format check: passed.
- Required pre-check: passed.
- Full bot-host suite: three attempts stalled near 44 percent, incomplete.
- `git diff --check`: passed.
- Worktree clean after commit.
- Commit: 097b5e7c283dd74d4f523f6864f30895e3dbc1b2
