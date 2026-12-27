# Shared mind view

The optional `mind_view` capability serves `/mind`, `/mind/events` and `/mind/frame` from the shared dashboard. It is a local live debug view of what the process senses, thinks and does. It does not issue commands. The hub keeps up to 200 events and one JPEG in memory while viewers are attached, then clears them after its configurable stop grace period. It writes nothing to disk.

Register `DashboardHooks(mind_source=lambda server: source)` when the identity declares `mind_view`. A source implements `start(publish, frame)`, `stop()` and `senses()`. `publish` accepts an event with required `lane` (`sense`, `think` or `do`), `kind` and `summary` (up to 300 characters), plus optional `reason` (120 characters), `confidence` (0 to 1), epoch `t`, and up to 30 normalized boxes (`x`, `y`, `w`, `h` from 0 to 1, `label`, optional confidence). Unknown event keys are dropped; malformed events are ignored. `frame` accepts JPEG bytes beginning with FF D8, up to 512 KiB.

A sense is `{id, label, available, why}`. Return one entry per input or service the process can read. For an unavailable sense, say what is missing and what a person can do in `why`. If source startup or sense reporting fails, the shared hub displays one plain unavailable entry.

Example: a vision service can return `{"id":"scene","label":"Scene input","available":True,"why":"Ready"}` and publish `{ "lane":"sense", "kind":"scene", "summary":"Two people in view", "confidence":0.9, "boxes":[...] }`. A brain can publish `think` events when it forms or revises an intention, then `do` when it takes an action. Keep summaries brief and avoid personal details that are not needed for debugging.

This module belongs in commons `bot-host`, following the shared dashboard ownership rule in `docs/dev/shared-dashboard-code.md`: one implementation in the host, bot behavior supplied through a typed seam, and no copied dashboard code in bot repositories.
