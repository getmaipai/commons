# @@BOT_NAME@@

One sentence on what the robot does. Bot-owned page: sync-bot.sh never overwrites it.

- Package: `@@PACKAGE@@` (Python module `@@MODULE@@`, command `@@COMMAND@@`)
- Repo: https://github.com/@@REPO@@

## Start

```
bash scripts/install-hooks.sh
bash scripts/check.sh
```

## Where things are

- Commons first: shared code and shared docs live in commons `bot-host`; this repo keeps only what is true for this robot's body (see `AGENTS.md`, "Commons first").
- `AGENTS.md`: the rules for every session and worker.
- `host/`: the host program.
- `scripts/INDEX.md`: one line per script.
- `docs/design/INDEX.md`: one line per file, generated.
