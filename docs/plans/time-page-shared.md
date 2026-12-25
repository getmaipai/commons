# Time page, shared (design note, 2026-12-25)

Status: proposed. Moves the bot-neutral part of StackChan's System > Time page into commons `bot-host` as `time_page` (capability `time_page`, bot-host 0.105.0).
Page type: design note. Summary: one Time page for every bot: the zone, where the robot gets the time (this computer, a public server from a short list, or the person's
own), and a Test button that asks one SNTP question from this computer; each bot supplies only what it can read and change.

## What the StackChan page does today (read from the code)

- `sntp_probe.py` (126 lines, standard library only): `check_source` (the one rule for a valid source: `host`, a DNS-style name, or an IPv4 address, 63 characters at most),
  `POPULAR` (six public servers with plain titles), `probe` (one SNTP packet only when the person presses Test, 3 s timeout, resolver guarded by a thread, a private address tested like any other).
  Nothing in it is StackChan's. Its test is `tests/test_sntp_probe.py`.
- `unit_extras.py`: `time_view` (saved choice, whether the robot can change it, status, one plain line), `save_time_source` (rule check, send to the unit's `self.time.*` tools, keep
  the choice), `time_test` (the Test button: probe plus one plain sentence per outcome), `save_zone` and `set_clock_now` (the zone is the unit clock store; it is also System > Advanced > Time zone).
- `settings_ui_p_time.py` (40 lines of page JS): the zone select, the list of sources, the address field, the Test row, the status line and two privacy sentences.
- Plain sentences: `time_test_*` and `time_*` in `unit_extras.py` (English and Spanish).

## Split

| Piece | Where | Why |
|---|---|---|
| `sntp_probe.py` (rule, list, probe) | commons, moved verbatim | bot-neutral, no robot involved; one definition of a valid source |
| the Test sentences (`time_test_*`) and the page words | commons `i18n_time.py` | one place for words every bot shows |
| `time_page.py`: the view allowlist, `test(source)` | commons | the page's document and the Test answer are the same for every bot |
| routes `GET <api>/time`, `POST <api>/time`, `POST <api>/time/test` (admin only) | commons `settings_backend.py` tables | follow `network_page` and `p_wake` |
| the page module `settings_ui/p_time.py` | commons | one page; rows `timesource` and `timezone` |
| read and change the source and the zone | the bot, through `seams.set_time_facts(read, save_source, save_zone)` | a robot's clock is its own hardware (StackChan: firmware `self.time.*` tools; Reachy: the Pi's own clock) |

The picked robot comes from the shell's `pickedUnit()` (the left-column picker, `seams.set_left_top`): the page sends `unit` in the query and in the POST body; a bot with one body ignores it.

## Contract

`GET <api>/time?unit=<id>` returns `{"source": str, "state": "host|synced|stale|not_yet|no_reply|network_down|offline|unsupported", "line": str, "supported": bool,
"servers": [{"address","title"}], "zone": null | {"id": str, "zones": [{"id","label"}]}}`; the servers always come from `POPULAR`, never from the bot.
`POST <api>/time` takes exactly `source` (plus the kit's `lang` and the optional `unit`); the rule runs here first, so a bad name is refused with a plain sentence before the bot sees it.
`POST <api>/time/zone` takes exactly `zone` (plus `lang`, `unit`). `POST <api>/time/test` takes `source` (plus `lang`, `unit`) and needs no robot.
Every other key is refused. A seam that raises gives one plain line with no exception text. Free text from a seam is cut and any `tskey-` value masked (the same `_text` as the Network page).
The routes and the seam setter ship with their first caller: StackChan passes all three functions; Reachy passes `read` only (a robot whose clock this host cannot change shows `supported: false` and the controls off, plain line saying who sets its time), so Test and the list still work.

## Failing-first tests

1. `check_source` and `probe` keep the existing `test_sntp_probe.py` cases, now in commons (moved with the module).
2. The routes: admin 403 on all three, absent when `time_page` is not declared, the capability checked before the module import.
3. `POST /time` with a bad name returns the plain sentence and never calls the seam; with an extra key returns 400.
4. `POST /time/test` with `host` says nothing outside the home is contacted; with a stand-in clock and socket returns the right ahead, behind and same sentences; no answer and not found give the sentences with the fix.
5. A seam that raises or hangs gives the plain line; a `tskey-` value in a seam line is masked.
6. The page module names no bot and posts the body the kit's `api()` builds (`{lang, unit, source}`), driven through the route.

## Supersedes (in StackChan, in the commit that pins the tag)

`settings_ui_p_time.py`, `sntp_probe.py`, `time_test` and the `time_test_*` sentences in `unit_extras.py` are deleted; `time_view`, `save_time_source`, `save_zone` stay as the seam's three functions.
The zone row of System > Advanced keeps its own place (the same setting); it is not touched here. Reachy fills `read` only.

## Open

`set_clock_now` ("set the unit's clock from this computer") is a separate button on StackChan's Advanced page and stays StackChan's.
