---
title: "Remote access as one shared page"
type: explanation
audience: developer
---
# Remote access as one shared page

Proposed, not built. The pairing store, the action log, the access routes and the three access pages know no robot, so they move to commons `bot-host` behind a capability `remote_access`. The cue and the actions stay in each bot's body. Review, a full gate and an architect verdict come before any tag.

## What moves and what stays

| Part | Where | Why |
|---|---|---|
| Pairing store (settings, controllers, hashed tokens) and the append-only log | commons, moved as is | They name no robot. |
| Routes `GET /remote-access` and `POST /remote-access[/pair\|allow\|revoke\|act]` | commons, in `settings_backend` | Same paths on every bot. |
| Pages `system/access`, `system/controllers`, `system/activity` | commons `settings_ui/p_remote_access.py` | One page for all bots. |
| The cue shown on the robot, the trust boundary with the unit, the Remote control page | each bot's body | They describe one robot's hardware. |

## The seam

`seams.set_remote_actions(act, has_cue)` runs one action for a controller and reports whether the robot can show that something remote is happening. A bot that does not declare `remote_access` answers 404 before any store write, so Reachy shows nothing and stores nothing.

## What the shared code must guarantee

Each item gets a failing test first.

1. A token is shown once and stored only as a hash. No token, and no exception text, reaches a log, an error or a response.
2. Pairing is bounded: a small cap on waiting requests, a cap on the file, a rate limit, and a full list refuses the new request instead of pushing out an old one.
3. An action needs a paired controller and access switched on, checked again right before the action runs, so removing a controller or turning access off takes effect before the next action.
4. Log rows have a fixed maximum size for every field.
5. Every failure answers with a plain sentence: what went wrong and what to do.
6. Admin routes accept only a same-origin browser or a local tool. The shared server already enforces this and a test locks it.
7. One store instance per host, because its lock is per instance.

## Where each rule stands today

StackChan ships rules 1 to 5 as of its Remote access hardening commit. Rule 6 is covered by the shared server tests. Rule 7 is part of the move.

## Reachy

Reachy has no remote controllers and no cue, so it declares nothing. A feature without both halves stays hidden.

## Order of work

Note, independent read, failing tests, related tests, then the commit that pins the tag. The move is verbatim: tests move with the code and nothing is rewritten. `asset_signing.py` handles keys and waits under the same terms.
