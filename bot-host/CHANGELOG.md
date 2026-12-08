## bot-host-v0.6.0: shared configuration and voice brain (2026-12-08)

Moves the brain, brain setup and route framework into the shared host package. The body supplies identity, state reporting, assets and speech adapters. Adds shared configuration models and a reader that validates the bot's complete robot.toml composition without owning its unit keys.

## bot-host-v0.5.0: reply variants, reply tags, speaker evidence, model assets (2026-12-08)

Slice 4 step 2, the leaf modules the voice brain needs: `reply_variants`, `reply_tags`, `speaker_evidence`, `model_assets`, moved from the StackChan host. No bot names, no bot imports. Also `BotIdentity.product_name` and `persona_text`.

## bot-host-v0.4.0: bot identity and the host lifecycle basics (2026-12-08)

`maipai_bot_host.identity` (`BotIdentity`, `configure`, `current`): a bot names itself once (command, API prefix, settings port variable, its own watched-part rows) and shared code reads it instead of writing a bot name. Moved from the StackChan host (stackchan 532bf611; earlier history is in that repo): `supervisor`, `part_labels` (advice text takes the bot's command), `child_gate`, `chaos`.

## bot-host-v0.3.0: the language framework (2026-12-08)

`maipai_bot_host.i18n` (`t`, `catalog`, `normalize`, the merged catalogs), the word tables `i18n_*.py`, the tier 1 and fill word files (`i18n_tier1/`, `i18n_fill/`), `dashboard_languages` and `spelling_aliases`, moved from the StackChan host with their history. Self-contained: no import of any bot. The line-by-line history of these files before the move is on the branch `history/bot-host-i18n` (166 commits from the StackChan repo, path-renamed); the landing tool cannot replay it into `main`. Debt: 147 strings still name the first bot; a test holds that number as a ceiling that may only shrink, and the fix is a bot-name token filled in by each bot.

## bot-host-v0.2.0: the hal seam (2026-12-08)

`maipai_bot_host.hal` (seam, envelope, errors), moved from the StackChan host with its history. Imports are now `from maipai_bot_host.hal.seam import ...`. Adds numpy and pydantic as dependencies. Known gap: the seam's axes and `HeadPose`/`AntennaPositions` are shaped for head-and-antenna bodies; a body with legs or no head needs the seam generalized before its repo uses it.

## bot-host-v0.1.0: packaging (2026-12-08)

First tag. An installable Python package with a real build system, a version test and the no-bot-import test. No framework code yet.
