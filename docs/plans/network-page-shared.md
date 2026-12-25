# Network page, shared (design note, 2026-12-25)

Status: architect APPROVED 2026-12-25 with four changes, applied below. Moves the bot-neutral part of StackChan's `settings_ui_p_network.py` (146 lines of page JS) into commons `bot-host` as `settings_ui/p_network.py`, capability `network_page`, and gives Reachy the page it lacks.

## What the StackChan page does today

1. **Run a check**: asks the robot to test its way to the hub and lists each step (ok, warn, fail) with a summary and a fix sentence.
2. **Paired robots**: each robot with Online or Offline, plus this computer's address.
3. **Away from home**: a status card (Not set up, Joining, On, Off), a Turn on or off row, details, a test, and a setup wizard that adopts the robot by USB, takes a Tailscale key, seals it with the pairing key and sends it to the unit.

## Split

| Part | Where | Why |
|---|---|---|
| Check view (steps, summary, fix) | commons page, facts from a seam | any bot can test its route to Home |
| Paired robots list and this computer's address | commons page, facts from a seam; address from `host_address` and `tailnet_address` | both bots have it |
| Away status card and the on/off row | commons page; the bot says phase, line, address and whether it can turn it on or off | Reachy has a tailnet too |
| Away setup wizard (adopt by USB, seal the key, unit `travel` tool) | StackChan only, a hook the shared card calls (`away_setup`) | firmware key sealing |

## The contract

`GET <api>/network` returns, from the bot's seam `set_network_facts(read, run_check, set_away)`:

```
{"checks": [{"state": "ok|warn|fail", "line": str}], "summary": str, "fix": str,
 "robots": [{"name": str, "online": bool}], "address": str,
 "away": null | {"phase": "not_set_up|joining|on|off", "line": str, "address": str, "can_toggle": bool, "can_setup": bool}}
```

`POST <api>/network/check` runs `run_check` and returns the same `checks`, `summary`, `fix`. `POST <api>/network/away {"enabled": bool}` calls `set_away`. A bot with no tailnet returns `away: null` and the card is hidden. The page reads only these fields; no robot id, firmware name or Tailscale key crosses it. Every sentence a bot returns says what went wrong and what to do. The route sits behind the settings admin check like the other settings routes.

## Credentials

No key or code crosses the shared page. The StackChan wizard keeps the key out of the page after send (the field is cleared before the request) and stays in StackChan's module; the shared card only calls the hook.

## What each bot fills

- StackChan: facts from its unit tools (`network-test`, `travel`), the wizard hook, the paired units.
- Reachy: facts from its own checks (the hub address answers, the agent link answers, this computer's tailnet address from `tailnet_address`); `away` from the host's own Tailscale state, with `can_setup: false` until Reachy has a key flow. Reachy's seam is a separate branch in the Reachy repo.

## Tests (failing first)

1. The shared page renders for two bot identities with different facts; with `away: null` the Away card is absent.
2. `GET /network` returns exactly the contract fields and no field outside it (a bot returning extra keys is trimmed).
3. A seam that raises gives a plain sentence and status 200 with `checks: []`, never a traceback or exception text.
4. The page words are in commons i18n; no real addresses in fixtures (192.0.2.x, 100.64.0.1).
5. The behavior guard sees capability `network_page` declared by both bots.

## Not decided here

Home mirroring a robot's network state (Home owns it later); the Tailscale key flow for Reachy.

## Changes from the architect verdict (applied)

1. **No second status surface.** The check steps come from the existing health document (`health.py`, `<api>/health`) and `link/status` and `link/watchdog`. The seam `set_network_facts` supplies only extra steps (a bot's own route tests, for example StackChan's unit `network-test`). The page never keeps a health source of its own.
2. **The p_wake pattern, exactly.** Add `network_page` to `capabilities.KNOWN` first; the page is hidden with `capabilities.when_supported`. Both routes (`GET network`, `POST network/check`, `POST network/away`) are registered in the `settings_backend.py` route tables, which pass the admin argument and answer 403 to a non-admin with a plain sentence ("Only an admin can change the network settings. Sign in as an admin and try again."). A test covers the 403 on each POST. `set_network_facts` is a plain `set_*` setter in `seams.py`.
3. **Contract limits.** The reply is trimmed to an allowlist of fields. Every address passes `ipaddress` validation or is dropped. A seam that raises gives a plain sentence and `checks: []`. `set_away` takes only `enabled`: a body with a key (anything starting `tskey-`, or any field other than `enabled`) is refused with a plain sentence and nothing is forwarded. A test sends a `tskey-` value and proves it is refused.
4. **Supersedes.** StackChan's `settings_ui_p_network.py` (check, robots and Away card parts; the wizard stays). It is deleted from StackChan in the same change that pins the new tag, and the wizard module is listed in `shared-code-allow.txt` or `body-seams.txt` with a reason. Reachy declares `network_page` in `BotIdentity.capabilities`, fills the seam, and pins the tag in `host/pyproject.toml` (with `install.sh` and `uv.lock`) in its own branch.

## Follow-up: one Away card for every bot (open, as built in 0.104.0)

0.104.0 ships the away card as status only (Reachy fills it from this computer's tailnet address; StackChan passes none) and no switch route, because no bot can switch it from this page yet. Two Away designs exist today and are not yet one: the shared status card (commons) and StackChan's Away tab with its USB-adopt wizard and Tailscale key sealing (body). Target: one Away card for all bots, with the key sealing as StackChan's hook behind it, and the `POST /network/away` switch (body exactly `enabled` plus the kit's `lang`, every other key refused, tested with the body the page's `api()` builds) added with the first bot that can really switch the connection. Until then StackChan's Away tab stays in its seam list (`docs/design/body-seams.txt`), labelled as the hook, not a second design.
