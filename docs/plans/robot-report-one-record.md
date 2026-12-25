---
title: "One report from a robot to its hub: spec change for retiring the check-in"
type: explanation
audience: developer
---
# One report from a robot to its hub: spec change for retiring the check-in

Proposed, nothing built. StackChan sends its hub two reports: the pulse and an older check-in. Twelve check-in fields that Home reads have no home in `RobotPulse` or `RobotState`. This note proposes where each goes, in bot-neutral names, so the check-in can be retired. The owner reads it before any spec, hub or robot change.

## Why

Two reports of one robot to one hub is a second copy, which the platform rules forbid. The end state is the pulse and the state record only. The order is spec, then hub, then robot.

## The twelve fields

| Today (check-in) | Proposed | Record | Written by | Notes |
|---|---|---|---|---|
| `online` | `body_connected` (boolean) | pulse | the bot | Whether the physical body is reachable from the bot's program. A bot that is its own body always sends true. The offline watch needs it. |
| `firmware_version` | `body_version` (string, first pulse after connect) | pulse | the bot | The body's own program version, next to `version`. Home writes "up to date" from it. |
| `updating` | `updating` (boolean) | pulse | the bot | The last-gasp value `updating` already exists; this is the live flag. |
| `link_encrypted` | `link.encrypted` (boolean) | pulse | the bot | Joins `link.signal` and `link.path`. |
| `link_state` | `link.hub_state` (short string) | pulse | the bot | The body's own words for its hub link. Optional. |
| `link_attempt` | `link.hub_attempt` (integer) | pulse | the bot | Optional, shown beside `hub_state`. |
| `self_restarts` | `health.self_restarts` (integer) | pulse | the bot | Optional, behind a capability for bots with a restart guard. |
| `heal_hold` | `health.restart_hold` (boolean) | pulse | the bot | Same capability. |
| `timers_active` | `timers_active` (integer) | state | the bot | Changes rarely, so it belongs with the state record. |
| `wifi_saved` | `wifi_saved` (up to 10 names, 32 characters each) | state | the bot | Owner-only on the hub. A bot with no saved-network list leaves it out. |
| `ip` | none | none | none | Home already holds the address of the connection it talks to. Drop, unless the owner wants the field shown. |
| `mic_level` | none | none | none | A live sound level of a room is a privacy signal, and only a debug line shows it. Drop, unless the owner decides otherwise. |

## Rules for the change

1. Every new field is optional. A bot that cannot fill one leaves it out, and the hub shows nothing for it.
2. A field only one kind of body can fill sits behind a capability name in `capabilities.KNOWN`, never under a robot's name.
3. Names describe the thing, not the robot: no `stackchan_` or `reachy_` prefix anywhere.
4. The spec change lands first, with a changelog entry and fixtures. Home accepts the new fields next. The bot fills its seams and stops sending the check-in last.

## What else must move before the check-in can go

The Home check-in handler does four more things besides storing fields: it records the care mood, it keeps the dashboard link, it ensures the board's clips exist, and it notes the robot's activity. Each moves to the pulse route before the old route is removed. The Home backlog lists them with the files.

## Decision for the owner

Keep or drop `ip` and `mic_level`. Everything else follows from the table.
