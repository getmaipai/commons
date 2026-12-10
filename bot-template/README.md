# bot-template

The repo skeleton every MaiPai robot repo starts from: the same hooks, gate scripts, root files and `AGENTS.md` rules. A script fix is made here once and `sync-bot.sh` carries it to each bot.

## What is inside

- `files/`: the generic repo files, with placeholders. Hooks, `scripts/` (gate, hygiene, lint, landing, background runs), root files, issue forms and `AGENTS.md`.
- `new-bot.sh`: copies `files/` into a new repo and fills in the placeholders.
- `sync-bot.sh`: shows or applies the difference between the template and a bot repo.
- `seeds.txt`: files the bot owns after the first copy (README, SECURITY, VERIFY, spelling allow-list).
- `tests/test_new_bot.sh`: generates a sample repo and proves the whole path.

The docs site is separate. Run `scripts/new-site.sh` from commons; see [the docs-kit README](../docs-kit/README.md).

## Start a new bot

1. Run from the commons checkout:

   ```
   bash bot-template/new-bot.sh ../x --name "MaiPai for X" --command x --package maipai-x --module maipai_x --repo getmaipai/x
   ```

2. The script prints each file it wrote or kept. It never overwrites a file unless you add the force flag.
3. In the new repo: `git init`, `bash scripts/install-hooks.sh`, `python3 scripts/make-script-index.py`, `python3 scripts/repo-map.py`.
4. Create the private word list `~/.config/maipai/no-mention-words.txt` (one name per line, never committed). The hygiene check refuses to run without it.
5. Fill in `## This robot` in `AGENTS.md`, then run `bash scripts/check.sh`. It must end with "check: ALL PASSED".

## Adopt it in an existing bot

1. Create `.bot-template` in the repo with the five values (`BOT_NAME=`, `COMMAND=`, `PACKAGE=`, `MODULE=`, `REPO=`, one per line).
2. List every file you want to keep as your own in `.bot-template-ignore`, one path or glob per line.
3. Run `bash bot-template/sync-bot.sh <repo> --check`, read the diffs, then `--apply`.

## Ship a fix to every bot

1. Change the script in `bot-template/files/scripts/`, run `bash bot-template/tests/test_new_bot.sh`, land it in commons.
2. For each bot, run `bash bot-template/sync-bot.sh <repo> --check`. It names each drifted file and shows the diff.
3. Run it again with `--apply`, read `git diff`, and commit the files by name.

## Commons first

Every bot follows the same design; shared work goes to commons `bot-host`, and a bot declares the capabilities (`BotIdentity.capabilities`) its body implements. `boundary-check.sh` fails on a bot file that copies a shared module or docs page; the lists come from `python3 bot-template/make-shared-lists.py` (a commons test fails when they are stale). The deciding question is "is it bot-neutral and reusable by another bot?". Rule text: "Commons first" in `files/AGENTS.md`.

`AGENTS.md` is synced only above its `## This robot` heading; the bot's own text below it is never touched. Add `scripts/check-extra.sh` for gates only your bot has, `scripts/verify-<mode>.sh` for extra verify modes, `scripts/test-giants.json` for the test map, and `scripts/typecheck-files.txt` for the type-checked files. Sync never overwrites these.

## Placeholders

| Placeholder | Example | Used for |
|---|---|---|
| `@@BOT_NAME@@` | `MaiPai for X` | Titles and prose |
| `@@COMMAND@@` | `x` | The command a person runs, such as `x check` |
| `@@PACKAGE@@` | `maipai-x` | The package name |
| `@@MODULE@@` | `maipai_x` | The Python module under `host/`; the boundary check allows only it and `maipai_bot_host` |
| `@@REPO@@` | `getmaipai/x` | GitHub links in the issue forms |

## Machine settings

`scripts/gitx.sh` and `scripts/fresh-check.sh` read `MAIPAI_GIT_ENV`: the path of an env file that sets up https for git. A machine without it runs plain git.

## Test

```
bash bot-template/tests/test_new_bot.sh
```

It prints `PASS` and exits 0 when generation, hygiene, the gate and drift detection all work.
