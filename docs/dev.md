## docs-kit-v0.1.0: one site kit and a site scaffold (2026-12-08)

The Stack and Home each carried a copy of the same site kit (`docs/site/src/kit`, `docs/site-fumadocs/src/kit`). It is now the fourth workspace, `docs-kit/` (`@maipai/docs-kit`, tagged `docs-kit-vX.Y.Z`, public, imports no product), with a scaffold and `scripts/new-site.sh`. Chrome is standard: one Docs link, Sponsor, View on GitHub, a legal notice link and the licence line; no star counts. Decision: Jesse, 2026-12-08 (docs-gate brief, decisions 9 to 11). commons has no `docs/design/RULES.md`, so no architect verdict applies. Adoption (swap each site's copy for the package) is one session per repo.

## bot-host: one shared host framework for every bot (2026-12-08, owner)

Many bot repos (`stackchan`, `reachy-mini`, later ones) run the same host: the server page, brain setup (own model, small local model, cloud, MaiPai Home), settings, languages, pairing, install and updates. A fix made once should reach every bot by bumping a pin.

- A Python workspace `bot-host` (package `maipai-bot-host`, tag `bot-host-vX.Y.Z`) and a `bot-template` workspace (repo skeleton, docs layout, checks) join `ui`, `core` and `spec`. Python stays the host language.
- `spec` keeps definitions and fixtures only; each bot repo vendors a stamped copy with a drift check.
- The package imports no bot and no MaiPai product; a bot never imports another bot; robot repos never import Home. Bots plug in through a body plug-in API (profile, capabilities, settings pages and options, setup steps).
- Users install one bot with one command and never clone another repo; the host arrives as a pinned dependency.
- This replaces the 2026-11-15 "no shared robot code repo" rule in the `stackchan` decisions (items 2 and 10, amended the same day).
- Phase 1 (2026-12-08): the `bot-host/` workspace exists with a real build system, a clean-install check in `scripts/check.sh` and tag `bot-host-v0.1.0`; the framework code arrives in phases 2 to 4.

## spec-v0.1.223: a package's settings section may omit scope (2026-10-23)

Section `scope` is required only in the central file (checked by `checkAreas`); package manifests that contribute a `settings_area` stay valid.

## spec-v0.1.221: the household page is "Household and people" (2026-10-23)

The page and its first card were both "Household", so Home's accessibility gate reported two landmarks with one name on the default Settings page. Label only; ids unchanged.

## spec-v0.1.215: a package's settings area may omit scope (2026-10-23)

spec-v0.1.209 made `scope` required on every settings area, which also invalidated every bundled and community package manifest that contributes a `settings_area`. `scope` is optional in the schema again (a package area reads as person); `checkAreas` still requires it in the central areas file.

## spec-v0.1.220: one Settings area with section scope (2026-10-23)

One guest-openable Settings area replaces the unreleased Home and Account area split. Its column groups seven personal pages under Yours and nine household pages under The home. Sections carry `scope`; household pages require admin or narrower access. The prior two-area structure never shipped. Version 0.1.218 remains unreleased.

## ui-v0.5.317: the settings tab strip has no dangling aria-controls (2026-10-23)

The shell draws only the tab list; the host draws the panel, so each trigger's `aria-controls` named an element that did not exist (axe `aria-valid-attr-value`, critical, on Engines and AI). The triggers now omit it.

## ui-v0.5.318: phone data table values wrap long strings (2026-10-23)

Phone card rows let value cells shrink and wrap unbroken strings, preventing
paths, ids and commands from widening the viewport.

## ui-v0.5.321: compact SectionSidebar tooltips do not poison later tests (2026-10-23)

Radix Tooltip's portal and focus lifecycle left asynchronous work in happy-dom
after SectionSidebar tests, causing later tests in the same Bun process to
time out. Compact search and collapse controls use native `title` hints instead;
their labels, shortcut text, and behavior remain available. The settings
accessibility test also follows the renamed `section-sidebar-search-input` slot.

## spec-v0.1.214: the hub port stays on the Network page (2026-10-23)

strict one-card-per-group moved `household.network_port` (the hub port, an expert key) to the Developer card, where Home draws no expert controls, so the port would have vanished. It is drawn by a card in the Network section (expert only), through a narrow `EXPERT_OUTSIDE_DEVELOPER` allowlist in `areas-check.ts` that only shrinks. Home keeps passing the key as an extra expert key for that section.

## spec-v0.1.213: Engines and AI keeps its Manage links (2026-10-23)

spec-v0.1.209 dropped the `Manage` card (AI models, Engines links) from the Home `ai` section; Home's port test needs both links. Restored on the Overview tab.

## spec-v0.1.212: Engines and AI keeps its trail view (2026-10-23)

Note: the tag `spec-v0.1.211` was pushed by mistake on a commit whose package version is 0.1.210; it is unused and must not be pinned. Use `spec-v0.1.212`.

spec-v0.1.209 dropped `trail_view: home.engine_admin` from the Home `ai` section while tabbing it, so the install plan, models, engines console and token controls had no view to draw them. Restored; `view_tab` is not used there (the view receives the open tab and draws the parts that belong to it).

## spec-v0.1.210: the settings cap counts a section's own view, not a card's (2026-10-23)

`checkSettingsCap` read `view`, `lead_view` and `trail_view` from cards, where the schema has none (they belong to the section), which Home's typecheck of the spec source flagged. A section's view now counts as one setting on its summary tab. No behaviour change while `SETTINGS_CAP_ENFORCED` is off.

## spec-v0.1.209: settings tabs, detail views and area scope (2026-10-23)

Settings areas now declare household or person scope, sections may declare
ordered tabs and record detail views, and cards may belong to a tab. The
area checker enforces matching card scope and one card per whole registry
group, with a shrink-only News household-card allowlist for packages. The
per-tab basic-setting cap and the home/account page count are implemented
behind off flags for SETTINGS-IA-04. The AI section now declares Overview,
Models, Engines and Advanced tabs, and robot settings declare Overview,
Behaviour and Access detail tabs. Key placements were re-homed through
`lives_in` only; key identity and policy fields remain unchanged.

## ui-v0.5.313: staged MusicTrack generation progress

The generating `MusicTrack` now shows each host supplied stage once in a
segmented progress rail. Completed stages are filled and ticked, the active
stage fills by its reported progress, and remaining stages stay empty. Small
viewports show one `Step N of N · Stage` line; the status row carries percent,
elapsed time and an ETA only when the host provides one. Waiting-for-memory
cards keep their calm message and omit the progress rail. The cover uses the
shared animated `GenerationStage` placeholder while it waits for a preview,
then fades into the supplied cover. The Edit popover aligns to its trigger
with a viewport-aware width. Host props and callbacks, ready-card layout,
action tooltips and the cover fallback remain supported.

## ui-v0.5.308: compact MusicTrack card

`MusicTrack` now uses one compact kit card for queued, generating and ready
songs. Square cover art (or the themed music fallback) sits at the left with
play overlaid; title, description and staged generation status sit beside it.
Live cards accept `stages`, `currentStage`, fractional `progress`,
`elapsedSeconds`, `etaSeconds` and `waitingForMemory`. The card shows an ETA
only when supplied. Ready cards use a seek slider, time display, labeled
icon actions and a playback speed menu. The new `editModes` prop presents
song and cover edits in kit tabs, with the quick-song `Make it full` action.
Existing host props and the legacy `editContent` slot remain supported. The
current Home fragment's two labeled prompt fields and optional `Make it full`
button are recognized and presented in those tabs; arbitrary legacy slots
still render as provided. A disabled legacy `Make` gets a matching text reason.
`GenerationStage` can keep a loaded preview visible after generation with
`showPreviewWhenSettled`, which lets a song cover fade into the same square
used by the ready card. Its existing default behavior is unchanged.

## CMEDIA-PLAYER-01a: companion avatar player (2026-10-21, `ui-v0.5.309`)

`CompanionAvatar` owns the shared playback state machine for the pre-rendered
companion clips. It reads state ids and loop kinds from
`spec/vocab/companion-media.json`, draws stacked colour and alpha video through
WebGL, selects AV1 only when the browser reports support, and falls back to
H.264 or the state still. Wanted-state priority and one-shot timing stay in a
pure machine with caller-supplied timestamps; reduced motion and hidden pages
use stills or pause playback.

The Element uses only kit sizing tokens and leaves the clip alpha transparent
over the caller's surface. The wrapper supplies one accessible name while the
clip remains decorative. `StackedAlphaVideo` keeps its canvas through source
changes so transitions retain the last rendered frame.

CMEDIA-PLAYER-01d (`ui-v0.5.310`) adds optional corner placement and a kit hide
control. Hidden avatars mount only the show button, so their playback machine,
video and WebGL canvas are not created. Inline placement remains the default.

SETTINGS-UX-02 (`ui-v0.5.311`) makes the settings column readable at a glance: no heading over a one-item group, an icon tile
per row, a filled active row with an accent bar, a 260 px column and a 760 px content pane. `SettingsShell` gains optional `sides`
(a Mine and Household switch under the column title) and `trail` (a breadcrumb above the page title, sticky with it).

SETTINGS-UX-03a (`ui-v0.5.313`) marks the selected settings side with the selected-surface token. Scalar choices with more than four options show the current label and open a dialog with radio options, Save and Cancel.

`ui-v0.5.312` gives the settings trail's links a transparent 48 px hit area (the touch floor) and draws the current page as plain text, not a disabled link.

`MediaViewerShowcase` now includes generating at a middle stage, waiting for
memory and a finished card with Edit open. `music-track.test.tsx` covers both
card states, stages, cover fallback, edit modes, actions and a 390 px layout.

## spec-v0.1.114: knowledge-search record shapes (KS-00)

The spec adds additive `Source` citation kinds and the optional snapshot date, licence, local proxy path and publisher count fields; `Feed`, `NewsItem` and `NewsStory`; and optional `model_cutoff` on `ModelCapabilities`. The settings registry gains the eight knowledge-search keys, generated using the real Home registry generator. The capability vocabulary carries processor rows for `extract_article`, `cluster_story` and `fold_wire_copy`, each with `learned: false`. TS and Python validate fixtures for the new records and attribution fields.

## CREATION-HEADER-01: shared identity and visibility pattern

`ui/src/elements/creation-header.tsx`, `visibility-chip.tsx` and
`share-panel.tsx` are the reusable creation pattern for things a person
makes. The header shows a title, creator or “Made at home” identity, a
formatted made-on date, an optional three-line description, and the
visibility button. Shared items show at most three faces and a `+N`
count; private items show a lock. The panel lists current access, lets an
owner or admin add or remove people from the host's candidate list, and
offers “Make private”. Viewers get a read-only list. Hosts provide data
and callbacks; the kit fetches no sharing data itself.

The creator may include `href` and optional `link_label` in its bound row.
The kit wraps the avatar and name in one router `Link`, so the host's router
handles navigation and the kit never owns a profile path. Without `href`,
the identity stays plain text. `creation_header` is allowed on package pages;
the package supplies its own bound row and three package-scoped `call` actions.

`spec/ui/schema.json` declares the additive `creation_header` node and
its `share_change` call shape first. `ui/src/schema/types.ts` mirrors
that declaration, and `NodeRenderer` binds the item plus optional
candidate rows and dispatches the host's three calls. Missing or
template-shaped display values fall back to plain labels. Home records
its design-ledger row in its own `docs/design/UI-DECISIONS.md`, since
that ledger belongs to the consumer.

# shared: design record

## spec-v0.1.70: household internet probe settings

The generated settings registry now includes the four household controls
for the STATUS-SVC-02 internet check: enabled, DNS name, TCP IP address,
and TCP port. The declarations stay in Home's core settings registry;
`spec/settings/keys.json` is its shared generated output.

## spec-v0.1.69: app health declarations (STATUS-SVC-01)

The package manifest's optional `needs` list now declares `{kind, id, name,
purpose, required}` for engine, service, and internet dependencies. Status
events accept `internet` and `service:<id>` components. Valid and invalid
fixtures cover the new manifest declarations and status components; the
generated TypeScript and Python validators are checked against the same
fixtures. Home's app status view consumes these declarations without storing
app rows.

Created 2026-09-20 out of
[`stack/docs/plans/refocus-work-order-2026-09-20.md`](https://github.com/getmaipai/stack/blob/main/docs/plans/refocus-work-order-2026-09-20.md)
steps 0b and 0c, itself following the same day's decision that the Stack is
no longer a product but Home's engine layer
([`stack-necessity-review-2026-09-20.md`](https://github.com/getmaipai/stack/blob/main/docs/plans/stack-necessity-review-2026-09-20.md)).
That refocus left two things worth keeping across the reshuffle: the
Stack's reconciled kit and shell from the 2026-09-19 UI reconciliation
(the owner's approved design), and the eight-plus helper files Home and
the Stack had each grown their own diverging copy of. Both needed one home
instead of two, and `home/spec` needed a home that isn't inside a single
product either, since the Stack, Catalog and Bot all read it. `shared` is
that home.

## Why one repo, not three

`ui`, `core` and `spec` differ in language and audience (`spec` is
TS-and-Python, `ui` is React-only, `core` is framework-agnostic TS), but
none needs its own release cadence, its own committer audience, or its own
visibility (org rule 5: "repos only when necessary"). They tag
independently (`ui-vX.Y.Z`, `core-vX.Y.Z`, `spec-vX.Y.Z`) inside one
checkout instead, the same way a consumer pins each workspace at its own
tag without needing three sibling clones.

Catalog stays its own repo: it is the one org repo that takes community
pull requests, on a different trust gate and cadence than everything else,
so it earns the separation `shared`'s own workspaces don't.

## Dependency direction

`shared` imports no product. `stack`, `home` and `catalog` import from
`shared`. `bot` gets `ui`, `core` and `spec` through Home's pinned runtime
package, and pins `spec` directly for its own Python body at the same
version Home pins. `go` pins `spec`. Reversing any of these arrows is a
bug: it would mean a library depending on the product it's meant to be
reused by.

## How a consumer pins a workspace

Mirrors `@maipai/standards` (`../.github/standards/README.md`, "Why
shell, not an npm package"): no registry, no publish step. A consumer
does not resolve the package from the `shared` working checkout itself -
that checkout is one mutable directory that any session on the machine
can `git checkout` a different tag into, and a consumer reading it
directly would silently detach underneath whoever else was relying on
it (SHARED-PIN-01, 2026-09-20: exactly this happened - a session gating
Home at `ui-v0.2.4` checked that tag out in `../shared` under every
other consumer and session on the box). Instead, a consumer states the
tag it targets (e.g. `core-v0.1.0`) in its own dev docs and
`package.json` dependency, and its `check.sh` calls
[`scripts/ensure-tag.sh`](../scripts/ensure-tag.sh) `<workspace> <tag>`
before installing. That script creates `../shared-tags/<workspace>-<tag>`
as a `git worktree add --detach` checkout of that tag the first time
it's asked for, and reuses it - unchanged - on every call after: an
immutable, per-tag directory nothing else on the machine can move out
from under a consumer, instead of a shared mutable one. It refuses a
tag this repo doesn't have rather than guessing. `check.sh` fails loud
when the repo is missing entirely or the resolved worktree's
`package.json` version doesn't match the stated pin, the same
honesty-of-the-pin contract the standards core already uses.

**Decided at `core-v0.1.0`: `file:`, not `link:`.** Tested directly
(a throwaway consumer package in each form, `bun install` then a real
import): `link:` requires the target to already be registered globally
via `bun link` first - it fails outright on a plain relative or absolute
path ("Package is not linked"), which is incompatible with "no registry,
just a sibling checkout" (a fresh clone would need someone to manually
`bun link` the package before anything else could install). `file:`
works directly with no extra step: `bun install` copies the package into
the consumer's `node_modules/@maipai/core` as a real, self-contained
directory (a distinct inode from the source; editing the source
afterward does not change the installed copy without a fresh
`bun install`) that carries its OWN `node_modules` (hono, zod,
@hono/zod-openapi), so `core`'s own dependencies resolve against its own
installed versions rather than needing the consumer to also declare
them - exactly "one copy of each `core` module," self-contained. `core`
has no React dependency, so the one-React-instance test named above
doesn't apply to it; `ui-v0.1.0`'s own tag message repeats this test
against a real React consumer, since that's where a duplicated React
would actually break hooks.

A consumer's own dependency entry is therefore `"@maipai/core":
"file:../../shared-tags/core-core-v0.1.0/core"` (adjusted for the
consumer's own depth - e.g. `home/backend/package.json` is two levels
below the org root, so `../../shared-tags/<workspace>-<tag>/<workspace>`),
re-resolved with `bun install --force` (not a plain `bun install` - see
the gotcha below) whenever the pinned tag changes. Bumping a pin is now
"edit the tag in `package.json` and in `check.sh`, run `check.sh`": the
gate calls `ensure-tag.sh` for the new tag, creating its worktree if
this is the first consumer to ask for it, and the version compare reads
that worktree rather than the old shared sibling checkout.

> **Superseded in part 2026-10-02** by [docs/design/RULES.md](../../home/docs/design/RULES.md) chat rule 9: the hand-built `SourcesCard` in the spec's chat section no longer holds; the kit's sources and inline-citation parts are used.

## SETTINGS-EXPERT-01 (ui-v0.5.209)

The kit settings renderer keeps expert keys hidden by default. Hosts may opt
them into a specific registry-backed section with `includeExpert`; opted-in
expert rows stay in the advanced rows and retain their registry level. This
lets Home expose `network.hub_port` only inside Network and access. The kit
icon registry also recognizes the spec area's `network` icon.
Resetting either network setting runs the same host confirmation before the
generic settings renderer writes its default.

## RAIL-CORE-DESTINATIONS-01 (ui-v0.5.306)

`AppRail` and `FullLayout` accept optional `coreDestinations` /
`railCoreDestinations` (`{ name, url, icon }`) for fixed, host-owned
destinations. They render directly after Chat, before the remaining built-in
destinations and pinned apps, and use the kit icon registry, route selection,
tooltip, focus treatment and token-based rail styles. They do not participate
in the pinnable app list or its limits. The same contract is available in the
mobile navigation drawer. `AppRailShowcase` demonstrates a fixed Media entry.

## MEDIA-PLAYER-01 (ui-v0.5.257, spec-v0.1.164)

The kit gained the media pieces the media apps design names (home
`docs/design/media-apps-blend-2026-10-17.md` sections 6 and 10).

- **Player on Media Chrome.** Reuse check in Home rule 9b's order on
  2026-10-17: Kibo UI's `video-player` (built on Media Chrome) had no release
  in 90 days (v1.1.5, 2025-10-29; the part last changed 2026-03-08), Media
  Chrome 4.19.3 (2026-09-28) passed, Vidstack was not reached. The ledger
  rows for `player` and `billboard` are in Home's
  `docs/design/UI-DECISIONS.md`. Media Chrome draws the controller, buttons
  and time range (chapter segments and storyboard previews come from text
  tracks the Player writes); the kit adds the rate and chapter menus, Skip
  intro and credits, the resume line, the Up next countdown, Media Session,
  FileTube's gestures and the keyboard. Its theme is set only through its
  `--media-*` variables, mapped from the new `--art-*` and
  `--progress-accent` tokens. Two things learned in the browser: Tailwind's
  preflight zeroes a custom element's `:host` padding, so each Media Chrome
  part carries its padding as a class (Kibo does the same), and Media Chrome
  fills slotted icons, so lucide icons other than play and pause carry
  `fill-none`.
- **One media element across layouts.** The controller and the media
  element are keyed, so `video` to `mini` and back keeps playback going.
  The shell's audio session (AUDIO-SESSION-01) decides where a docked
  player lives; this slice builds no session.
- **Progress.** `onProgress` reports every 10 s while playing and on pause,
  seek, end and unload, and nothing before the person has played or
  sought, so opening a page (or React's development double mount) never
  writes a 0 over a stored position.
- **`play` action.** The interpreter hands the filled `media_id` and the
  row to `MediaHostContext.onPlay`; the host decides what playing means and
  whether this person may play the item. Without a host the action fails
  with a message that says what to do. A package page may use `play` on a
  shelf tile, a billboard button and the player's next item only
  (`spec/ui/app-check.ts`).
- **Tests.** Media Chrome's custom elements build shadow CSS happy-dom
  cannot parse, so the test preload stubs `media-chrome/react`; the kit's
  own behaviour runs against the media element in tests, and Media
  Chrome's drawing was judged in a browser at 1440 and 390 wide in both
  themes.

## LIBRARY-REVAMP-06 slice A: StorageBar, FileTile and FileGrid (`ui-v0.5.282`)

Three additive kit parts for the Library page (Home
`docs/design/library-2026-10-18.md`, sections 3.3, 3.5, 3.12, 3.13 and 4).
No existing part changes. `MediaViewer`, the `ShareDialog` generalisation and
`DataTable` selection are later slices.

- **`StorageBar`** (primitive, `ui/src/primitives/StorageBar.tsx`). Segments
  are `{ id, label, bytes, hue? }`; it takes numbers and words and knows no
  file. The segment colours are the themed `--hue-*` tokens, not the chart
  tokens: `--chart-1..5` are five greys and a near-black in both themes
  (`--chart-5` vanishes on the dark card), so five kinds cannot be told
  apart. The five hues are chosen to clear 3:1 against the card in both
  themes (`contrast.test.ts`); brand blue is 2.6:1 on the light card and is
  left out. The legend names every kind in text either way.
- **`FileTile`** (primitive) and **`FileGrid`**. One tab stop with arrow,
  Home, End movement; selection is controlled (`selectedIds`,
  `onSelectionChange`). The kit owns no menu: `onActionsClick` reports the
  click, and `wrapActions` lets the caller wrap the button as a menu trigger
  (tested with the kit `DropdownMenu` and `asChild`). The select box and
  actions button keep a 48 px hit area; both are out of the tab order inside
  a grid and are reached by Space and the menu key (Shift+F10) from the tile.
- **Density.** `FileGrid` takes the kit's `Density` budget (default
  `compact`, 2 / 3 / 5 columns) and `density="slider"` to follow
  `CardSizeSlider` through `cardSizeStyle`. `CardGrid` takes no slider
  contract itself, so `slider` reads the same `--maipai-card-size` variable
  the schema renderer already reads.
- **Ledger rows.** The UI decisions ledger lives in Home
  (`docs/design/UI-DECISIONS.md`), not here (see MEDIA-PLAYER-01 above); the
  two rows for these parts are written in that file by the Home session that
  pins this tag, from the design note's section 4.

## LIBRARY-REVAMP-06 slice B: MediaViewer, ShareDialog and DataTable selection (`ui-v0.5.283`)

Three additive changes for the Library page (Home
`docs/design/library-2026-10-18.md`, sections 3.7 to 3.9, 3.12 to 3.14 and 4).
Every default is unchanged: `ProjectShareDialog` keeps its words, slot,
menus and tests, and a `DataTable` without `onSelectionChange` renders the
same markup as before (a test compares the HTML).

- **`MediaViewer`** (element, `ui/src/elements/media-viewer.tsx`, maths in
  `media-viewer-logic.ts`). A full-screen dialog under the kit's `dark` scope
  (a lightbox is dark in both themes). It takes `items`
  (`{ id, kind, url, posterUrl?, name, mediaType? }`), a controlled
  `currentId` and `onCurrentIdChange`. It fetches, routes and stores nothing.
  - *Close and the URL.* `onOpenChange(false)` then `onClose()` run when the
    person closes it (Escape, the close button, a click outside). A host that
    closes it by setting `open` false is not called back, so a URL restore in
    `onClose` never answers the host's own close.
  - *Kinds.* A picture is a zoomable stage; video and audio play in the kit
    `Player` (keyed by file, `mediaSession` off so the viewer never takes the
    shell's audio session); anything else shows the kind icon, name and an
    Open link, or the host's `unsupportedActions`. A script address gets no
    Open link (`safeHref`).
  - *Zoom.* Buttons, `+` `-` `0`, wheel (a trackpad pinch arrives as Ctrl and
    wheel), double click or double tap (1 to 2.5 and back), two-finger pinch,
    drag to pan, never past the picture's own edge. Max 4 (`maxZoom`). A new
    file starts fitted. Escape leaves the zoom first, then the viewer. Arrow
    keys pan while zoomed and move on when fitted.
  - *Swipe.* Touch or pen, sideways, 56 px, only at the fitted size, and only
    on pictures and files that cannot be previewed (a swipe on a video would
    fight its seek bar).
  - *Focus.* Focus goes to the stage on open so the arrow keys work at once;
    the dialog traps focus; on close focus returns to the opener (captured on
    open), or to `returnFocusTo()` when the opener is gone (a grid that
    redrew). Arrow keys inside the Player belong to the Player.
  - *Announcements.* The file name is the dialog's name; a polite status
    line says "Name, 3 of 24" when the person moves, never on open.
  - *Slots.* `details` (node or `(item, index)` render prop): a side panel
    from 960 px wide, open to start; a bottom `Sheet` below, closed to start;
    `I` and the Details button toggle it; `detailsOpen` and
    `onDetailsOpenChange` control it. `toolbar` (node or render prop) holds
    the host's Share, Download, Delete and Edit; the slot forces 48 px on its
    buttons and links.
  - *States.* A picture shows a skeleton until it loads and, on failure, the
    plain sentence with Try again (a new `<img>` per try). Reduced motion
    removes the picture's transition and the dialog's animation; forced colours
    draw a border on the arrow buttons. No neighbour is prefetched: the
    viewer asks for the picture on screen only.
- **`ShareDialog`** (element, `ui/src/elements/share-dialog.tsx`).
  `ProjectShareDialog` is now its three-role preset (`dataSlot` and words
  kept, no faces, no Done button). `roles` defaults to `FILE_SHARE_ROLES`
  (`off` "No access", `view` "Can view"); exactly two roles draw a switch
  (first off, second on), more draw the same menu as before. A `household`
  row ("Everyone in the home") is drawn first. A row's `disabledReason` locks
  it and is drawn as text under the name and tied to the control with
  `aria-describedby`, never only a tooltip. `busy` and `error` work per row and
  for the whole dialog; `restrictions` is a slot above the list. `confirm` is
  the warning step for the household or a child: it replaces the list and
  Done, takes focus, its Escape is `onCancel` (the dialog stays open), and a
  rejected `onConfirm` is the host's to report. A change reports through the
  row's own `onChange` or the dialog's `onRoleChange(rowId, roleId)`; a
  rejected promise never breaks the dialog.
- **`DataTable` selection** (`ui/src/elements/data-table.tsx`). New props:
  `selectedIds`, `onSelectionChange` (selection exists only when this is
  given), `selectionMode` (boxes always shown; otherwise on hover, on
  keyboard focus, while anything is selected, and always on touch),
  `getRowLabel` and `selectionLabels`. A header box selects every row on the
  page and shows the mixed state; each row has a box with a 48 px hit area,
  Shift-click selects a range from the last box, and rows carry
  `aria-selected`. Ids that are not on this page are kept. The phone card
  layout has the same boxes and a select-all line. The thumbnail cell needs no
  new API: the existing `cell` render of the first column does it
  (`DataTableSelectionShowcase`). `Checkbox` now draws a minus for
  `checked="indeterminate"` (it showed a check with no fill before).
- **Choices where the design note was open.** The note names `onClose` and
  `currentId` but no change callback, so it is `onCurrentIdChange`. The
  note's "selection props" are flat props, as `FileGrid` has them. The
  viewer's details panel opens to start on a wide screen only. The note's
  "share confirm" screenshot shows the delete confirm, so the share step is
  a warning panel with the kit `Alert`, not a `DestructiveConfirm`.
- **Ledger rows.** The decisions ledger lives in Home; the Home session that
  pins this tag adds these two rows to `docs/design/UI-DECISIONS.md`:
  1. `MediaViewer` (element). Decision: Jesse, 2026-10-18 (Library design
     note, section 4, rule 9c). Why no existing part does the job:
     `MediaGrid` has a minimal dialog and `ImageGallery` has arrows and an
     edit reveal, but neither zooms, has a details panel, plays video or
     audio, or carries a close-to-URL contract. It composes `Player`, `Dialog`
     and `Sheet`. Library: none new (media-chrome through `Player`). Version:
     `ui-v0.5.283`.
  2. `ShareDialog` (element, generalises `ProjectShareDialog`; `DataTable`
     selection rides on the same row). Decision: Jesse, 2026-10-18 (Library
     design note, section 4). Why: the shipped dialog fixes three project
     roles; files need on and off per person, an "Everyone in the home" row,
     visible reasons a row is locked, and a warning step. Additive: the
     project dialog is the preset and `DataTable` gains opt-in selection.
     Library: none new. Version: `ui-v0.5.283`.

## Workspace status

- `ui/`: `ui-v0.1.0` landed. The kit, extracted read-only from the
  Stack's committed tree at commit `5ec0f57` (the 2026-09-19 UI
  reconciliation - the design record now lives at
  [docs/spec.md](../ui/docs/spec.md), copied verbatim with a preface and
  a closing "what's Stack-only" list; never edit its body), plus Home's
  `primitives/`, `schema/` and `settings/` (the ones that already render
  `@maipai/spec`'s declaration format).
  - Carried as-is: `blocks/{browser,cards,states,phone,property-panel,
    things-page,things-table,filter-column,pane}`, every `hooks/*`,
    `icons.ts`, `tokens.css`, the `ui/*` shadcn wrappers (minus four
    orphaned chat primitives with no consumer - `message`, `bubble`,
    `attachment`, `message-scroller` - `assistant-ui/` stays Home's).
  - Generalized: `StatusPill`/`ResourceRow` (their `@/lib/status` and
    `@/lib/format` helpers moved in as `status.ts`/`format.ts`);
    `site-header.tsx`'s pieces split into a generic `AppearanceControl`
    and a new `AppSidebar` (taxonomy groups replaced by `NavGroup[]`/
    `NavEntry[]` props, `ungroupedNav()` for a flat list); Stack's
    `machine-selector.tsx` chrome generalized into `HeaderPicker`; its
    `notifications-popover.tsx` into `NotificationPopover` (data via
    props, no `@/lib/api` import); Home's `CommandPalette`/
    `SearchResultGroups`/`PhoneNav` generalized (search groups and nav
    entries injected, not Home's own providers/catalog) into `search/`
    and `PhoneNav.tsx`; `@/hooks/use-mobile` folded into
    `useBreakpoint().tier === "phone"`.
  - New: `Shell.tsx` - the layout/nav contract (docs/UI.md): a desktop
    rail, a phone bottom bar, a header with `headerTitle`/`headerActions`
    slots, rail-open persistence (`railStorageKey`, namespaced per
    product), and the Cmd/Ctrl+K command palette when a `search` config
    is given. Imports no product page; routed content is `children`.
  - `http.ts` (`request`/`ApiError`, Home's own generic fetch client -
    zero product coupling, moved in whole) backs the schema interpreter
    (`schema/actions.ts`, `binding.ts`, `NodeRenderer.tsx`'s widget
    fetches) and `settings/SettingsRenderer.tsx` (which calls the
    platform's own standardized `/api/settings/*` contract directly,
    per docs/SETTINGS.md's "one declaration, one implementation" -
    verified against Home's real routes, not guessed). `widgets.ts` and
    `settings/resolvedSetting.ts` hold two provisional hand-typed
    shapes (`WidgetDescriptor`/`WidgetItem`/`WidgetData`,
    `ResolvedSetting`) until `@maipai/spec` grows real generated ones.
  - Known gap, not silently dropped: `Shell.tsx` itself has no
    TV-focusable rail yet (the arrow-key/remote nav Home's own old
    Shell.tsx had) - tracked in `docs/BACKLOG.md`, not one of the five
    features the owner's ruling protected. A code review caught that
    `primitives/Card.tsx`/`List.tsx` already call `useFocusable()`
    unconditionally on their far-surface variant with nothing in the new
    tree ever calling the library's required `init()` first - a real
    crash waiting for the first `far={true}` caller. Fixed: `tvNav.ts`
    (`ensureTvNavInit`, `pauseTvNavForOverlay`) moved in from Home's
    `shell/tvNav.ts` (unchanged, zero product coupling), and
    `HeaderPicker`/`NotificationPopover` now call `pauseTvNavForOverlay`
    on open-change, matching Home's original `ProfileSwitcher`/
    `NotificationBell` behavior. The primitive is safe now; the rail
    itself is still the tracked follow-up.
  - Found and flagged for `.github` (Session A owns org-doc edits):
    org `UI.md` states breakpoints as "phone under 640, tablet to 1024,
    desktop above," but the actual reconciled `tokens.css`
    (owner-approved 2026-09-19) pins `sm:640, md:720, lg:960, xl:1280` -
    `responsive.ts`'s `SURFACE_MIN_WIDTH_PX.desktop` now matches the
    real tokens.css (960), not UI.md's stale prose.
  - No barrel export - a consumer subpath-imports the real file, e.g.
    `@maipai/ui/src/Shell` (the same convention `@maipai/spec` and
    `@maipai/core` already use). See `ui/README.md`'s "Importing".
  - A medium code review found and fixed six more real issues before
    this landed: `schema/NodeRenderer.tsx`'s form submit handler cleared
    its own `submitting` flag synchronously right after firing the
    dispatched action instead of waiting for it, letting a double-click
    fire the request twice (now uses `dispatch`'s own `onSettled`);
    `http.ts` reported ANY `AbortError` as a timeout, including a
    caller's own unrelated cancellation signal (now only the internal
    timeout controller's own abort counts, via a `didTimeOut()` flag and
    `AbortSignal.any` to merge both signals); `Shell.tsx`'s
    `flatEntries()` hardcoded every phone-nav icon to the generic "box"
    fallback when the caller passed grouped `NavGroup[]` nav instead of
    flat `NavEntry[]` (fixed by making `nav-main.tsx`'s own `NavItem.icon`
    a name, resolved once in `NavMain`, instead of a pre-resolved
    component - `flatEntries()` now carries it through); `PhoneNav.tsx`'s
    and `app-sidebar.tsx`'s own separately hand-rolled `isActivePath`
    used a bare string-prefix check (`/media` matched `/media-library`) -
    consolidated into one `isActiveNavPath()` in `nav.ts` with a real
    segment boundary; `SearchResultGroups.tsx` rendered a completely
    blank list for a real query matching nothing when the product had no
    `onAsk` (no chat feature) - now shows "No results."; and
    `settings/groupSettings.ts` hardcoded the literal `"home"` when
    filtering a registry key's `honoured_by`, even though this is now
    shared kit chrome any product renders - `SettingsRenderer` and
    `groupSettings()` both take an explicit `honouredBy` parameter now.
    NOTICE was also missing the ~17 new runtime dependencies this
    workspace added; fixed. 268 tests passing across 42 files.
  - **`ui-v0.1.1` (2026-09-20): the accessibility floor gap.** Comparing
    Home's own `kit/ui/*.tsx` against ui-v0.1.0's primitives (mid-Home-
    adoption, step 5) found that everything on the Stack path (`button`,
    `input`, `checkbox`, `select`, `tabs`, `dropdown-menu`, `command`,
    plus `dialog`/`sheet`'s icon close button, `toggle`, `label`,
    `table`, `breadcrumb`, and `sidebar`'s own menu button) shipped
    without docs/UI.md's 48px touch-target and 16px type floors, while
    `switch`, `slider` and `sidebar`'s resize rail (which came in through
    Home's own pieces) already carried them - a half-merge, not a design
    choice. `design-resolver` confirmed the floor is the kit's own
    property (docs/UI.md:180-182 names the kit, not the product, as the
    thing that "refuses to go below" it), so the fix landed here rather
    than as a Home-side re-patch, which would have been the "second copy
    of anything is wrong" case (org CLAUDE.md) and would have broken for
    `bot`/`go` too.
    - Ported (geometry and type only, not Home's own visual language -
      its `rounded-lg`, `bg-clip-padding`, tinted `destructive`, and
      `color-mix` hovers stay Home's, a separate visual-language question
      for `spec.md`): `button.tsx`'s `default`/`lg`/`icon` sizes now hit
      the floor directly with `text-base`; `xs`/`sm`/`icon-xs`/`icon-sm`/
      `icon-lg` keep their painted size with a `before:` pseudo-element
      hit-area extension, the inset recomputed for shared's own (not
      Home's) compact scale. Same pattern for `toggle.tsx`. `input.tsx`
      drops its `md:text-sm` demotion (16px now holds at every width).
      `checkbox.tsx` gets the `after:-inset-4` tap-area stretch.
      `select.tsx`'s trigger/item/label, `dropdown-menu.tsx`'s label/item/
      checkbox-item/radio-item/sub-trigger (min-h-12, not just text-base -
      a code review caught the first pass fixing only the label, leaving
      every actual menu row at `text-sm` with no min-height despite
      `dev.md` and `CHANGELOG.md` both already claiming `dropdown-menu`
      as hardened), and `command.tsx`'s search box/empty-state/group-
      heading/item all move onto `min-h-12`/`text-base`. `tabs.tsx` gets
      the axis-only
      `before:` extension plus `data-touch-target-exempt` on `TabsList`
      (Radix's roving `tabIndex` sits on the wrapper, not a real target).
      `dialog.tsx`/`sheet.tsx`'s icon-only close routes through the kit's
      own `Button` (`ghost`/`icon-sm`) instead of an unsized
      `Primitive.Close`. `sidebar.tsx`'s `SidebarMenuButton` default
      moves from `h-8`/`text-sm` to `h-12`/`text-base` (the sidebar's
      primary, most-tapped row); `sm` stays a declared exception.
      `label.tsx`, `table.tsx`'s cell text, and `breadcrumb.tsx`'s trail
      move to `text-base` (breadcrumb's touch target stays the WCAG
      2.5.5 inline-link exception rather than an inset, which would
      overlap adjacent crumbs the way an unguarded `TabsTrigger`
      extension once did).
    - Left alone, with a comment: `badge.tsx`, `tooltip.tsx`, `command.tsx`'s
      shortcut token, `dropdown-menu.tsx`'s shortcut token - already at
      `text-xs`/`sm` on both sides, a declared type-floor exception
      (a chip, a transient label, a keyboard token, none of them body
      text). `marker.tsx` (chat annotation line, the same "Description"
      category as Card's/Dialog's own secondary text) likewise stays
      small with a named exception rather than a guessed fix, since the
      chat kit itself is still ahead in step 5b. `avatar.tsx`'s fallback
      initials and `chart.tsx`'s axis/legend/tooltip text stay small
      (decorative or industry-standard dense data typography, not body
      text a person reads for content).
    - **A second review pass, before this landed, found five real
      overlap/regression bugs the first pass introduced or missed** (the
      dropdown-menu item gap above was one of them):
      `toggle-group.tsx` inherits `toggle.tsx`'s `sm`/`lg` hit-area
      extension, but `ToggleGroup`'s own default `spacing` is 0 - edge-
      to-edge, sharing a border - so the all-sides extension reached
      into the next item exactly the way `TabsTrigger`'s extension had to
      become axis-only to avoid; fixed by cancelling the extension
      (`before:content-none`) for grouped items rather than misfiring
      onto the wrong one (no consumer uses `sm`/`lg` through a group yet,
      so nothing regresses; `default` size is unaffected and safe as-is).
      `appearance-control.tsx`'s System/Light/Dark segmented control
      packs three `icon-sm` buttons at `gap-0.5` (2px) - the worst case
      of the same bug - fixed the same way. `NotificationPopover.tsx`'s
      "Clear all"/"See all" and its outer row, `PropertyPanel.tsx`'s
      action-icon row and its Cancel/Confirm row, and `DetailsPane.tsx`'s
      action-button row all put adjacent `size="sm"` controls at
      `gap-1`/`gap-2`, letting each button's `-inset-2` extension fully
      cover and outrun the gap into its neighbor; fixed by widening every
      one of those gaps to `gap-4` (16px clears two 8px extensions with
      margin, the same math `tabs.tsx`'s own `gap-2`→`gap-4` fix used).
      `PropertyPanel.tsx` and `KeyValueList.tsx` each had a `<Button
      size="icon">` with an explicit `className="size-9"`/`"size-7"`
      override - since `cn()` uses `tailwind-merge`, the explicit class
      won and silently kept the button at its old, pre-fix size; fixed by
      switching to the matching named size (`icon-sm`), which now
      carries the floor itself, instead of hand-sizing. `FilterColumn.tsx`
      got two fixes: its search icon was centered for the old 36px
      `Input` (`top-2.5`) and needed `top-4` for the new 48px one; and its
      per-option `<label>` rows (space-y-1, ~30px tall) let `Checkbox`'s
      new `after:-inset-4` (48px) spill into neighboring rows, fixed by
      giving each row `min-h-12` so the checkbox's extension exactly
      fills its own row with the real 4px gap as margin, not overflow.
      A universal claim needs an inventory (org CLAUDE.md): every other
      `size="sm"`/`"icon-sm"`/`"icon-xs"` consumer in `blocks/` was
      checked and had either a safe gap or no adjacent compact sibling.
    - Two follow-ups noted, not blockers: `package.json`'s `"lint": "tsc
      --noEmit"` doesn't yet ship the ESLint config docs/UI.md says the
      kit provides to every repo and catalog CI run; and `shared/ui` has
      no a11y gate of its own yet, so Home's `scripts/screenshot.ts`
      touch-target sweep (which now measures the shared kit directly) is
      the only thing proving this floor until `bot`/`go` exist.
    - `docs/spec.md` section 7 gets a one-line note that its own smaller
      hit-target numbers (44px toggle, 40-44px header controls, 36px
      footer item) predate this floor and don't govern the kit.
    - Regression coverage: `ui/src/ui/touch-target-floor.test.tsx`,
      class-level assertions per fixed primitive (13 tests, two more
      added with the dropdown-menu-item and toggle-group fixes). The
      rendered-geometry proof stays Home's `scripts/screenshot.ts` gate.
      281 tests passing across 43 files.
  - **`ui-v0.1.2` (2026-09-20): a real search button.** Owner ruling on
    Home's own step-5 adoption: `Shell`'s command palette had a Cmd/Ctrl+K
    listener and no visible way to open it - fine on desktop, but a phone
    has no keyboard shortcut, so search existed on one surface and not
    the other, which "one product, every screen" rules out. `Shell.tsx`
    now renders a real header search button (`Button`/`icon`, 48px,
    already floor-compliant from ui-v0.1.1) whenever `search` is
    configured, right of `headerTitle` and left of `headerActions`,
    calling the same internal `setPaletteOpen` the keyboard shortcut
    already used. No new prop: the palette's open state stays internal to
    `Shell`, since this button is the only thing that ever needed to
    trigger it. Two new tests (`Shell.test.tsx`): no button renders
    without a `search` config, and clicking it with one opens the
    dialog. 283 tests passing across 43 files.
  - **`ui-v0.1.3` (2026-09-20): the sidebar's own keyboard-avoidance and
    layout fixes, plus a second review pass.** `ui-v0.1.0`'s
    `sidebar.tsx` came from Stack's own reconciled kit, which had never
    needed three fixes Home's own pre-adoption copy had already earned
    in production - found live finishing Home's own step-5 adoption,
    after `ui-v0.1.1`/`0.1.2` had already landed and been consumed.
    - The shell wrapper wasn't `position: fixed`: a phone's on-screen
      keyboard panning the document dragged the whole shell down with
      it instead of staying anchored. `useVisualViewportHeight`
      (`ui/src/hooks/`, moved in from Home - it had become dead code
      there the moment `Shell.tsx` was deleted, and is a real kit-level
      concern now that the wrapper needs it, not a Home-specific one)
      drives an inline height/offsetTop override on the wrapper's own
      `h-svh`, the same technique Home's own copy used.
    - `SidebarInset` was missing `min-w-0`: a long unwrapped string
      could stretch a page past the viewport.
    - Three more call-site `className` overrides silently defeated
      their own primitive's `ui-v0.1.1` floor fix, the exact bug class
      that fix's own code review already caught twice elsewhere:
      `nav-main.tsx`'s nav row (`h-10 text-[15px]`, found by the far/TV
      a11y sweep actually rendering it for the first time),
      `SidebarTrigger`'s `size-7`, and `RailToggle` (a hand-rolled,
      never-audited `<button>` with no touch-target extension at all -
      now routed through the kit's own `Button`, `icon-sm`).
    - `CommandDialog`'s sr-only title/description rendered as a sibling
      of `DialogContent`, not a child - `Dialog` is a context provider
      with no DOM output of its own, so this sat outside every landmark
      on every page mounting a `CommandDialog`, closed or open, the
      exact axe `region` bug Home's own `command.tsx` had already found
      and fixed once. `command-input-wrapper` also needed `h-[49px]`
      (its own `border-b` eating 1px off the real input's `h-full`),
      found the same way ui-v0.1.1's own "50px, not an even 48px"
      `InputGroup` finding was: a real Command usage outside
      `CommandDialog` (`HomePage`'s own inline prompt box).
    - A second code review (before this landed) caught two more real
      bugs the fixes above introduced: `CommandDialog`'s own `<Command>`
      still carried a competing `**:data-[slot=command-input-wrapper]:
      h-12`, fighting the new `h-[49px]` base fix at equal specificity
      (removed rather than reconciled - one definition); and `Sidebar`'s
      mobile (`Sheet`) branch spread the caller's `role`/`aria-label`/
      `className` onto `Sheet` (Radix's `Dialog.Root`, no DOM output of
      its own) instead of the real rendered `SheetContent`, silently
      losing the landmark fix - and `className` itself, a pre-existing
      drop fixed as a drive-by - on every phone-width render.
    - New regression coverage: a `CommandDialog`-exercising test
      (nothing had before) and a phone-width `Sidebar` test that opens
      the real mobile `Sheet` and checks the landmark reaches
      `document.body` (nothing had exercised that open state before
      either). Verified end to end by Home's own full screenshot matrix
      (every route, every viewport including `far`/TV, both themes)
      actually passing clean, not just the two-combo `--a11y-only` fast
      pass. 290 tests passing across 44 files.
  - **`ui-v0.1.4` (2026-09-20): two opacity-contrast bugs, found by
    Home's own step 5a (adopting `@maipai/ui`'s real `tokens.css` as its
    base instead of a second, hand-picked palette beside it - the switch
    that finally let the approved light theme's own surfaces reach a
    real render). Both were opacity-reduced foreground colors that had
    simply never been measured against the kit's own light theme before
    (Home's own, different neutral scale had happened to still pass).
    - `nav-main.tsx`'s own call-site override of `SidebarGroupLabel`
      (`/60`, the one actually rendered on every page's "Navigation"/
      "Favorites" heading) measured 4.49:1 against `--sidebar`, under
      WCAG AA's 4.5:1 floor. Bumped to `/75`, along with the primitive's
      own `/70` default one line up - defensively, not because the
      default was independently proven to fail (nothing renders it
      un-overridden today), so a future call site is never the one that
      has to raise it.
    - `TabsTrigger`'s inactive state (`text-foreground/60`, light theme
      only) measured 4.42:1 against `--muted`. Switched to
      `text-muted-foreground` (5.4:1, already an audited token for
      exactly this "quiet secondary text" role) for both themes, one
      rule instead of the light/dark split the opacity approach needed.
    - `contrast.test.ts` (below) gained a real regression test for this
      bug class - opacity-blended text, which its existing solid-color
      checks never evaluated - guarding `SidebarGroupLabel`'s own `/75`
      against the surfaces it actually renders on. 292 tests passing.
      Home's own `docs/dev.md` step 5a section has the destructive-token
      and primary-accent side
      of this same adoption (Home's own color overrides, not a kit
      change).
  - **`ui-v0.1.5` (2026-09-20): two token-free-lane items, landed by
    cherry-pick.** Both built by the household's local coding model
    (Qwen3.8-27B, the `coordinate` skill's lane 1b) in its own worktree
    (`shared-c`, branch `c/82-ui-eslint`, based on `ui-v0.1.3`), reviewed
    and reported ready by COORDINATOR, then cherry-picked onto `main`
    here (`git cherry-pick eb96371 34107e5`, both applied clean, no
    conflicts).
    - **One `hitArea` helper for the touch-target extension.** A code
      review on `ui-v0.1.1` had flagged the `relative` +
      `before:-inset-N` hit-area pattern as hand-derived independently
      at `button.tsx`, `toggle.tsx`, and other call sites - "a second
      copy of anything is wrong even when it is faster" (org CLAUDE.md).
      `utils.ts` gained `hitArea(1 | 2 | 3)`, one definition mirroring
      the same file's own `FOCUS_RING` constant; `button.tsx` and
      `toggle.tsx` now call it. Same computed insets, no behavior
      change - a regression test (`hitArea.test.tsx`) asserts each step
      against its own known-good class string.
    - **The kit's own ESLint config, shipped and enforced.**
      `ui/eslint.config.js`, exported as `@maipai/ui/eslint-config` so a
      future consumer (`bot`, `go`) can extend it rather than
      reinventing the same rules: `jsx-a11y`, `better-tailwindcss`
      pointed at `src/tokens.css`, lucide-only-via-`icons.ts`,
      radix-only-under-`src/ui`, no other component library, no raw
      color in a `style` attribute. `package.json`'s `"lint"` is now
      `tsc --noEmit && eslint src`, closing the gap `docs/BACKLOG.md`
      had tracked since `ui-v0.1.0` (typecheck alone, no a11y/style
      gate of its own - Home's `scripts/screenshot.ts` was the only
      thing actually proving the kit's own floor). Two pre-existing
      lint findings fixed as part of landing it clean (`MetricCard.tsx`,
      `sonner.tsx`).
    - 296 tests passing (292 plus `hitArea.test.tsx`'s four). Full gate
      green, including the new `eslint src` step - `shared`'s own gate
      never exercises an EXTERNAL consumer's subpath resolution, which
      is exactly what this tag broke; see `ui-v0.1.6` immediately below.
  - **`ui-v0.1.6` (2026-09-20): `ui-v0.1.5`'s `exports` field broke
    every external subpath import, found re-pinning Home.** The
    `"./eslint-config"` alias `ui-v0.1.5` shipped came bundled with a
    `package.json` `"exports"` field - but ANY `exports` field, once
    present, switches Node/bun module resolution to strict mode for the
    whole package: every subpath not explicitly listed stops resolving.
    `@maipai/ui/src/primitives/Page`, `@maipai/ui/src/ui/button`, and
    every other real subpath import Home's entire step-5 adoption
    depends on broke the moment `ui-v0.1.5` installed ("Cannot find
    module" on nearly every `bun test` file in Home's own suite) -
    invisible from inside `shared`'s own gate, since nothing here
    consumes the package through its own `node_modules` boundary the
    way an external consumer does. Fixed by dropping `"exports"`
    entirely rather than trying to enumerate every subpath in it - the
    ESLint config is importable at its real file path instead
    (`@maipai/ui/eslint.config.js`), matching this package's own
    established no-barrel convention (`README.md`) rather than adding a
    second, competing one. `ui-v0.1.5` itself is not retagged (never
    move a pushed tag, org CLAUDE.md); Home pins `ui-v0.1.6`. Verified
    against the real external break: Home's own full `scripts/check.sh`
    (below), not just `shared`'s own gate.
  - **`ui-v0.2.0` (2026-09-20): the kit's chat pattern - Home's step
    5b.** Two files handed off from COORDINATOR's own scratchpad, copied
    verbatim into this commit so nothing here depends on it again:
    `docs/spec.md` gained a new "Chat" section (layout, turn anatomy,
    sources card, memory chip, document pane, actions, turn stats at
    Developer disclosure, reasoning, the senses dock, the model picker
    in the header picker slot, the child band, the three states, the
    phone, and the acceptance screenshot set) and section 7 gained its
    new opening paragraph, "One product on every screen" (the same text
    already in org `docs/UI.md`).
    - **Four new components** in `src/blocks/chat/`, shaped by the
      spec's own paragraphs, data through props, no direct dependency on
      Home's own API or app state: `SensesDock` (the pill row above the
      composer - listening/speaking/vision icons colored by state, the
      wake word `Switch`), `ChildBand` (the always-on, never-dismissable
      one-line band for a child profile chatting), `SourcesCard` (a
      `Collapsible` disclosure of lookup sources, `open`/`onOpenChange`
      exposed for a citation click to control it externally), and
      `MemoryChip` (a violet chip opening a `Popover` - never a modal -
      with keep/edit/forget, closing itself after any action fires).
      `icons.ts` gained `camera` (the vision sense; nothing else the
      spec named was missing). 9 new tests (`blocks/chat/chat.test.tsx`).
    - **The `@assistant-ui/react` wrappers moved in from Home's own
      `frontend/src/kit/assistant-ui`**, unchanged except imports:
      self-references repointed from the external `@maipai/ui/src/*`
      package path (valid only from OUTSIDE this package) to the
      internal `@/kit/*` alias (both repos share the same convention,
      so most cross-references between these files needed no change at
      all - `@/kit/assistant-ui/tool-fallback.aui` already resolves to
      the same physical file in its new home). `src/ui/textarea.tsx`
      moved alongside it - Home's own `docs/dev.md` had called it
      "assistant-ui's only remaining local dependency" at step 5; it's
      real kit surface now that assistant-ui itself lives here. Three
      new dependencies (`@assistant-ui/react`, `@assistant-ui/react-
      markdown`, `remark-gfm`) match Home's own pinned versions exactly.
      Of the twelve wrapper files, only `thread.aui.tsx` (895 lines) has
      real Home-specific business-logic imports (14 of them - citations,
      turn activity, continuation/edit-supersedes state, feedback
      buttons, its own now-superseded sources-card/memory-chip) and did
      **not** move; Home's own step 5b commit (below) is where that
      file's generic-vs-product split actually happens.
    - **`eslint.config.js` gained a `src/assistant-ui/**/*.tsx`
      override**: vendored registry code, not hand-authored kit
      primitives, the exact same exemption class Home's own
      pre-adoption config had already carved out for this directory
      (`no-restricted-imports` off, the library's own `aui-*`/`shimmer`
      CSS-module class names exempted from `better-tailwindcss/no-
      unknown-classes`, and the handful of a11y-nuance rules markdown-
      text's passthrough renderers and thread-list's intentional rename-
      input autofocus need off).
    - 305 tests passing, full gate green including the new `eslint src`
      step. Cherry-picked alongside this tag: `9a0b7b8` "core: the
      workspace's ESLint gate" (`core/eslint.config.js`, typescript-
      eslint recommended plus "core imports no product", one unused
      assignment fixed in `hlc.test.ts`) from `codex/154-core-eslint`
      (`shared-codex` worktree, based on the old `34107e5` lane tip) -
      a second token-free-lane item COORDINATOR handed off, unrelated to
      chat but landed at the same shared boundary. Worktree removed,
      branch deleted, its content verified present on `main` first.
  - **`ui-v0.2.1` (2026-09-20): two more real gaps, found live finishing
    Home's step-5b chat rebuild** (the same pattern as every prior patch
    this session - land the kit, then let a real consumer actually using
    it surface what a review alone didn't):
    - **`MemoryChip` gained a third kind, `"failed"`.** Home's own
      pre-adoption `chatMemoryChip.tsx` had a real third state (a save
      that errored, "Memory wasn't saved") the spec's own two kinds
      ("remembered"/"recalled") never named - dropping it would have
      lost a real capability, and a Home-local one-off would have split
      this component's own shape across two files for no good reason
      once `bot`/`go` adopt it too. `onOpenMemory` is new; `onKeep`/
      `onEdit`/`onForget` are now optional (this kind ignores them) -
      it renders as a plain destructive-tinted button straight to
      `onOpenMemory`, no popover (nothing to keep/edit/forget on a
      memory that was never saved), matching spec section 4's own state
      table for an error: a red label plus one recovery action.
    - **`SourcesCard`'s row links were missing `rel="noopener"` and an
      explicit `referrerPolicy`.** Home's own pre-adoption `SourcesCard`
      had carried both since the day it was written (the org privacy
      architecture's own promise: a cited site learns nothing from the
      click but the click) - the port only carried `rel="noreferrer"`.
      `noreferrer` alone already strips the real Referer header in
      every actual browser, so this was never a live privacy leak, but
      it was a real regression from Home's own already-audited,
      belt-and-suspenders form, caught by re-reading the file being
      replaced rather than assuming the new one already matched it.
    - 307 tests passing (a new `chat.test.tsx` case for each fix).
  - **`ui-v0.2.2` (2026-09-20): `thread-list.aui.tsx`'s own touch-target
    floor, found by the FULL a11y sweep for the first time.** Home's
    step 5b turned the desktop thread list from a toggled drawer (never
    open during a crawl, so never measured) into a persistent,
    always-visible column - the exact same "the fast gate never
    actually exercised this" pattern that found `ui-v0.1.3`'s
    `nav-main.tsx` overrides. Every one of these was a call-site
    className collapsing a primitive's own already-floor-compliant
    default:
    - `ThreadListSearch` (`Input`, `h-8`/`text-sm` → the primitive's own
      `h-12`/`text-base`).
    - `ThreadListNew` (`Button`, same `h-8`/`text-sm` override).
    - `ThreadListItem`'s own row (`h-8` → `h-12`, `text-sm` → `text-base`
      on its trigger) and its rename `Input` (`h-7`/`text-sm`), plus the
      loading skeleton bumped to match so the list doesn't jump taller
      the moment it loads.
    - The "More options" trigger: `size="icon"` (48px) with a `size-6`
      override and no touch-target extension at all - switched to
      `size="icon-xs"`, the same 24px visual size this row's compact
      layout needs, but with its own `hitArea()` extension to the real
      floor instead of a bare, unextended shrink.
    - Found live in the same pass, not yet flagged by the crawl itself
      (the dropdown menu content isn't rendered during a snapshot): the
      "More options" menu's own Rename/Delete items
      (`ThreadListItemMorePrimitive.Item`, a different primitive than
      the kit's own `DropdownMenuItem`, so it never inherited that
      fix) and the "No chats found" empty state, both `text-sm`.
    - A review before landing caught two more, both real: growing the
      "More options" trigger's own invisible `hitArea(3)` reach to 42px
      from the row's end needed the row's own reserved end-padding
      bumped from `pe-9` (36px) to `pe-11` (44px), or a real click in
      that 6px band would have landed on the invisible more-button
      instead of the thread title or the rename field beneath it; and
      the Delete item's hand-copied destructive hover was missing
      `dropdown-menu.tsx`'s own `dark:...:focus:bg-destructive/20`
      dark-mode contrast bump, carrying only the light-mode `/10`.
      `DropdownMenuItem`'s hand-copied shape here (not reusable as-is,
      since `ThreadListItemMorePrimitive.Item` is a different primitive)
      is a new BACKLOG item: one shared class-list constant instead of
      two kept-in-sync copies.
    - 307 tests passing, unchanged - every fix here is a class-string
      edit with no new behavior to assert, the same shape ui-v0.1.3's
      own call-site-override fixes were.
- `core/`: `core-v0.1.0` landed. Sixteen modules, each read from both
  `home/backend/src/lib` and `stack/backend/src/lib` (read-only) where
  both had one, taken from whichever side was better or rewritten fresh:
  - `withTimeout`, `archive`, `singleflight`, `ssrfGuard`: identical or
    near-identical in both/only one side; carried with light comment
    cleanup.
  - `log`: rewritten as `createLogger(dir, name, options)` - a factory,
    not a global singleton, so nothing in `core` hardcodes a product's
    log file name or reads a product's `paths` module. Adopts the
    Stack's secret-redaction feature (`registerSecret`/`redact`) Home's
    own version explicitly lacked, keeps Home's `process.exit(1)` after
    a fatal error (Stack's own version didn't exit, which leaves a
    corrupted process running).
  - `paths`: only `ensureDataDir` and `statMtimeMs` moved in - every
    other export in both products' `paths.ts` is that product's own data
    layout (`PACKAGES_DIR`, `backupDir`, `STACK_DATA_DIR`'s `dataDir`,
    ...), which stays where it is.
  - `diagnostics`: neither product's report is generic (each reads its
    own DB, health list, or settings), so nothing named `diagnostics`
    moved. The one reusable piece buried in the Stack's version - a
    dependency-free stored-ZIP writer - moved in as `zip.ts`
    (`createZipArchive`), since that's what it actually is.
  - `hardware`: the Stack's version was the superset (disk stats, OS
    version, computer name, an injectable clock for deterministic cache
    tests) and became the base; `detectHardware()` takes an optional
    `diskPath` rather than importing a product's `paths.dataDir`.
  - `openapi`: identical in both; `apiRouter()` is now generic over the
    caller's own Hono `Env` type parameter instead of importing a
    product's `AppEnv`.
  - `secretThrottle`: rewritten as `createThrottle(options)` (a factory,
    so two UNRELATED callers never share bucket state) plus a standalone
    `getClientIp(c, { trustProxy })` - neither product's version could
    move as-is, since each read a product-specific trust-proxy flag.
    **Adoption note (a code review caught the real trap here):** Home's
    own sign-in throttle today is one module-level map shared across
    every sign-in route (`totp.ts`, `passkeys.ts`, `auth.ts`,
    `middleware/auth.ts`, ...), deliberately global so one host can't
    hammer every sign-in surface in parallel for a combined budget
    larger than 20 fails/15 min. Home's adoption commit must create
    exactly ONE `createThrottle()` for that whole budget and share the
    same instance across every one of those route files - calling
    `createThrottle()` once per route file (mirroring today's per-file
    imports) silently multiplies the allowed attempts by the number of
    routes. `secretThrottle.ts`'s own doc comment on `createThrottle`
    states this rule now.
  - `hlc`, `rateLimiter`: Home's version, rewritten as factories
    (`createHlcClock(nodeId)`, `createRateLimiter()`) for the same
    "no shared global state across unrelated callers" reason; `hlc`'s own
    `seedHlcFromDatabase()`/`HLC_BEARING_TABLES` (Home's own 19 DB
    tables) stayed in Home.
  - `id`: only `randomSuffix` moved in (plus a small `newPrefixedId`
    helper) - every `newXId()` function in Home's version names a
    Home/spec record type and stays there.
  - `secrets`, `keystore`, `backupCrypto`: Home's versions, each now
    takes its dependency explicitly (`keystore.ts`'s `createKeystore
    ({ keysDir, appId })` instead of reading `@/lib/paths`'s `dataDir`
    and a hardcoded `"maipai-home"` account/service namespace;
    `secrets.ts`/`backupCrypto.ts` take a `Keystore` instance rather than
    importing `keystore.ts`'s module functions directly). A Windows DPAPI
    protection failure in `keystore.ts` now throws
    `KeystoreProtectionFailedError` instead of silently writing the raw
    hex key to disk unprotected (a code review on this same commit caught
    the original carried-over Home behavior doing that).
  Two small internal helpers exist only because two of the above modules
  would otherwise duplicate each other: `aesGcm.ts`
  (`aesGcmEncrypt`/`aesGcmDecrypt`, the one AES-256-GCM call `secrets.ts`
  and `backupCrypto.ts` both build their own serialization on top of) and
  `boundedMap.ts` (`evictStaleIfFull`, the one "cap the map, sweep stale
  entries when full" shape `rateLimiter.ts` and `secretThrottle.ts` both
  need). `hlc.ts`'s `compareHlc` also now uses a plain ordinal comparison
  instead of `localeCompare` (locale/ICU-dependent otherwise, which two
  replicas could resolve differently) and `parseHlc` splits only on the
  first two colons so a colon-bearing nodeId (a MAC-derived id) survives
  whole instead of being truncated. `hardware.ts`'s cache is keyed by
  `diskPath`, not time alone, so two calls with different `diskPath`
  options within the TTL never return each other's disk figures.
  Every module's tests are carried or (where nothing existed, or the
  API changed) written fresh against the new shape; `bun test` is 126
  passing across the 18 modules (16 extracted + the 2 internal helpers).
- `spec/`: `spec-v0.1.0` landed. Moved whole from `home/spec` (234 tracked
  files: `schemas/`, `fixtures/`, `gen/ts` and `gen/py`, `errors/`,
  `settings/`, `vocab/`, `ui/` schema, `records/`, `interpreters/`,
  `emulators/`, `safety/`, `voice/`, `tests/`, `pyproject.toml`,
  `package.json`, `uv.lock`) by plain copy, no shared git history - the
  same precedent as `ui-v0.1.0`'s extraction from the Stack (a `file:`
  workspace pinned by tag, not a subtree, needs no history). `README.md`
  and `CHANGELOG.md` updated in place (title, the pin sections mirroring
  `core`'s and `ui`'s, `home`/`shared` references throughout); every
  other file byte-identical to `home/spec`. `spec`'s own `check.sh`
  branch (already wired: `bun install && bun run lint && bun test`,
  then `uv run ruff check . && ruff format --check .` and
  `uv run pytest tests/py -q`) all green: 496 TS tests across 15 files,
  237 Python tests, `tsc --noEmit` clean, ruff clean. No script or
  `$ref` needed a path change - `scripts/gen-ts.ts` and
  `scripts/bundle-schemas.ts` resolve the standards checkout as
  `import.meta.dir/../../../.github`, three levels up from `spec/scripts/`
  regardless of whether the parent directory is named `home` or `shared`.
  - **RF-05b folded in the same tag**: the Stack's wire shapes, moved
    read-only from `stack/backend/src/spec/` on `origin/main` (`git show`,
    never a checkout of `stack/` - the hard boundary held) into a new
    `spec/stack/` domain folder (`stack/README.md`, `stack/ts/*.ts` -
    nine hand-written Zod mirrors: role request/reply headers, the
    stack-event envelope, health-item, stack-setting, precious-state,
    stack-job, and the two STT session types that mirror
    `spec/voice/ts/sttTypes.ts`). Their nine schemas landed flat in
    `spec/schemas/` (27 → 36) and their fixtures flat in
    `spec/fixtures/<shape-name>/` (`valid-*`/`invalid-*` pairs, a
    convention new to this workspace - the existing `fixtures/records/`
    holds one valid example per schema, no invalid cases) because both
    the schemas' own `$id` (`https://getmaipai.github.io/shared/spec/
    schemas/<name>.schema.json`) and the test's own path construction
    already fixed those two locations; only the `ts/` mirror's location
    was an open choice, decided as a `stack/` domain folder to match the
    existing convention (`records/ts`, `safety/ts`, `voice/ts` - each a
    named domain, not a flat top-level `ts/`) rather than inventing a
    flat one to match Stack's own temporary layout literally. The test,
    `stack/backend/tests/spec.test.ts`, moved to
    `spec/tests/ts/stack-fixtures.test.ts` with its nine imports
    repointed from `@/spec/ts/*` (Stack's own backend alias) to
    `../../stack/ts/*`; behavior otherwise unchanged (Ajv 2020 against
    each schema, the Zod mirror, both required to agree with the
    fixture's own `valid-`/`invalid-` name). None of the nine schemas
    `$ref` anything and none of the nine Zod mirrors import anything but
    `zod`, so the copy needed no schema or type wiring. The Stack's own
    backend still carries its temporary copy and still imports it as
    `@/spec/*` - repointing it to `@maipai/spec` and deleting the
    temporary copy is Session A's own later item, per RF-05b; this move
    only lands the shapes here.
  - **One test left behind, on purpose**:
    `spec/tests/ts/package-bronze.test.ts` (home/spec's bronze
    completeness check against `docs/PACKAGES.md`) reads
    `home`'s own `backend/packages/` directory by a relative path that
    only resolved because `spec/` used to live inside `home/`. Copying
    it broke that path outright (`shared/backend/packages` does not
    exist), which is the symptom of a real design defect the test's own
    top comment already flagged as a risk: a workspace `shared` imports
    no product (`docs/dev.md`, "Dependency direction") cannot also carry
    a test whose only job is reading a specific product's bundled
    content - the coupling is structural, not just a broken path. Left
    out of this tag rather than patched; it belongs in `home`'s own test
    suite instead, importing `PackageManifest`/`lintSpeechTemplate` from
    `@maipai/spec` once pinned. That move is scoped into the next step
    (Home pins `spec-v0.1.0`), not this one - the file still exists,
    unchanged, at `home/spec/tests/ts/package-bronze.test.ts` today.

- `spec-v0.1.1` (same day): four fixes found running the drift check
  (`shared`'s own `check.sh`) for real, for the first time, against the
  moved workspace - the exact kind of thing a plain copy can't catch on
  its own.
  - **Every schema's `$id` and `gen-ts.ts`'s `LOCAL_ID_BASE` still said
    `home/spec`** after the move - a stale published identity, not a
    functional break (nothing $refs another *local* schema by full
    URL, so `$RefParser` resolution kept working), but wrong, and
    inconsistent with the nine RF-05b schemas that already correctly
    said `shared/spec`. Bulk-fixed across all 27 original schemas plus
    `spec/ui/schema.json` and the one script constant.
  - **Two consumers still pointed at the now-deleted `home/spec`
    directly**, both missed by the `grep` sweep of `home`'s own repo
    (correctly scoped there, but `shared/ui` reaches across too):
    `ui/package.json`'s `@maipai/spec` dependency was
    `file:../../home/spec` (broke `ui`'s own `tsc`, three files
    couldn't resolve the package at all) and
    `ui/src/schema/catalog.test.ts`'s `SPEC_DIR` default pointed at
    `../../../../home/spec` (broke one test with `ENOENT`) - its own
    comment had already named the exact fix in advance, written before
    the move ever landed, and just needed applying.
  - **A same-tag detour, tried and reverted**: with the `$id` fix in,
    the regenerate-and-diff drift check surfaced that `gen:ts` globs
    every file in `schemas/`, no exclusion list - so it was already
    silently generating Zod for the RF-05b nine, alongside their
    hand-written `stack/ts/` mirrors. Since a generated version existed
    for free, tried deleting the hand-written mirrors and pointing
    `stack-fixtures.test.ts` at `gen/ts/` instead - `bun test` caught
    the reason not to before it shipped: three `stack-event` fixtures
    that should fail validation passed against the generated Zod,
    because `json-schema-to-zod` doesn't preserve the per-branch
    `required` fields inside that schema's `allOf`/`if`/`then`
    conditionals (`role.state`'s `data` needs different required
    fields than `job.progress`'s). This is the exact class of gap
    `spec/records/ts/validate.ts`'s own header already documents
    neither generator preserves, for a different set of schemas -
    the RF-05b nine just hit it live, for the first time, because
    nothing had ever pointed a generator at them before. Reverted:
    `stack/ts/` restored from the `spec-v0.1.0` commit, and both
    `gen-ts.ts` and `bundle-schemas.ts` (the Python codegen's own
    input prep) gained an explicit `STACK_SCHEMA_NAMES` exclusion set,
    so a future `gen:ts`/`gen-py.sh` run can't silently overwrite the
    hand-written mirrors with a weaker generated version again. No
    Pydantic equivalent exists for these nine either (the Stack has no
    Python body); excluded, not replaced.
  - **Verification**: `shared`'s own `scripts/check.sh` green end to
    end (496 spec TS tests, 237 Python, `core` 126, `ui` 308, standards
    core clean) with the drift check actually exercised for real this
    time - `spec/package.json` and `pyproject.toml` bumped to `0.1.1`,
    tagged and pushed.

## Tooling

`scripts/check.sh` runs each populated workspace's own `lint` and `test`
scripts, then the pinned `@maipai/standards` core
(`std-v0.2.0`, `../.github` by default, `MAIPAI_STANDARDS_DIR` overrides).
No workspace here uses a separate formatter (`eslint`/`tsc` are the lint
step, matching every other `getmaipai` repo; none uses `prettier` as a
gate either, only as an occasional editor tool) so there's no separate
format-check command to wire in beyond that.

## The collapsed rail showed a stray letter per row (ui-v0.2.3, 2026-09-20)

Found live during Home's step 5b restart verification, against a real
household's own report that the left rail "is a disaster with its
collapsed state and its toggle." `nav-main.tsx`'s nav item `<span>`
carrying the title text had no `group-data-[collapsible=icon]:hidden` -
`SidebarGroupLabel` two lines above it in the same file already had the
right class, this one just never got it. `sidebar.tsx`'s own
`SidebarMenuButton` styling (`[&>span:last-child]:truncate`) doesn't
unmount or fully hide an un-hidden label when the rail collapses to its
48px icon-only width; it clips it to whatever sliver of the first
letter fits, which is exactly the "disaster" a screenshot confirmed.
Home's own `AppShell.tsx` `FooterNavItem` (Privacy/Settings) had the
identical bug, its own `<span>` copied from the same pattern before this
fix existed to copy - fixed there too, same commit.

Fixed by adding the missing class to both spans. `app-sidebar.test.tsx`
gained a regression test asserting the class is present (happy-dom has
no real CSS engine, so it can't assert the text is actually invisible
on screen - `home/scripts/screenshot.ts`'s own `captureShellRail`,
added the same day, is the real visual check, expanded and collapsed,
both themes).

**`ui-v0.2.3` shipped its own regression, caught before the restart
verification finished, not after**: hiding the label span left the
link with no accessible name at all once collapsed - the icon carries
no text, and `SidebarMenuButton`'s own `tooltip` prop is a hover/
focus-only visual, never wired to `aria-label`. Home's full route
matrix runs a real accessibility scan at every viewport, and tablet
(820px) defaults to collapsed (`defaultRailOpen()`'s own <1280px
threshold, desktop and far don't), so every nav link failed axe's
`link-name` check there the moment `UI_PIN` moved to `0.2.3` - caught
by that same gate, not shipped past it. Fixed as `ui-v0.2.4`:
`aria-label={item.title}` on the link itself, independent of the
label span's own visibility. `app-sidebar.test.tsx`'s regression test
extended to assert the link still resolves by accessible name once
collapsed, not just that the label span carries the hiding class.

**Verification**: `shared`'s own `scripts/check.sh` green at
`ui-v0.2.4`. Home's full `scripts/check.sh` green with `UI_PIN=0.2.4`
(136-page matrix, 0 violations). Home's
`bun run scripts/screenshot.ts --shell-rail-review` re-captured
`shell-rail-{expanded,collapsed}-desktop-{light,dark}.png`; opened and
judged: the collapsed rail shows icons only, no stray letters, in
both themes.

## Pins moved to per-tag worktrees (SHARED-PIN-01, 2026-09-20)

Found live: every consumer's `file:../../shared/<workspace>` dependency
and `check.sh` pin check read whatever the sibling `shared/` checkout
happened to have checked out - one mutable directory shared by every
session on the machine. A session gating Home at `ui-v0.2.4` ran `git
checkout ui-v0.2.4` in `../shared`, which detached every other
consumer and session reading that same directory underneath it,
surfacing as an unexplained checkout change nobody in that other
session had made.

Fixed by resolving a pin to an immutable per-tag `git worktree` instead
of the shared working checkout: `scripts/ensure-tag.sh <workspace>
<tag>` creates `../shared-tags/<workspace>-<tag>` (`git worktree add
--detach <tag>`) the first time it's asked for a tag, reuses it
unchanged on every later call, and refuses a tag this repo doesn't
have. See "How a consumer pins a workspace" above for the full shape;
`shared`'s own `check.sh` proves create/reuse/refuse against the
`core-v0.1.0` fixture tag on every run.

Landed here first (this workspace needs no tag of its own for a shell
script - a plain commit on `main`), then `home` and `catalog` move their
`check.sh` and `package.json` `file:` paths onto the new worktree layout
in their own commits, referencing this entry.

**Verification**: `shared`'s own `scripts/check.sh` green, ensure-tag.sh's
new create/reuse/refuse-unknown step included. Manually exercised
end to end first (create, reuse from a second call, unknown-tag
refusal, `git worktree list` confirming a single reusable entry), same
behavior the gate step now checks on every run.

## Two looks, one setting, and the collapsed rail (ui-v0.4.0, 2026-09-20)

The owner placed Home beside the reference and judged it "nice, not a
match" (docs record in `home/docs/design/home-pages-2026-09-20.md`'s
own "Two looks, one setting" section, full ruling there). This
workspace's half: `[data-look]` on `<html>` as a second theme
dimension next to light/dark, a `studio:` custom variant, a
`--tile-radius` token, and a `--canvas-background` token - Home's own
`useLook.ts` sets the attribute from the new `ui.look` settings key
(`spec-v0.1.2`), defaulting to Studio before the read even resolves
(the hub's own default). Same day, a second owner finding covered the
collapsed rail in both looks (see this repo's own CHANGELOG for the
full list): one toggle, 64px rail, 40x40 centered targets, the active
item's collapsed fill gradient in Studio and flat in Calm, the hub
card a real icon tile instead of a lone dot.

**A real gap, not a Tailwind bug, cost real time here**: several
`studio:`/`group-data-[collapsible=icon]:` classes appeared to compile
to nothing mid-session (confirmed missing from the built `dist/assets/
*.css`, present neighbors on the same class string). The actual cause
was this repo's own `file:` link - Home's `bun install --force`
snapshots this package's source into bun's content-addressed store at
install time (see "How a consumer pins a workspace" above), so edits
made here after the last install are invisible to a consumer's build
until it reinstalls, and several rounds of edits happened between
installs. Fixed once diagnosed by reinstalling before trusting a
build; a handful of the trickiest rail rules (the collapsed active
item's flat-vs-gradient split, the group label's Studio size, the
expanded divider) stayed as plain attribute-selector CSS afterward
anyway, since that path never depends on a consumer's install being
fresh at all - a real robustness win for anyone else developing this
kit against a live `file:` consumer, independent of what actually
caused the confusion this time.

**Verification**: this workspace's own `bun test` (358 pass) and
`bun run lint` (`tsc --noEmit && eslint src`) green. Home's frontend
`tsc --noEmit`, `eslint`, and full `bun test` (493 pass) green against
a `shared-a`-pinned install. Home's `bun run scripts/screenshot.ts
--shell-rail-review` run twice - once with a household forced to
`ui.look: calm` (removed before commit, Studio is the real default),
once at the real default - both runs 180 pages checked, 0 violations,
0 overflow; `shell-rail-{expanded,collapsed}-desktop-{light,dark}.png`
opened and judged both times against the owner's own checklist:
rounded-square tiles and gradient product tile in Studio, circles in
Calm; the reference's own larger title and 11px small-cap group
labels with dividers in Studio; no dead side margins on the dashboard
in Studio; the quick-action tiles' truncation fixed in both; the
collapsed rail's one toggle, 64px width, centered 40x40 targets, and
the active item's gradient-in-Studio/flat-in-Calm collapsed fill, in
both looks and both themes.

## CHAT-RICH-01: shiki, mermaid and math in `elements/markdown-text.tsx` (2026-09-24, `ui-v0.5.52`)

`ui/src/elements/shiki-highlighter.tsx` (`react-shiki`) and
`mermaid-diagram.tsx` (`beautiful-mermaid`) already existed, built but
never wired into a `MarkdownText` - this item is exactly that wiring,
plus math (new dependencies: `remark-math`, `rehype-katex`, `katex`).
Both syntax highlighting and the diagram use `MarkdownTextPrimitive`'s
own documented shape (`@assistant-ui/react-markdown`'s
`componentsByLanguage`/`SyntaxHighlighter` slots - its own JSDoc
example is literally `{ mermaid: { SyntaxHighlighter: MermaidDiagram }
}`), never a hand-rolled `pre`/`code` branch: `components.
SyntaxHighlighter` is the shiki adapter for every language,
`componentsByLanguage.mermaid.SyntaxHighlighter` overrides it for
mermaid fences specifically. Two thin adapter components
(`MarkdownSyntaxHighlighter`, `MarkdownMermaid`) bridge assistant-ui's
own `SyntaxHighlighterProps` shape (`{node, components: {Pre, Code},
language, code}`) to each component's real prop shape, reading the
enclosing message's streaming status via `useAuiState((s) => s.message.
status?.type === "running")` - the same convention `NextChatPage.tsx`
already uses - so a still-streaming block renders plain (no
tokenization cost, no layout shift) and settles once the message
completes. Math: `remarkMath` + `rehypeKatex` parse/render `$...$`/
`$$...$$`; `preprocess` composes `normalizeMathDelimiters` +
`escapeCurrencyDollars` (both exported by `@assistant-ui/react-markdown`
for exactly this, per their own JSDoc) so a model's LaTeX-bracket math
and plain currency amounts both come out right. A code review caught
the first cut passing `componentsByLanguage` and the `SyntaxHighlighter`
merge as fresh literals at the JSX call site - not a correctness bug
given `MarkdownTextPrimitive`'s own multi-depth stability plumbing, but
folded into the existing `useMemo` (`componentsByLanguage` promoted to
a true module-level constant) anyway, so the file's own "no per-render
allocation the primitive has to absorb" intent holds without relying on
a reader re-deriving that the library happens to tolerate it.

**Verification**: `markdown-text.test.tsx` (new, 4 tests): a fenced
`typescript` block renders through `.aui-shiki-base`, not a plain
`<pre>`; a fenced `mermaid` block renders `[data-slot="mermaid-diagram"]`
instead; inline `$x^2$` renders a `.katex` node; a currency amount
(`$5 and $7`) renders neither. This workspace's own `bun test` (408
pass) and `bun run lint` (`tsc --noEmit && eslint src`, 0 errors) green;
commons's own root `scripts/check.sh` green end to end (core, ui, spec).
Screenshots and the live turn-pipeline verification are Home's own side
of this item, not committed here.

## CHAT-RICH-02: shiki, mermaid and math load lazily (2026-09-24, `ui-v0.5.53`)

CHAT-RICH-01's own trio pushed Home's Chat entry chunk to 3.06 MB
(Home's own `docs/dev.md` has the exact before/after numbers on its
side); this item loads all three only when a message actually needs
them, never as part of that chunk.

**Shiki and mermaid**: `React.lazy(() => import("./shiki-highlighter"))`
/ `import("./mermaid-diagram")`, wrapped in `Suspense` inside the same
two adapter components CHAT-RICH-01 already wired
(`MarkdownSyntaxHighlighter`, `MarkdownMermaid`). No detection needed
on this side: `CodeOverride` (assistant-ui's own internal component)
only ever mounts these two slots for a real fenced code block, so the
dynamic import fires exactly when one appears, never before. The
`Suspense` fallback (`PendingCodeBlock`) is a small, dependency-free
inline component - deliberately never imports anything from `shiki-
highlighter.tsx`/`mermaid-diagram.tsx` themselves, since a bundler
can't split a module from its own eagerly-imported dependencies, only
from files nothing else statically imports.

**Math** is different: `remarkPlugins`/`rehypePlugins` are plain
arrays `MarkdownTextPrimitive` consumes synchronously, so there is no
slot to defer into. `useMathPlugins` reads the message's own raw text
(`useAuiState((s) => s.part.type === "text" ? s.part.text : "")`) and
tests it against `MATH_HINT` (`$`, LaTeX brackets, the custom
`[/math]`/`[/inline]` tags - deliberately over-inclusive: a bare `$5`
also matches, costing one wasted-but-harmless dynamic import rather
than risking a missed real math expression). Only on a hit does
`loadMathPlugins()` dynamically import `remark-math`, `rehype-katex`
and katex's own CSS, module-cached (`mathPluginsPromise`) so only the
first math-needing message in a session pays for it; until it
resolves, `remarkPlugins`/`rehypePlugins` stay at their `remarkGfm`-
only base and the raw text renders as plain markdown, not held up
waiting. `escapeCurrencyDollars`/`normalizeMathDelimiters` stay eager
(pure string functions from the already-required `@assistant-ui/
react-markdown` package, no bundle weight of their own), so currency
amounts are protected from the very first render, before math plugins
ever load.

A review caught `loadMathPlugins`'s first cut caching a **rejected**
promise forever on a transient failure (a network hiccup on the very
first dynamic import) - every later math-needing message would reuse
that same dead promise for the rest of the session, with no retry and
no visible error. Fixed: a `.catch` resets `mathPluginsPromise` to
`null` before rethrowing, so the next call gets a real, fresh attempt;
`useMathPlugins`'s own effect swallows the rejection (math renders as
plain text for that one message) rather than crashing the render.

A CSS module has no ambient type declaration in this workspace (no
`vite/client` types referenced; a bare `import "foo.css"` never needed
one, but the new dynamic `import("katex/dist/katex.css")` resolves it
as a real module and does) - `src/global.d.ts` (new) adds
`declare module "*.css"`, the minimal fix, reusable by any future
dynamic CSS import in this package.

**Verification**: `markdown-text.test.tsx`'s three rich-content tests
(code, mermaid, math) now `waitFor` the lazy content specifically
(the Suspense fallback and the pre-load "no math yet" state both
render first, by design) instead of asserting immediately; the
currency test is unchanged (protected from the first render, no wait
needed). This workspace's own `bun test` (408 pass, 0 regressions) and
`bun run lint` (0 errors) green; commons's own root `scripts/check.sh`
green end to end. Low-effort review: one finding (the rejected-promise
cache above), fixed, re-reviewed clean on the fix hunk alone. The
actual chunk-size numbers, the "still renders live" screenshots and
the PWA precache ceiling restored to 2 MiB are Home's own side, not
committed here.

## CHAT-STREAMDOWN-01: assistant-ui Streamdown renderer (2026-10-05, `ui-v0.5.101`)

`MarkdownText` keeps its export, preprocess callback, kit component overrides, Shiki highlighter, lazy KaTeX 0.18 and beautiful-mermaid adapter while rendering through assistant-ui's documented `StreamdownTextPrimitive`. Exact runtime pins: `@assistant-ui/react-streamdown` 0.3.18 (MIT) and `streamdown` 2.7.0 (Apache-2.0). Both arrive through the package manager and `ui/bun.lock`; no Streamdown math, Mermaid or code plugins are installed. Kit tests cover literal raw HTML, link policy, reduced motion, animation and the existing rich-content renderers; Home owns the Sources integration and browser frame audit.

## AVATAR-RENDER-01: DiceBear rendering closes `Avatar.tsx`'s own deferral (2026-09-26)

`Avatar.tsx`'s header had deferred DiceBear rendering "until the shell's
profile picker is built" (home's Review queue). Home's `PEOPLE-GRID-01`
built that picker (`docs/plans/people-profile-2026-09-26.md`), so this
closes the deferral rather than carrying it into another redesign - a
new `seed` prop takes `Person.avatar_seed` and renders a real picture; no
seed, or a failed render, still falls back to the existing initial-on-
tint, which is what every current caller (none pass `seed` yet) already
gets unchanged.

**Style choice, an open call this item's own design note left to
implementation**: DiceBear's `adventurer` style - a friendly, all-ages
face, not a robot (`bottts`) or an abstract identicon. Nothing in the
design doc or dev docs named one, so this is the smallest reasonable
call, not a design decision to escalate.

**Shape**: the kit's existing optional-asset pattern
(`assistant-ui/attachment.aui.tsx`'s `AttachmentThumb`: `AvatarImage`
for the real thing, `AvatarFallback` for when there isn't one), not a
second way to show "picture, or a stand-in for one." `createAvatar
(adventurer, { seed }).toDataUri()` runs synchronously - no network, no
async loading state to manage - so the only failure mode is a thrown
exception (a malformed seed, a future DiceBear major bump), caught and
treated exactly like no seed at all.

**Dependency footprint, a review finding**: the first cut depended on
`@dicebear/collection`, the barrel package that re-exports all ~30
DiceBear styles (avataaars, bottts, croodles, and so on) by depending on
every one of them - so importing `adventurer` from it pulled the other
~29 unused style packages into the install graph for nothing. Fixed by
depending on `@dicebear/adventurer` directly (`import * as adventurer
from "@dicebear/adventurer"`, the same namespace shape `collection`'s
own index used internally) and dropping `collection` entirely.
`@dicebear/core` and `@dicebear/adventurer` are both pinned to the exact
`9.4.3` release - `@dicebear/core`'s own npm `latest` tag is `10.7.0`,
but `@dicebear/collection`'s (and every individual style package's) had
no `10.x` release at all when this landed, only up to `9.4.x`; `9.4.3`
is each package's own `v9-lts` dist-tag, the newest version where core
and the style package are still on the same major and their peer
dependency range (`@dicebear/adventurer`'s `"@dicebear/core": "^9.0.0"`)
is actually satisfied.

**Testing**: this workspace's `tests/preload.ts` registers happy-dom
with its default `enableImageFileLoading: false` (confirmed live -
mutating `globalThis.happyDOM.settings.enableImageFileLoading` after
registration has no effect on an already-created window), so a rendered
`<img>`'s Radix "loaded" status is unreachable in this test run for any
`src`, real or fake, real photo or generated one - the same limitation
`AttachmentThumb`'s own untested `AvatarImage` usage already lived
with, just now actually exercised by a test suite. `diceBearAvatarUri`
(the exact function `Avatar` calls) is exported from `Avatar.tsx` for
this reason, so `Avatar.test.tsx` can assert the real seed-to-picture
mapping directly - a stable, distinct-per-seed data URI, and `null` on
a mocked `@dicebear/core` throw - without needing a real image
pipeline; a separate full-render test still proves the whole component,
not just the helper, survives a DiceBear failure and shows the initial.
`@dicebear/core` has exactly one importer in this workspace, so mocking
it in that one test can't leak into any other file's tests (verified:
`assistant-ui`'s own `AvatarImage`-using tests pass unaffected).

`avatar_file_id` (a real photo overriding the generated one, named in
Home's own design doc as a separate field) isn't on the spec yet
(`spec/schemas/person.schema.json` has only `avatar_seed`) and stays out
of scope here - this item is the `avatar_seed`-to-picture half only.

**Verification**: `ui/src/primitives/Avatar.test.tsx`, 9 tests passing
(the four pre-existing initial/dot tests unchanged, plus five new:
seed absent, a seed producing a stable and distinct-per-seed picture, a
generation failure degrading to the initial without crashing at both
the helper and the full-component level); `tsc --noEmit` and `eslint
src` clean (pre-existing warnings elsewhere untouched). Low-effort
review, two passes: the dependency-footprint finding above, fixed and
re-reviewed clean on that hunk alone. `commons/scripts/check.sh` green
end to end (core 126, ui 426, spec 569 TS + 250 pytest, all passing),
rebased onto `origin/main` after `STORE-SPEC-01` (`spec-v0.1.44`)
landed ahead of this in tonight's serial gate order.

## SHELL-09: retire the old shell and chat kit blocks (2026-09-28)

The Home cutover removed the kit's standalone `Shell`, its old dashboard
sidebar/header blocks, and the unused chat, browser, state, and card
blocks. Their tests and private helper modules went with them. The
Elements chat's `ToolFallback` remains because Home still renders it for
tool approvals; `DetailPane` remains because the schema renderer uses
it. The Library page has since moved to Home's Next shell, so its old
data-browser block imports were removed with that page.
The old chat `MemoryChip` has no Elements replacement today (recorded as
low-priority getmaipai/home#184).

Home's Phase 3 verification grep now finds no imports from `@maipai/ui/src/Shell`
or `@maipai/ui/src/blocks/`. The only `assistant-ui/` match is the
Elements chat's retained `ToolFallback` import; Home's owner explicitly
ruled that live approval UI in scope to keep, so it remains as the single
intentional exception to the broad retired-wiring grep.

**Verification**: `scripts/check.sh` passes in Commons; the removal set
was limited to files with no current production importers.

## FAMILY-NAV-01: remove Tools and rename People to Family (2026-09-28, `ui-v0.5.79`)

The shared dashboard sidebar no longer lists Tools, and its Household
entry is labeled Family. The People route and Users icon are unchanged.

## FACE-02L: green and yellow hues (2026-09-29, `ui-v0.5.80`)

**The gap, named first.** Home's face-enrollment capture ring has to read
as truly green when a frame registers and truly yellow when it is soft
(the owner's rule). The kit's status hues (`ui/src/status.ts`,
`tokens.css`) are blue, violet, teal, orange, pink and red: no green and
no yellow, and no shipped component draws a status ring. Checked before
adding: the palette has no green or yellow ramp to map onto, and teal
(`#00e3ae`) and orange (`#ff8a35`) are visibly neither. Redefining
teal or orange would recolor every ready pill and warning dot in the
product, so that was rejected.

**The smallest addition:** two tokens, `--hue-green` and `--hue-yellow`,
in `ui/src/tokens.css`. `statusMap` is untouched (`ready` stays teal,
`warning` stays orange); the tokens exist for a caller that needs a true
green or yellow, and Home's ring is the first. No shipped kit component
is edited.

**Themed, not fixed.** The other hues are one value in both themes. A
bright yellow or green cannot be: on the light page (`#f4f7fb`) they
measure 1.4:1 to 2.1:1, under the 3:1 non-text floor. So the bright
value lives in `@theme` and the dark root and the dark fallback, and the
light root overrides it with a deeper one.

| Token | Theme | Value | On page | On panel | On black preview |
|---|---|---|---|---|---|
| `--hue-green` | dark | `#22c55e` | 8.31 | 7.05 | 9.22 |
| `--hue-green` | light | `#1a9c48` | 3.32 | 3.56 | 5.89 |
| `--hue-yellow` | dark | `#facc15` | 12.36 | 10.48 | 13.71 |
| `--hue-yellow` | light | `#b58700` | 3.04 | 3.27 | 6.43 |

Ratios are WCAG relative-luminance contrast against the theme's
`--surface-page` and `--surface-card` and against pure black (the
preview). Every cell clears 3:1; the light yellow is a deep gold because
that is the lightest yellow that still passes on a light page. The
existing 4.5:1 hue-text-mix and 15%-tinted-pill checks in
`contrast.test.ts` also pass for both hues in both themes. The ring
always has a text status and an icon beside it, so color is never the
only signal.

## STATUS-A1: Header status indicator slot (2026-09-30, `ui-v0.5.81`)

`Header` and `FullLayout` accept an optional `statusIndicator` node, rendered immediately before notifications. Omitting it leaves the header unchanged.

## STATUS-A1b: attributed status and uptime snapshots (`ui-v0.5.82`)

The kit copies two small shadcn-style components because their upstream
projects explicitly support copy-in use. Keeping the snapshots in the kit
avoids adding a runtime dependency for a badge and a row of status cells,
and lets both use the kit's own Badge, Tooltip, tokens, and class helper.
Both licenses are permissive and compatible with the kit's AGPL distribution.
The source files and their complete license texts are recorded in NOTICE
and `ui/THIRD_PARTY/`.

Kibo UI Status keeps its four-state API and ping dot, with the kit's Badge,
helper, and themed green, yellow, primary, and destructive tokens. Tremor
Raw Tracker becomes `UptimeStrip`: its records carry a day label and status,
optional detail appears in the kit Tooltip. STATUS-C3c changes the strip to
one labelled image with an optional summary because Home's accessibility gate
found the 11 by 28 pixel cells below the 48 pixel touch-target floor. The
cells are non-interactive, and pointers can still hover for each day's tooltip.

The strip keeps its original status colors and data shape while using one
accessible name for the full history.

OpenStatus registry content was rejected because its license was unclear.
Tremor's npm package was rejected because it brings its own styling system
for these two small components. To update a snapshot, fetch the named
upstream file at the recorded source revision, compare it with the saved
copy outside the repository, then re-apply the modifications listed in
the component header. Update the source revision, NOTICE, and relevant
license file if upstream licensing or attribution changes.

## core-v0.1.1: where a product's data lives (DATA-LOCATION-00b)

`core` gains the shared half of the data-location design in home's
`docs/dev.md` ("DATA-LOCATION"), for Home and the Stack to import: the
`data-location.json` record, the `maipai-folder.json` marker, class path
resolution, volume identity and the never-create mode of `ensureDataDir`.
Nothing in it knows a product's class list; a caller passes each class's
`id` and `default` (a subset of the spec's `DataClass`).

**A new dependency on `spec`, decided here.** `core` validates the record
and the marker against the shapes `spec-v0.1.58` added (`DataLocation`,
`DataFolder`), so it depends on `@maipai/spec` the way `ui` already does:
`"@maipai/spec": "file:../spec"`, imported as
`@maipai/spec/gen/ts/data-location.js`. A consumer that pins `core` from
its per-tag worktree (`commons-tags/core-core-v0.1.1/core`) gets `spec` from
the same checkout, so `core` and the `spec` its validators read are always
one commit; no second pin exists. The cost is that installing `core` also
installs `spec`'s dependencies. `core` also gains `plist` (and
`@types/plist`) to read `diskutil ... -plist` output: a maintained parser
instead of a hand-written one (org principle 6).

**Where the OS is touched.** `volumeIdentity.ts` follows `keystore.ts`: pure
invocation builders and parsers around one injected `CommandRunner`. Only
`defaultRunner` spawns a process and no unit test calls it. The macOS
parsers are tested against real `diskutil` and `df` output captured on a
Mac (UUIDs replaced). The Linux `findmnt -P` and Windows PowerShell parsers
are tested against hand-written fixtures built from the tools' documented
output, because nothing could be captured on those systems in this item;
a run on a real Linux and Windows machine (DATA-LOCATION-01c's installer
runs) is what retires that gap. Running the real macOS tools against a
not-yet-created folder found one bug the fixtures had not: `/Users` is a
firmlink into the Data volume, so `realpath` keeps the short form while
`df` reports the mount at `/System/Volumes/Data`; `volumeIdentity` handles
that and has a regression test.

## ui-v0.5.314: settings page tabs (SETTINGS-UX-03b)

`SettingsShell` accepts optional page tabs and draws the kit's line-style
tab list in its sticky content header. Hosts control the selected tab and
filter cards with the pure helpers in `settingsAudience.ts`; unassigned
cards remain visible as a summary above each tab. Without tab props, the
shell keeps its existing rendering.

## ui-v0.5.324: settings audience honors live tab gates

The settings kit fixtures use a frozen snapshot of spec 0.1.217's areas so
shell, search and audience behavior tests remain stable across product page
regrouping. Live product audience checks still read the current spec areas.
`visibleTabs` applies each tab's role, band and capability gates, and a
tabbed page remains visible when at least one tab is available to the viewer.

## spec-v0.1.218: household and personal settings pages use tabs (2026-10-23)

Home now has nine pages and Account seven. Tabs may carry their own view and
audience, and a tab must not widen its page audience. The old Chat settings
area folds into Account > Chat and AI; `legacy-sections.json` maps each old
section route to a page and tab or a replacement destination. `checkAreas`
enforces the page count, known tab views, audience narrowing, and the rule that
a tabbed section owns its views on its tabs. `SETTINGS_CAP_ENFORCED` remains
off; the current largest tab is Account > Notifications at 21 basic settings.

