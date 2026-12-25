---
title: "One report from a robot to its hub: spec change for retiring the check-in"
type: explanation
audience: developer
---
# One report from a robot to its hub: spec change for retiring the check-in

Proposed, nothing built. StackChan sends its hub two reports: the pulse and an older check-in. Twelve check-in fields that Home reads, plus two that guard against a crash loop, have no home in `RobotPulse` or `RobotState`. This note proposes where each goes, in bot-neutral names, so the check-in can be retired. The owner reads it before any spec, hub or robot change.

## Why

Two reports of one robot to one hub is a second copy, which the platform rules forbid. The end state is the pulse and the state record only. The order is spec, then hub, then robot.

## The fields

| Today (check-in) | Proposed | Record | Written by | Notes |
|---|---|---|---|---|
| `online` | `body_connected` (boolean) | pulse | the bot | Only for a bot whose body is a separate device from its program. A bot that is its own body leaves it out. The offline watch needs it. |
| `firmware_version` | `body_version` (string, first pulse after connect) | pulse | the bot | The body's own program version, next to `version`. Home writes "up to date" from it. |
| `updating` | `updating` (boolean) | pulse | the bot | The last-gasp value `updating` already exists; this is the live flag. |
| `link_encrypted` | `link.encrypted` (boolean) | pulse | the bot | Joins `link.signal` and `link.path`. |
| `link_state` | `link.hub_state` (short string) | pulse | the bot | The body's own words for its hub link. Optional. |
| `link_attempt` | `link.hub_attempt` (integer) | pulse | the bot | Optional, shown beside `hub_state`. |
| `self_restarts` | `restarts.count` (integer) | pulse | the bot | Behind the capability `resource_guard`. A new `restarts` object, because pulse `health` and state `health` already differ in shape and in their failure word. |
| `heal_hold` | `restarts.hold` (boolean) | pulse | the bot | Same capability. |
| `timers_active` | `timers_active` (integer) | state | the bot | Changes rarely, so it belongs with the state record. |
| `wifi_saved` | `wifi_saved_count` (integer), or the names (10 at most, 32 characters each) | state | the bot | Owner decision, see below. A bot with no saved-network list leaves it out. |
| `crash_resets`, `free_heap_min` | `restarts.crashes` (integer) and `memory_low_mark` (integer, bytes) | pulse | the bot | Behind `resource_guard`. Nothing in Home shows a crash loop or low memory today, so StackChan keeps sending both in the check-in until the spec carries them. |
| `ip` | none | none | none | Home already holds the address of the connection it talks to. Drop, unless the owner wants the field shown. |
| `mic_level` | none | none | none | A live sound level of a room is a privacy signal, and only a debug line shows it. Drop, unless the owner decides otherwise. |

## Rules for the change

1. Every new field is optional. A bot that cannot fill one leaves it out, and the hub shows nothing for it.
2. A field only one kind of body can fill sits behind a capability name in `capabilities.KNOWN`, never under a robot's name.
3. Names describe the thing, not the robot: no `stackchan_` or `reachy_` prefix anywhere.
4. The spec change lands first, with a changelog entry and fixtures. Home accepts the new fields next. The bot fills its seams and stops sending the check-in last.

## Versions and capabilities (architect read, 2026-12-25)

Four versions will exist, and the spec description of each names the others: `version` is the bot's program (pulse), `body_version` is the body's own program (pulse), `app_version` is the MaiPai release the robot runs and `daemon_version` the vendor software (state). Home uses `body_version` for "up to date". Producers send only what their capabilities cover; `link.encrypted`, `link.hub_state`, `link.hub_attempt` and `updating` are plain optional fields with no capability.

## Privacy of saved networks

Network names identify where a household lives. If the names are kept, they are owner-only on the hub, never logged, and never reach the companion prompt or any view a robot can read. The safer option is the count alone. This is an owner decision.

## What else must move before the check-in can go

The Home check-in handler does four more things besides storing fields: it records the care mood, it keeps the dashboard link, it ensures the board's clips exist, and it notes the robot's activity. Each moves to the pulse route before the old route is removed. The Home backlog lists them with the files.

## Decision for the owner

Keep or drop `ip` and `mic_level` (both proposed dropped), and send saved-network names or only their count. Everything else follows from the table.
