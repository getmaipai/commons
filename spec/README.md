# spec: the household's shapes

Added 2026-11-27 (MEDIA-SEGMENTS-01): **MediaSegments**, one analysis for
one stored media file, identified by `fileSha256` and `durationSec` rather
than an episode (dynamic ad insertion changes the bytes). Segment records,
the Stack `media.segments` job wire shape, and pure TypeScript helpers live
in `schemas/media-segments.schema.json` and `media/ts/segments.ts`.
Section labels `cold-open`, `theme`, `main`, `interview`, `pretape`,
`credits` and `plugs` are reserved for an additive enum extension.

Source of truth for everything the hub and robot agree on. Platform plan
chapter 3. This is **spec v0.1**: Person, Setting, Memory/Entity/Episode,
the package manifest/recipe/result shapes, the settings registry, the
capability and permissions vocabularies, UI schema v0 (Chat only), both
recipe interpreters, and both host emulators, per the Hub v0.1 scope in
the platform plan's roadmap (chapter 13).

Added 2026-09-05, ahead of the roadmap because the household model needed
it (see `home/docs/dev.md`, "Entities, relationships and grants"):
**Entity**, **Relationship**, and **Grant** (chapter 3's "Capability
grant"), with the relationship-type and grant-action vocabularies. Entity
and Relationship are new shapes chapter 3 does not describe; Grant is one
it does. Still unbuilt from chapter 3: Content ceiling, Integration,
Device, the link API, the LLM and voice contracts.

Added 2026-09-13, same reason (`home/docs/dev/session-b.md`, "Lane 10
item 1"): **Source**, one citation on an assistant reply (CHAT-16's
evidence-ladder replies, `[N]` markers in the reply text) - lives on the
assistant turn (`backend/src/wire.ts`'s `TurnValue`, additive), not a
shape chapter 3 names.

Added 2026-09-14 (SPEC-01, `home/docs/dev.md` sections 12-14 and
"Coherence review, 2026-09-14"): the design pass's own turn-and-memory
migration, one spec bump, declared before any engine item reads a field
of it. **TurnSignal**, **ReplyPlan** and **SubjectRef** (value shapes,
never synced on their own - carried on the new **ConversationTurn**,
the shared turn record the robot syncs, promoting `conversation_turns`
from hub-internal to spec-shaped); **OpenQuestion** (one of the design
pass's four ask mechanisms, the one that needed its own record).
`MemoryRecord` gains `child_disclosure` (a child's own read of a
household fact, separate from `sensitive` and `scope`), `fact_confidence`
plus `confidence_evidence` and `conflicts_with` (credence: how much
support a proposition has, computed later by CRED-01, no writer yet),
`companion` scope, and `retrieval_feedback` (REVIEW-01's own signal, no
writer yet). `Entity` gains `pronouns`. Three new vocabularies:
`entity-kind-nouns.json`, `life-events.json` (serving both AGE-01's
disclosure default and CRED-01's confidence weights, one list), and
`defect-codes.json` (the guard reason enum, the plan-violation
sub-kinds, and REVIEW-01's own review-only codes, declared once).
Additive only: every existing fixture still validates unchanged.

Added 2026-10-08 (GENUI-01): **AnswerBlock**, one typed part of an answer (`spec_sheet`, `data_table`, `chart`, `timeline`, `todo_list`, `image_gallery`, `schedule_card`, `comparison`, `weather_card`, `story_feed`, `article`, `media_card`, `confirmation`, `countdown`, and since spec-v0.1.296 `band`), defined once so the hub, the web kit, Go and the robot render the same record. A block's `props` mirror the kit Element of the same name (the Element's own camelCase prop names; render-only props are left out), and every block carries `alt` as its text fallback. Additive only: `PluginResult.blocks`, the `block` turn-stream event, `blocks` on the stored turn and `returns_blocks` on the manifest are all optional.

Added 2026-11-25: **Ring indicator standard** (`indicator/indicator-standard.md`), the light ring's rows (colour, style, period, brightness, priority) and the palette that the robots' top-row icons and ring share (listening green, speaking cyan, thinking white, getting data violet, face seen yellow, camera pink, trouble amber, down red on the dot only). A robot repo vendors the file and checks its ring table against it. Hand-written.

Added 2026-11-23 (StackChan foundation redesign): **Systems** (`maipai.systems/1`), the system and component model of a robot. Every piece belongs to one system in one of six layers; a system lists components of five types, each with a status per body (`stackchan`, `reachy`, `none`), switch, memory budget, calls in and out, events, tools, settings keys, tests, docs and a safety class. It references part ids (`vocab/robot-api.json`) and capability ids (`vocab/capabilities.json`) and copies neither. The rules a schema cannot hold (layers call down only, one owner per piece of state, ids resolve, every component has an owner) are checked by `scripts/check-systems.ts`; `fixtures/systems/valid-stackchan-example.json` is the worked manifest. Each robot repo keeps its own manifest and runs the check against it.

The error catalogue's *shape* (`ErrorEntry`) and the privacy row shape
(`PrivacyRow`, used by the manifest's `data_sources[]`) are owned by
`@maipai/standards` (std-v0.3.2) and imported by `$ref`, not defined here;
see "Cross-repo schemas" below. The populated error catalogue itself
(`errors/errors.json`) is this repo's own content.

Added 2026-09-30 (STATUS-B1, home docs/plans/status-page-2026-09-30.md): **StatusNote**, one admin-pinned plain-text status note, and **MaintenanceWindow**, one scheduled maintenance window over status-page components. Maintenance status is derived when read; optional RFC 5545 `rrule` and `until` fields describe recurring series, whose occurrences are derived from the clock. The hub enforces that a window ends after it starts. Component ids are declared in the MaintenanceWindow schema.

Added 2026-09-30 (STATUS-C1, home docs/plans/status-page-2026-09-30.md): **StatusEvent**, one append-only row for each status-page component state change, plus the hub boot-gap pair. State duration is the gap to the next row for that component; the hub prunes rows older than 90 days. A component with no rows displays as operational from the earliest row across components. These history and display rules are enforced by the hub.

Added 2026-09-29 (DATA-LOCATION-00a, `home/docs/dev.md`, "DATA-LOCATION"):
the three shapes behind where a household's data lives, declared before
any product writes them. **DataClass** (one class declaration: what a
folder holds, its default place, what a boot does when it is missing, how
it moves, how it is backed up), **DataLocation** (the bootstrap record
`data-location.json`, `schema: 2`: a root, per-class overrides each with a
generation and volume identity, and the move in progress with per-class
steps) and **DataFolder** (the visible `maipai-folder.json` marker in each
class folder). Each product declares its own list of classes in the
DataClass shape; nothing here names a product's layout. Decisions where the
design record left a choice:

- `DataClass.move` is `offline | online | empty` and "download again" is the
  separate boolean `refetch`, as the record's class list has it. A move
  *step's* `mode` adds `refetch` (`offline | online | empty | refetch`),
  because whether this move copies or starts empty is chosen per move.
- `DataClass.sensitive` is one value, strongest wins in the order `none`,
  `personal`, `biometric`, `keys`; the fuller description is `holds` text.
  `size`, `access` and `holds` are prose for the Storage page; the number a
  check enforces is `largestFileBytes`.
- `default.subpath` is a relative, forward-slash path with no `.` or `..`
  segment; the empty string means the base itself (`records` lives in the
  root). The schema pattern uses no lookahead so Pydantic's regex engine
  enforces it too.
- `DataLocation` requires every field (`classes` may be `{}`, `move` may
  be `null`), so a reader has one shape. `writtenBy` is `init | adopt |
  move`, the design's three writers (a rollback is the move's write).
  `householdFolderId` and every move id are ULIDs. `volume` is optional on
  the root and on an override: a writer records it when it can read it.
- A move step keeps `previous` (the class's entry before the switch, the
  same shape as a `classes` value) because the record says rollback puts
  path and generation back from "the step" without naming a field.
  `staging` is null when there is no staging folder (a same-volume rename,
  an empty target). Step `state` is `planned | copying | verified |
  switched | healthy | deleting-old`, the states the design names.
- `DataFolder.schema` is `1` (nothing wrote an earlier marker); the record
  is `2` because the design record says so. `product` is `home | stack |
  bot` in both `DataClass` and `DataFolder`.
- What JSON Schema cannot say is left to the readers in `core` (00b):
  one step per class in a move, a hold class having an empty `degrades`,
  class keys naming a class the product declares.
- Python: `schema`, `class` and `from` are Pydantic-aliased (`schema_`,
  `class_`, `from_`); write a record back with
  `model_dump(mode="json", by_alias=True, exclude_unset=True)`. The tests
  prove that round trip returns the fixture unchanged.

## Layout

| Path | What it is | Hand-written or generated |
|---|---|---|
| `schemas/*.schema.json` | JSON Schema 2020-12, the source of truth for every record and package shape, including Feed, NewsItem, NewsStory, Synth and ShowFormat | hand-written |
| `schemas/synth.schema.json` | Synth identity and life metadata, with the shared persona definition referenced by manifests | hand-written |
| `schemas/show-format.schema.json` | The part, timing, source and audience rules for a show format | hand-written |
| `schemas.resolved/` | A local-only copy of `schemas/` with the cross-repo standards `$ref` swapped for a local file; not committed, `gen-py.sh`'s input | generated build output, gitignored |
| `gen/ts/` | Zod schemas + TS types, one file per `schemas/*.schema.json` | generated, committed. `bun run gen:ts` |
| `gen/py/` | Pydantic v2 models, same schemas | generated, committed. `bash scripts/gen-py.sh` |
| `errors/errors.json` | The error catalogue, conforming to `@maipai/standards`' `ErrorEntry` shape | hand-written |
| `settings/keys.json` | The settings registry (conforms to `schemas/settings-key.schema.json`), including the per-person `notifications.browser.enabled` key | generated from declarations |
| `settings/areas.json` | The settings areas (Account, Home settings, Chat settings), conforming to `schemas/settings-area.schema.json`; `settings/areas-check.ts` checks each registry key has exactly one card | hand-written |
| `vocab/capabilities.json` | The capability vocabulary (3.2), including the KS-00 processor registry rows | hand-written |
| `vocab/robot-api.json` | Robot parts, whole-robot and part verbs, capability references and the `NotSupported` error shape | hand-written |
| `vocab/permissions.json` | The permissions vocabulary, the install prompt's fixed enum (3.2) | hand-written |
| `vocab/relationship-types.json` | What may relate to what, whether it can end, and which statuses it admits | hand-written |
| `vocab/grant-actions.json` | Everything a household can allow or deny per person | hand-written |
| `vocab/entity-kind-nouns.json` | SPEC-01: the nouns a person answers ASK-01's unknown-name question with, mapped to an entity kind | hand-written |
| `vocab/life-events.json` | SPEC-01: the classes AGE-01's disclosure default and CRED-01's confidence weights both read, one list | hand-written |
| `vocab/defect-codes.json` | SPEC-01: the guard reason enum, the plan-violation sub-kinds, and REVIEW-01's own review-only codes, declared once | hand-written |
| `vocab/presence-states.json` | PRESENCE-STATES-01: shared presence states, activity ownership, timing/priority, and web/Eyes/body joins; emotion overlays reference `emotion-map.json` | hand-written; checked against generated state schema and fixtures |
| `vocab/status-model.json`, `status/ts/` | STATUS-MODEL-01: the shared status model (eight states, causes, surface table with `length` and `summary`, copy per audience) and its pure readers `statusCopy`, `summarize`, `surfaceView`; fixtures in `fixtures/status-model/` | hand-written; TS reader, other runtimes read the JSON and pass the fixtures |
| `ratings/`, `vocab/content-ratings.json` | RATING-SPEC-01: the shared content rating scale, ContentRating stamp, ContentRater shape, and outside label map | hand-written; Zod mirrors and helpers are fixture-tested |
| `schemas/settings-change.schema.json` | SETTINGS-AUDIT-01: one record of an owner or admin changing a safety-relevant setting; carries the actor role, never a person | hand-written; generated TS and Python readers |
| `schemas/presence-state.schema.json` | PRESENCE-STATES-01 closed state value, referenced by the additive `RobotState.presence` field | hand-written; generated TS and Python readers |
| `schemas/companion-pack.schema.json` | PACK-01b: strict companion animation and expression pack manifest; valid and invalid fixtures exercise the schema and pure validators. Optional top-level `source: { x0, size }` names the frame the layer coordinates (mouth meta, regions, flows, affines, tracks) are pixels of: a square tile starting at `(x0, 0)` with side `size`; the kit scales by canvas width / size and offsets x by x0. Absent means `{ x0: 224, size: 576 }` (the demo packs); a maker pack in a plain 480 tile declares `{ x0: 0, size: 480 }` | hand-written; generated TS and Python readers |
| `ui/schema.json`, `ui/pages/*.json` | UI schema v0 (Chat only) and the Chat page itself | hand-written; see `ui/README.md` for why this isn't codegen'd |
| `records/ts/` | The cross-field rules for Entity, Relationship and Grant that JSON Schema conditionals cannot carry (neither generator preserves them); TS only for now, like `safety/` | hand-written |
| `interpreters/ts/`, `interpreters/py/` | The Tier 0 recipe interpreter, one per language, kept behaviorally identical | hand-written |
| `interpreters/ts/describeSetting.ts`, `interpreters/py/describe_setting.py` | Per-reader setting descriptions from `SettingsKey.copy`, `control` and `band_default`; both runtimes pass `fixtures/describe-setting.json` | hand-written |
| `interpreters/ts/topicBlock.ts`, `safety/topic-copy.json` | MINOR-TOPICS-01: the sentences a child's or teen's topic block is made of (one copy file keyed by family, band and stance) and the one function that assembles them; stance records live on the content-ceiling band records | hand-written |
| `interpreters/ts/hostList.ts` | MINOR-SEARCH-01e: the one reader of a synced blocked-site list file (`hosts` or `domains` format), used by the catalog re-pin and the hub sync so their entry counts agree; cases in `fixtures/host-list/cases.json` | hand-written |
| `emulators/ts/`, `emulators/py/` | A deterministic offline stand-in for the `host.*` RPC surface (4.9), one per language | hand-written |
| `safety/ts/`, `safety/corpus/` | The deterministic multi-signal safety classifier (4.3), TS only for now (see `safety/README.md`); the labelled corpus it's tested against | hand-written |
| `stack/` | The wire shapes MaiPai Stack speaks to Home (role request and reply headers, the event feed, the health item, the job, the settings and precious-state declarations, the speech wire, the token count, the choices API behind the AI and models page); their JSON Schemas sit in `schemas/` like every other shape, but their Zod mirrors in `stack/ts/` are hand-written and round-trip tested (`tests/ts/stack-fixtures.test.ts`) rather than generated, because the generator drops the per-branch required fields inside their `allOf`/`if`/`then` conditionals; `scripts/stackSchemaNames.ts` is the one list that excludes them from `gen:ts` and the bundle. | hand-written |
| `assets/robot-assets.json` | The pinned list of model files a robot downloads (7 rows: id, file, sha256, byte size, licence, source URL, kind) | hand-written |
| `body/ts/` | COMPANION-PROMPT-01: the reader that turns a robot's declared capabilities into the body sentences of its prompt, from `vocab/bot-capabilities.json` | hand-written |
| `diagnostics/to-redact.json` | The categories a redacted diagnostics download leaves out (7), each with the reason; the diagnostics code and its test both read it | hand-written |
| `discretion/topics.json`, `discretion/scenarios.json` | The shipped discretion topic list and the judge scenarios Home measures against | hand-written |
| `ease/presets.json` | EASE-OF-USE-01: what each ease preset sets (text size, spacing, targets, motion, contrast and the help switches) and the numbers behind each value; the kit's token CSS is generated from it | hand-written |
| `llm/` | The `chat` role's wire contract (OpenAI-compatible HTTP client, types, a stub server), the guard, naturalness, routing and tool-call corpora; see `llm/README.md` | hand-written |
| `log/events.json` | The catalogue of named log events (11), each with its component, description and fields, plus the trace policy | hand-written |
| `news/` | `feed-lists.json` (the news feed lists and which age bands are offered or default to each) and `topics.json` (the news topics with label, icon, description, bands and section style) | hand-written |
| `search/` | `blocklists.json` (the blocklist categories, which age bands default to or are locked to each) and `searxng-engines.json` (the search engines per group, with the minimum engine counts) | hand-written |
| `sound/ts/` | The sound event classes, read from `vocab/sound-events.json` | hand-written |
| `streaming/ts/` | `lineReader.ts`, the shared reader for newline-delimited streams that buffers across chunk boundaries | hand-written |
| `voice/` | The `tts` role's wire contract and the `stt` types (TS and Python clients, a stub server), speech normalization, sentence splitting and `speech-sounds.json` (fillers and other speech sounds); see `voice/README.md` | hand-written |
| `fixtures/records/` | One valid example per record schema, round-tripped through both generated model sets | hand-written |
| `fixtures/recipes/` | Recipe + inputs + expected result, run through both interpreters to prove they agree | hand-written |
| `stack/ts/` | The Stack's wire shapes (role request/reply headers, the event feed, health, settings, precious-state, the STT session types, the job, the token count, the choices API in `stack-choices.ts`) - hand-written Zod, excluded from `gen:ts`/`bundle-schemas.ts` (their schemas' `allOf`/`if`/`then` conditionals aren't reliably preserved by either generator; see "Moved from `home/spec`" below) | hand-written |
| `fixtures/<stack-shape-name>/` | `valid-*.json`/`invalid-*.json` pairs for each `stack/` shape, round-tripped through both its JSON Schema and its hand-written Zod mirror | hand-written |
| `fixtures/data-class/`, `fixtures/data-location/`, `fixtures/data-folder/` | `valid-*.json`/`invalid-*.json` for the three DATA-LOCATION shapes, round-tripped through the JSON Schema and both generated model sets (`tests/ts/data-location-fixtures.test.ts`, `tests/py/test_data_location_fixtures.py`) | hand-written |
| `tests/ts/`, `tests/py/` | The tests that make every proof above real, not asserted | hand-written |

## Generating

```
cd spec
bun install
bun run gen:ts        # -> gen/ts/
bash scripts/gen-py.sh # -> gen/py/ (needs uv)
```

Both are committed output. `home`'s `check.sh` regenerates both and fails
if the result differs from what's committed, so a schema change without a
regeneration is caught, not shipped silently.

## Testing

```
cd spec
bun test                        # TS: fixtures, recipe conformance, the UI schema, the host emulator
uv run pytest tests/py -q       # Python: the same four, mirrored
uv run ruff check . && uv run ruff format --check .
```

All of this runs from `commons`'s `scripts/check.sh`.

## Cross-repo schemas: how `@maipai/standards` gets imported

`manifest.schema.json`'s `data_sources[]` `$ref`s
`https://getmaipai.github.io/.github/standards/schemas/privacy-row.schema.json`
(a sibling repo's schema, the same way `settings-key.schema.json` is
`$ref`'d within this repo). Both codegen targets need this resolved
before they can run, but differently:

- **TS** (`scripts/gen-ts.ts`): `$RefParser.dereference()` inlines it
  directly via a resolver override that maps the standards `$id` base back
  to `../.github/standards/schemas/` on disk (`MAIPAI_STANDARDS_DIR`
  overrides the sibling path).
- **Python** (`scripts/gen-py.sh`): first runs `scripts/bundle-schemas.ts`,
  which copies every `schemas/*.schema.json` byte-for-byte into
  `schemas.resolved/`, rewrites only the standards `$ref` string to a bare
  local filename, and copies the referenced standards schema alongside it.
  `datamodel-code-generator` then resolves it exactly the way it already
  resolves `settings-key.schema.json`: as a same-directory file, producing
  a real `from . import privacy_row_schema` line, not an inlined blob.

Both stop short of `$RefParser.dereference()`/`.bundle()` on the *whole*
document: either one, tried first, corrupted `recipe.schema.json`'s
internal `oneOf` of seven step types into a pile of duplicate, oddly
numbered classes (or, for `.bundle()`, something `json-schema-to-zod`
couldn't follow at all and silently fell back to `z.any()`, losing
validation entirely). The `gen-ts.ts`/`bundle-schemas.ts` comments explain
this in more detail; don't "simplify" either script back to a blanket
resolve without re-checking `recipe.ts`'s `steps` field afterward.

This means `standards/gen/ts/` and `standards/gen/py/` (in the sibling
`.github` checkout) need to already be generated before `commons`'s codegen
runs; `commons`'s `check.sh` verifies that for you ("spec: standards gen/
presence") before regenerating and diff-checking `gen/`.

## Moved from `home/spec` (spec-v0.1.0)

This workspace was `home/spec` through 2026-09-20; see
[`shared/docs/dev.md`](../docs/dev.md) for the move (step 6 of the
refocus's 0c) and [`home/docs/dev.md`](https://github.com/getmaipai/home/blob/main/docs/dev.md)
for everything built here before the move - that history is still the
real design record for Person, Setting, Memory/Entity/Episode, the
package shapes and the rest, only the location changed. `home`'s own
`spec/` workspace is gone; Home pins this one (see "Pinning this
workspace" below). RF-05b folded in the Stack's nine wire shapes
(role request/reply headers, the event feed, health, settings,
precious-state, the STT session types, the job) into `schemas/`,
`fixtures/` and `stack/` the same tag, moved whole from
`stack/backend/src/spec/`. Their schemas run through the standards
gen/presence and drift checks like every other schema here, but their
Zod (and Python) models stay hand-written in `stack/ts/`, excluded from
`gen:ts`/`bundle-schemas.ts`'s own sweep - tried the other way first
in `spec-v0.1.1`, reverted the same tag when the generated Zod silently
lost three `stack-event` fixtures' required-field checks (an `allOf`/
`if`/`then` conditional, the same class of gap `records/ts/validate.ts`
already documents neither generator preserves). `spec-v0.1.1` also
fixed every schema's `$id` and `gen-ts.ts`'s `LOCAL_ID_BASE`, still
saying `home/spec` after the move, plus two consumers (`ui/`'s own
`@maipai/spec` pin, `ui/src/schema/catalog.test.ts`) still pointing at
the now-deleted `home/spec` directly - see `docs/dev.md`'s correction
entry for the full account.

## Pinning this workspace

Mirrors `core` and `ui` (`../core/README.md`, `../ui/README.md`,
"Pinning this workspace"): no registry. A TypeScript consumer adds
`"@maipai/spec": "file:../../commons-tags/spec-<tag>/spec"` to its `package.json`
(adjusted for its own depth) and runs `bun install`. A Python consumer
(the robot) points `uv`/`pip` at this directory directly - see "How the
robot pins this" below for the exact form until a first tag is cut. The
pinned tag is stated in the consumer's own dev docs and checked by its
`check.sh` against this workspace's `package.json` version, the same
honesty-of-the-pin contract as `core` and `ui`.

## How the robot pins this

Not wired up yet (there is no `bot` content to pin it from this session).
Per platform plan chapter 3, once this reaches `spec-v0.1.0`, `bot` pins it
as `maipai-spec @ git+https://github.com/getmaipai/shared@spec-v0.1.0#subdirectory=spec`
and runs the same fixtures in `tests/py/` against its own stores.

SPEC-01 (2026-09-14) landed inside that same `spec-v0.1.0` target, before
the move to `shared`: `bot`'s own docs (`AGENTS.md`, `docs/dev.md`,
`docs/BACKLOG.md`) already name `spec-v0.1.0` as the one version to pin,
before this migration and after it alike, so nothing in `bot` changes
because of it beyond the repo the URL points at above - one pin note for
the whole of spec v0.1, not a second bump per migration that lands
inside it.

## Why two generated model sets for the same JSON Schema

The hub is TypeScript (Bun), the robot is Python (federation on shared
contracts, decision 1). Both read and write the same record shapes, so
both get real generated types instead of hand-maintained parallel ones
that drift. A cross-file `$ref` (the package manifest's `config[]` uses
`settings-key.schema.json`) round-trips through both generators; that's
part of what `tests/ts/fixtures.test.ts` and `tests/py/test_fixtures.py`
prove, not just that a single flat schema converts.

**Order of operations when a schema changes** (learned 2026-09-23, the
spec-v0.1.25 cut): regenerate (`bun run gen:ts`, `bash scripts/gen-py.sh`),
then stage the schema, the fixtures, the tests and every regenerated file
in `gen/` by name, then run `scripts/check.sh`, then commit and tag. The
gate's drift step diffs `spec/gen/` against the index, so a correct but
unstaged regeneration reads as drift and the gate goes red for nothing.

Added 2026-11-02 (MUSIC-STUDIO-S2, MUSIC-LISTEN-C5): **SongStyle** (a saved way a song should sound: style words and a few knobs, never lyrics; the one 'make one like this' shape) and **MadeArtist** (a band the household made: name, back story, members, portrait, logo). Both carry the shared record fields (id, source, provenance, clock stamp, `created_at`, `updated_at`, `deleted_at`) and use ONE `style` definition (`song-style.schema.json#/$defs/style`) and ONE `seed` field (a file made here or a library media-item). The AnswerBlock gains the `band` kind. Additive only.

Added 2026-11-02 (MUSIC-STUDIO-ALBUM): **MadeAlbum** (an album the household made: title, band, cover, ordered track ids; the same shared `style` and `seed` as SongStyle and MadeArtist) and the AnswerBlock kinds `album` and `song_style`. `band`, `album` and `song_style` blocks may be `editable`; saving an edit reports `edit_band`, `edit_album` or `edit_song_style` with only the changed fields. Additive only.
