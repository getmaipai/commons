# bot-host

`maipai-bot-host`: the shared host framework for MaiPai robot repos. A fix to the server page, brain setup or settings is made here once and every bot gets it by bumping its pin.

Status (2026-12-08): packaging only. The framework code moves in over the next phases (plan: the bot shared framework plan, phases 2 to 4).

## Rules
- Imports no bot and no MaiPai product. A bot never imports another bot. Robot repos never import Home.
- Bots plug in through the body plug-in API (profile, capabilities, settings pages and options, setup steps).
- Definitions and fixtures stay in `spec`; this package is code.

## Packages

A bot keeps its optional feature packages in its own source (`maipai_packages/<name>`), all following one contract:
- Register one `PackageSpec(name, module, summary, default_enabled=False, needs=())` per package with `maipai_bot_host.packages.registry`.
- Off unless the bot's config says `[packages.<name>] enabled = true`; the bot passes `registry.load` a `config_lookup(name) -> bool | None`.
- `load` imports the module only when enabled; a failed import raises an error naming the package.
- The folder name equals the package name, and the module path ends with it.
- `__init__` has a docstring (first line not empty) and an `__all__` whose names all exist.
- Importing it starts no thread and opens no socket; it is never imported by `import maipai_bot_host`.
- Its source imports nothing from the bot's `maipai_body*` package or a Home package, and no bot name appears in code identifiers.
- A bot test calls `packages_contract.assert_contract(specs, source_root)`; it lists every problem.

## Pin a tag

In a bot repo's `pyproject.toml`:

```
"maipai-bot-host @ git+https://github.com/getmaipai/commons@bot-host-v0.1.0#subdirectory=bot-host"
```

Tags are `bot-host-vX.Y.Z`; the top entry of `CHANGELOG.md` is the current one. A local gate resolves a tag to a read-only worktree with `scripts/ensure-tag.sh bot-host <tag>`.

## Develop

```
cd bot-host
uv run pytest
uv run ruff check . && uv run ruff format --check .
```
