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

## Consent for a stock brain that uses a cloud service

When the bot's `StockBrain.uses_cloud_service` is true, choosing Stock needs a recorded yes. The shared package holds no settings page, so the bot's page does the asking:
- `BrainSetup.current()["stock_consent"]` is `{required, given, notice, notice_version}`; show `notice` and a Confirm button when `required` is true.
- `apply("stock", {})` without consent returns `{"ok": false, "needs_consent": true, "notice": ..., "notice_version": N}` and changes nothing. Send `apply("stock", {"confirm_notice": true})` after the person confirms: the host writes `[stock]` `consent_at` (ISO 8601 UTC) and `notice_version` to the bot's `robot.toml`, then switches.
- Changing the notice text means raising `brain_kinds.NOTICE_VERSION`; everyone is asked again.
- With the flag false nothing is asked and no `[stock]` table is written.

## Host services

`service_cmd`, `service_handover`, `host_update`, `host_release`, `health`, `logging_setup`, `qr`, `voice_picker`, `brain_page` and `run_loop` serve every bot. They name no bot; they read the identity and a few seams:
- `BotIdentity` gains optional `repo` (GitHub owner/name for releases), `service_label`, `service_unit`, `service_task`, `dist_name` and `package`. Empty values take defaults from `command` and `display_name`.
- `seams.set_data_dir(fn)` gives the data folder. `seams.set_service_env(extra, pass_through)` adds fixed and handed-over service variables. `seams.set_health_pair_wording(bool)` picks "paired" or "connected" for an empty robot list. `seams.sensor_settle_s` is the set-down settle time of the run loop.
- A bot registers `services.configure({"load_config": ...})`; the update command reads `update.host_key` from it.
- `MOVED.txt` lists the exact values each bot declares.

## Power panel

A bot that measures its own power declares `power` in `BotIdentity.capabilities` and hands in its reading once: `seams.set_power_source(fn)`, where `fn() -> Mapping | None` returns `{"state": "plugged" | "battery" | "low", "volts": float, "battery_level": 0.0 to 1.0, "updated_at": epoch seconds or ISO 8601}`. A bot may also send `warn_volts` and `urgent_volts`, the body's own measured low-battery voltages; they pass through to the record. Only `state` is needed. The dashboard serves the record (`spec` `RobotState.$defs.power`) at `/api/power` and `power_panel.panel()` draws it; `home_page` already includes it. A reading older than 120 seconds shows as unknown, and no percentage is shown unless `battery_level` is given.

## Room panel

A bot with `room_talk` calls `presence.room_talk_view.update(room.block())` whenever it has a new block, best every few seconds. `speech/duplex.py` records Home's `hearing_help` message by itself. `home_page` already includes `room_talk_panel.panel()`, and the dashboard serves `/api/room`. Nothing is stored and no history is served.

## Health panel

A bot that reports health declares `health_panel` and registers `seams.set_health_source(fn)`, where `fn() -> Mapping | None` returns measured health fields. Optional fields are `temperatures`, `fan`, `cpu_percent`, `memory_percent`, `disk_percent`, `checks` and `updated_at`. `seams.set_power_curve(curve)` accepts `(volts, minutes_left, battery_level)` points in highest-voltage-first order for a rough battery estimate. `/api/resources` serves `health_record.record()` in the `RobotState.$defs.health` shape; `health_record.facts(record)` returns plain facts, and `health_record.panel()` draws the Home section. Existing `seams.robot_health` checks are appended to the record.

A bot with motor temperature sensors also declares `motor_temperature` and includes `motor_temperatures` in its health source as `[{'name': str, 'celsius': number, 'hot_threshold_c': number}]`. The shared record derives `hot` when the reading meets or exceeds that bot-provided threshold. Bots without the capability get no `motor_temperatures` field or panel rows.

## Settings page engine

`settings_ui` builds the whole `/settings` page for every bot: `kit` (the page frame, style tokens, `h`, `api`, `save`, `toast`), `wizard` (sheet, confirm, wizard, locked row), `shell` (left navigation, search, front pages, detail pages, old routes) and `budget` (the word budget check). A bot fills one frozen `settings_ui.table.SettingsTable` (`front`, `routes`, `hidden_pages`, `wrapped`, `page_modules`, `extra_css`, `extra_js`, `paths`, `get_started`), registers it with `seams.set_settings_table(table)` and serves `settings_ui.render_page(lang)`. The navigation, brand mark, title and API prefix come from the identity. A page module adds rows with `SET.push({...})` and detail pages with `DETAIL['page/name']=...`; `settings_ui.shared("dashlang", "web_search", ...)` returns the shared modules a bot opts into. `budget.check_budget(table, js)` returns the problems a bot's words check prints. `MOVED.txt` lists the exact fields and what each bot keeps.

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

## Wake methods

The shared wake list is `spec/vocab/wake-methods.json`. A bot declares `wake_word`, `wake_physical`, `wake_soft_word` or `wake_stare`, then connects its settings. It uses `seams.set_wake_descriptions({"physical": "..."})` (what a method means on this body), `seams.set_wake_store(read, write)`: `read: () -> Mapping[str, Any] | None` and `write: (key: str, value: Any) -> None`. `wake_methods.current()` reads declared methods, and `<api prefix>/wake` serves them. Settings pages may opt in with `settings_ui.shared("wake")`.
