## [ui-v0.5.1126] - 2027-01-02

- The Shorts feed has previous, next and open-full buttons. A channel header can draw icon buttons.

## [ui-v0.5.1125] - 2027-01-02

- The background list can give one run its own Stop, and can take its own title.



## [ui-v0.5.1124] - 2027-01-02

- The player's buttons are round icons with tooltips, beside the publisher and Follow; the description is in a soft box.

## [ui-v0.5.1123] - 2027-01-02

- A `media_shelf` with `info_card` grows a card over a hovered tile and opens a More info overlay (a bottom sheet on a phone).

## [ui-v0.5.1122] - 2027-01-02

- YouTube is on by default; a creation header can be drawn as only its sharing button.

## [ui-v0.5.1121] - 2027-01-02

- YouTube is on by default; a creation header can be drawn as only its sharing button.

## [ui-v0.5.1121] - 2027-01-02

- YouTube is on by default; a creation header can be drawn as only its sharing button.

## [ui-v0.5.1121] - 2027-01-02

- YouTube is on by default; a creation header can be drawn as only its sharing button.

## [ui-v0.5.1121] - 2027-01-02

- YouTube is on by default; a creation header can be drawn as only its sharing button.

## [ui-v0.5.1121] - 2027-01-02

- A creation header can be drawn as only its sharing button, for a watch page whose player already names the video and who made it.

## [ui-v0.5.1121] - 2027-01-02

- A creation header can be drawn as only its sharing button, for a watch page whose player already names the video and who made it.
- Media shelves offer a tall, wide or list card switch, shared by every shelf that follows it, and icon buttons on the card art.

## [ui-v0.5.1120] - 2027-01-02

- A creation header can be drawn as only its sharing button, for a watch page whose player already names the video and who made it.

## [ui-v0.5.1120] - 2027-01-02

- A creation header can be drawn as only its sharing button, for a watch page whose player already names the video and who made it.
- An ink switch is one pill inside its track: no underline, and no second pill or ring outside it.

## [ui-v0.5.1119] - 2027-01-02

- A sent message that quoted something shows the quote above its words.

## [ui-v0.5.1116] - 2027-01-02

- `composerPasteCard` on the thread turns a long paste (`isLongPaste`) into the "Pasted text" card, in the default composer and in any host override that renders `ComposerInputField`.

## [ui-v0.5.1115] - 2027-01-02

- The channel header is a hero: banner, or the avatar blurred, with the name, avatar and Follow over it.

## [ui-v0.5.1114] - 2027-01-02

- A text attachment made with `pastedTextAttachment` shows as a "Pasted text, N lines" card that opens in full, in the composer and the sent bubble. `readPastedText` splits a stored message back.

## [ui-v0.5.1112] - 2027-01-02

- A card menu (`row_actions`) holds up to eight actions, so a video card can offer Play next and Add to queue beside its other choices.

## [ui-v0.5.1111] - 2027-01-02

- A page form with `trigger_label` is a button that opens the fields in a dialog, closed on success.

## [ui-v0.5.1110] - 2027-01-02

- Schema: `menu`/`menu_icon` are on player actions (they had landed on the billboard button), and a player takes 14 actions.

## [ui-v0.5.1110] - 2027-01-02

- Schema: `menu`/`menu_icon` are on player actions (they had landed on the billboard button), and a player takes 14 actions.

## [ui-v0.5.1109] - 2027-01-02

- Player: `hideVolume` leaves out the audio layout's volume control for a host that has its own; the mini bar's spectrum is a thin strip at the bottom edge, clear of the title and buttons.

## [ui-v0.5.1108] - 2027-01-02

- A compact composer's mode words keep their own width, so they no longer spill into the level beside them.
- Held cards and queued messages keep a gap; on a desktop the queue may take 55% of the height. The changed files card stands off its neighbors.

## [ui-v0.5.1107] - 2027-01-02

- Player actions take `menu` (actions naming one share a button; quality joins the last menu), up to 14; player menus are no longer painted over by the page; the floating video card keeps its transport showing.

## [ui-v0.5.1104] - 2027-01-02

- `ApprovalCard`: a cut `detail` or a `change` keeps every allow (buttons and keys) off until it was opened and its end was on screen, and says why; Deny is never held. Change lines wrap. `ApprovalGroup`'s Allow all waits for the end of the list and leaves out what was not read.

## [ui-v0.5.1106] - 2027-01-02

- The cinema billboard has a wider text column, so a long title shows on two full lines.

## [ui-v0.5.1105] - 2027-01-02

- A channel page header has a large avatar and name, and no empty strip when the channel has no banner picture.

## [ui-v0.5.1104] - 2027-01-02

- The commercial-break card's mute and Back buttons sit at the top so they never cover the title on a phone.

## [ui-v0.5.1103] - 2027-01-02

- The cards of a run (output, changed files, approval, question, diff, task) share the card radius token; output and changed files take `width="fill"`, and a finished run holds no empty room.
- The stacked chat header keeps its title and actions on the top line, level with the shell's bell.
- A composer menu with little room above opens downward; a page-sized greeting takes the composer's width; the phone pane's Close is a quiet button.

## [ui-v0.5.1100] - 2027-01-02

- `ApprovalCard` takes `detailOpen`: a long `detail` is shown whole from the start, in a scrolling box.

## [ui-v0.5.1099] - 2027-01-02

- The chat's running line sets its detail and timer in the reply's own font; the code font stays on command lines.
- Composer menu rows are 36 px with a mouse, 48 px with a finger.
- The composer menu never grows taller than the room above it, so it stays below the page header.
- The docked read-aloud panel shows the sentence being read, never a half-cut next one.

## [ui-v0.5.1098] - 2027-01-02

- The cinema billboard is shorter (360 to 62vh) and square-cornered, so the first row of shelves shows on a 900 px screen.

## [ui-v0.5.1097] - 2027-01-02

- `media_shelf` takes `ranked` (numbered top-list rail) and `lift` (tiles grow under the pointer).

## [ui-v0.5.1096] - 2027-01-02

- Release of the ten-button player (ui 0.5.1095 was tagged without it).

## [ui-v0.5.1095] - 2027-01-02

- A player takes up to ten action buttons (it wraps with `actions_wrap`).

## [ui-v0.5.1094] - 2027-01-02

- A floating video mini player (drag, resize, previous, next, full screen, close), `auto_pip` on the player, an `open_url` action, downloads from a row's own address, and `when_field` on player buttons.

## [ui-v0.5.1093] - 2027-01-02

- `billboard` takes `size: "cinema"`: edge to edge, side and bottom scrims, a large two-line title and capsule actions.

## [ui-v0.5.1092] - 2027-01-02

- A quoted selection sits on its own row in the compact message box instead of drawing over the text field.

## [ui-v0.5.1090] - 2027-01-02

- `media_shelf` takes `caption_lines` 2, so views and age under a video tile are not cut off.

## [ui-v0.5.1089] - 2027-01-02

- Settings cards load as rows of their real height (`AsyncState` takes `loadingShape="rows"`), and the settings content column keeps its scrollbar gutter.

## [ui-v0.5.1088] - 2027-01-02

- The clip feed draws a Watch later button and an Autoplay switch when the page gives the actions.

## [ui-v0.5.1086] - 2027-01-01

- `media_shelf` takes up to six `row_actions`.

## [ui-v0.5.1085] - 2027-01-01

- `media_shelf` draws named channel initials and eagerly loads the first `eager_count` rows; player channels gain avatars and open actions, and `channel_header` shares the channel row.

## [ui-v0.5.1084] - 2027-01-01

- App scoped header search keeps the current query in its trigger and prefilled search field.

## [ui-v0.5.1079] - 2027-01-01

- `media_shelf` takes optional `paging` and loads the next page as its end approaches, including vertical grids. `ClipFeed` and `clip_feed` take `preloadNext` / `preload_next` (default true); false loads only the visible video.

## [ui-v0.5.1078] - 2027-01-01

- `Player` takes `channelId`, `channelRates` and `onChannelRateChange` (speed remembered per channel), `screenLock` (a touch lock) and `backgroundAudio` (plays again once if the browser pauses a hidden page).

## [ui-v0.5.1075] - 2026-12-31

- `ComposerAgentPicker` takes `panel`: one narrow panel with a provider row that swaps to the provider list, models, segmented settings and usage meters.

## [ui-v0.5.1074] - 2026-12-31

- `Progress` takes `tone` (`neutral`, `warning`, `destructive`) for a meter whose colour says how full it is.
- `DropdownMenuContent` takes `width="auto"` for a card wider than its trigger.
- `SplitProgress` shows two readings in one bar, split lengthwise.

## [ui-v0.5.1073] - 2026-12-30

- `ComposerAgentPicker` side menus open to the right: the list hangs from the control and moves left only as far as they need; they open leftward only in a window with no room.
- A submenu row takes `disabled`, and a submenu takes `notes`, read-only lines under its rows.
- `Thread` has a `ComposerHoldLine` slot: one line under the composer box that says why Send is held.

## [ui-v0.5.1072] - 2026-12-31

- `CharacterHero` takes `showName={false}` for a page whose heading already shows the name.
- `AgentPlan` takes the record's counts, folds task groups, and can filter and page.
- `TaskBrowser` has a `stacked` layout for a narrow pane.

## [ui-v0.5.1071] - 2026-12-30

- `package.json` carries the tag's version again (the 0.5.1069 and 0.5.1070 tags still said 0.5.1068, so a consumer's full check refused them).

## [ui-v0.5.1070] - 2026-12-30

- `TaskFloat` has a `waiting` job state ("Needs you", no spinner, Hide) and an `endInset` prop that leaves room for a side pane.
- `ChatHeader` draws no picture box when `media` is null.
- `ActivityPopover` is titled "Activity".

## [ui-v0.5.1069] - 2026-12-30

- `ComposerAgentPicker` items take a `submenu`: compact rows that open beside the list (one level at a time on a phone), with rows that can open one level more.

## [ui-v0.5.1068] - 2026-12-30

- The compact composer's text field stays 48px tall (the hit floor) in a shorter row: it overhangs the row by equal margins, so the box keeps its height.

## [ui-v0.5.1066] - 2026-12-30

- `AgentPlan` takes `items` (`id`, `text`, `state`, optional `about`, `group` and children) instead of `steps` plus `activeIndex`: each row carries its own state, a row with children opens to show its explanation, and the count and bar follow the done rows.

## [ui-v0.5.1064] - 2026-12-30

- The rail profile menu row is named "System health" (was "System status").

## [ui-v0.5.1063] - 2026-12-30

- `ChatHeader` stacked: `reserveEnd` pads the end side only, so the picture stays in the true middle.

## [ui-v0.5.1061] - 2026-12-30

- `ChatHeader` takes `identityLayout="stacked"` (picture over name, true center) and `start` (left slot).
- Thread: `speakerMarker.changesOnly` marks only a reply whose speaker changes, or a mention.

## [ui-v0.5.1058] - 2026-12-30

- `ToolFallback.Trigger` row variant takes `label` (the host's own words) and `expandable={false}` (a plain line).

## [ui-v0.5.1054] - 2026-12-30

- Thread: `composerControls: "disc"` draws round flat composer buttons; the unified panel's radius is `--composer-unified-radius`.
- `StatusFooter` takes `variant="line"` (a dot-separated footnote).
- `thoughtProcessLabel` takes a step count.

## [ui-v0.5.1053] - 2026-12-30

- `ToolFallback` takes `variant="row"`: one folded line with a glyph for the kind of tool, its name in words, monospace for commands and "Failed" in red.
- `ReasoningRoot` takes `variant="line"` (a quiet summary line with a rule beside its open body), with `thoughtProcessLabel`.
- `RunningLine` takes `tone="accent"` (accent mark and word, a fade on each new word) and `announce`.
- `InlineDiff` takes `wrap` for long lines.

## [ui-v0.5.1052] - 2026-12-30

- The `console` look now covers the whole screen while the chat is shown (history rail and headers too), not only the chat pane.

## [ui-v0.5.1051] - 2026-12-29

- New `console` Look (not offered in the `ui.look` setting yet): warm light and dark colors, rounded type, 22 px cards, chat message type and motion tokens. It applies to `body.style-console` and to the chat pane (`[data-slot="chat-pane"]`); more contrast keeps the person's colors there.

## [ui-v0.5.1048] - 2026-12-28

- Thread: the composer queue keeps room for its buttons' 48px hit areas, so an always-visible scrollbar no longer covers Send now and the remove buttons.

## [ui-v0.5.1047] - 2026-12-28

- StoppedRun: `hideWords` draws only the reason and buttons, for a host that already shows the partial reply above (it was shown twice).

## [ui-v0.5.1046] - 2026-12-28

- Thread type and spacing tokens, unset by default: `--aui-message-font-size`, `--aui-message-line-height`, `--aui-message-action-bar-overlap`; status footer `--status-footer-font-size` and `--status-footer-font-family`.
- `ApprovalCard` and `QuestionFlow` take `tone="attention"`: stronger surface in the attention color, a dot on the approval title and Allow in the accent color.
- `InlineDiff` sits on the card surface, so it reads as a card against the thread.
- `ApprovalCard`: `reason`, a three-line `detail` with More, `onShowScreen` ("Show the agent's screen") and `sending`.
- `RunningLine`: `action` (what it is doing now) and `waiting`. Thread: `welcomeGreeting` replaces the empty chat's stock question.

## [ui-v0.5.1045] - 2026-12-28

- Thread: `viewport.followLimit: "reply-start"` stops following once a reply's first line reaches the top, so a long answer is read from its start.

## [ui-v0.5.1044] - 2026-12-28

- `EmailMessageCard`: the `email_message` answer block shows one message with its actions.

## [ui-v0.5.1043] - 2026-12-27

- `ApprovalCard` takes `change` (old and new text, or the files a delete removes and which are unsaved; no allow buttons when it is not whole), `onInstead` ("No, do this instead"), `armMs` and `markLookalikes`. A handler that returns a promise keeps the answers off until it settles, and `"lost"` says the answer did not arrive.

## [ui-v0.5.1042] - 2026-12-27

- SettingsShell: `phoneLead` puts host content above the menu rows below `lg`, where the content pane is hidden until a section is open.

## [ui-v0.5.1040] - 2026-12-27

- Thread: `composerSuggestion: "only"` shows the suggestion in the composer without the follow-up chips.

## [ui-v0.5.1039] - 2026-12-27

- ThreadList: two host tokens, `--aui-thread-list-children-indent` (nested helper rows, default 1rem) and `--aui-thread-list-line-height` (a row's last line, default 1rem). Defaults unchanged.

## [ui-v0.5.1038] - 2026-12-27

- Thread: `composerSuggestion` shows the thread's suggestion greyed in the composer (Right Arrow or a tap accepts, typing dismisses); `dictationNote`; Cancel and Send buttons while dictating; a two-row compact composer caps its corner radius.
- StatusFooter: `leading` slot. ReadAloud sentences: `wordProgress` highlights the word being said.

## [ui-v0.5.1037] - 2026-12-27

- Stack pages: American spelling for "license" in on-screen text.

## [ui-v0.5.1036] - 2026-12-26

- Settings: sub-pages (`parent`) in the shell; the phone back row names the step above; SettingsRenderer no longer folds advanced rows in place (`expandAdvanced` removed).

## [ui-v0.5.1035] - 2026-12-26

- ComposerAgentPicker: the segmented strip in the detail panel (Effort) is a full-width row whose options share the pane (min-w-0, flex-auto, truncate) instead of an inline-flex strip that ran past the right pane, and the menu hides horizontal overflow, so five effort options fit without a sideways scrollbar.

## 0.5.1035

- Settings shell draws detail page rows; long text edits in a dialog; storage caps shown in GB; no unsupported or empty-option rows.

## [ui-v0.5.1034] - 2026-12-26

- Thread: optional `UserMoreItems` component slot mirrors `AssistantMoreItems` on the person's own message. When set, the user action bar gets a "More" menu (same menu parts and classes as the reply's) that renders the host's items. Unset, nothing changes.
- CodeDiff: optional `renderLineNote({ path, line, side })` returns a note that renders as a full-width row under that diff line (`side` is "old" for a removed line, otherwise "new"). Unset or returning nothing, the markup is identical.

## [ui-v0.5.1033] - 2026-12-26

- FileTree: the changed-files heading is a proper plural ("1 file changed") and takes an optional `summary(files)` for a translated heading; the default wording goes through i18n (reusing the existing file changed / files changed messages), which also fixes the i18n baseline test that the plural change broke.
- ComposerMenu: never wider than the screen (max-w calc(100vw-2rem)) and never taller than the room the host gives it (`--composer-menu-room`, default 32rem), scrolling inside.
- SettingsShell: the docked shell sits at the rail's fixed 52px. Large touch targets keep the page header on one row tall enough for the buttons, so a phone title is no longer clipped.
- Chart: optional `width="fill"` takes the whole container (an agent card) and `labelFace="ui"` sets the label in the interface font. Defaults unchanged.

## [ui-v0.5.1032] - 2026-12-26

- ComposerAgentPicker: every description cell is one line (nowrap, ellipsis when cut). New `menuWidth="wide"` sizes a menu with no detail panel to its rows (icon, name, description, meta), up to the composer width; the default stays w-72 and the phone sheet is unchanged. New `anchor="composer"` lets the menu hang from the nearest positioned ancestor (the composer root) so its end edge matches the composer box.

## [ui-v0.5.1031] - 2026-12-26

- Thread: the queue slot above the composer (`aui_composer-queue`) is capped at 40dvh and scrolls inside itself (min-h-0), so a tall waiting stack never fills a phone and the transcript and Jump pill stay visible. Under the cap nothing moves.
- Thread: the sticky footer gets a hairline top edge in the border token so it reads apart from the transcript. A new chat's footer is unchanged.

## [ui-v0.5.1030] - 2026-12-26

- ComposerAgentPicker: optional `hideTitle` leaves out the detail panel's title row (an empty `detail.title` collapses it too), so a panel with no title leaves no gap.
- ComposerAgentPicker: the icon column is `--composer-agent-icon-col` wide (default 1.5rem, was 1.25rem), so the icon is no longer flush against the name.

## [ui-v0.5.1029] - 2026-12-26

- ComposerAgentPicker: optional `truncate`. The closed control stays on one line: the worker name (before the first " · ") is kept whole, the level or model gets the ellipsis. Default unchanged.
- ComposerAttachments: the remove button is now named for the file ("Remove {name}"; "Remove file" only when the file has no name), and an optional `removeLabel(name)` overrides it.

## [ui-v0.5.1028] - 2026-12-26

- TaskCard: optional `width` ("default" | "fill"). "fill" takes the full column width (`max-w-none`); default keeps the 24rem cap.
- Thread: `components.assistantListen: "inline"` puts an icon-and-label Listen inside the assistant action bar with copy and the others (replacing the hover-only icon), and draws nothing for a reply with no text. "always" and unset are unchanged.

## [ui-v0.5.1027] - 2026-12-26

- Sheet (side="bottom") and Drawer (direction bottom): bottom padding of `env(safe-area-inset-bottom)` so content clears a phone's home indicator. Zero where there is no inset (desktop); other sides unchanged. A caller's own `pb-*` class still wins.

## [ui-v0.5.1026] - 2026-12-26

- RightPane: optional `phoneFullScreen`. On a phone the pane takes the whole screen (`h-dvh w-screen`), the top row keeps title, state and a labeled "Close" button (44px), the header and tab content pad for the safe areas, tab triggers are 44px tall. Off by default; the 22rem sheet is unchanged.

## [ui-v0.5.1025] - 2026-12-26

- Thread: `components.userBubble: "accent"` paints the person's message bubble in the accent token (readable foreground, right-aligned). Unset keeps the muted bubble.
- Thread: `components.assistantListen: "always"` draws a quiet "Listen" action under every answer when the thread can speak, and drops the hover-only speaker icon. Unset is unchanged.
- Inline code already renders as a small muted mono chip (`aui-md-inline-code`); no variant was needed.

## [ui-v0.5.1024] - 2026-12-26

- `ComposerAgentPicker`: below the `sm` breakpoint the menu is a full-width bottom sheet (fixed to the bottom edge, up to 80dvh, bottom padding clears the home indicator via `env(safe-area-inset-bottom)`); wider screens are unchanged.

## [ui-v0.5.1023] - 2026-12-26

- `ComposerAgentPicker`: stays inside the viewport (opens upward when there is room below the header, else downward, and scrolls inside what is left); the two sides stack by the menu's own width (container query), so narrow menus show whole rows; descriptions wrap to a second muted line instead of truncating; the icon column has a gap before the name.

## [ui-v0.5.1022] - 2026-12-26

- `ComposerAgentPicker`: worker rows are one grid (icon, name, one-line description, right-aligned meta) via new item fields `icon`, `description`, `metaHint`; no monospace; the menu opens upward from the composer's right edge, as wide as the composer up to 44rem (the picker root is no longer a positioned box, so the menu anchors to the composer row).

## [ui-v0.5.1020] - 2026-12-26

- EmptyStateGreeting: the entrance starts at 60 percent opacity and holds no start state (no fill mode), so the heading stays readable when the animation does not run (background tab). Reduced motion still turns it off.

- CodeDiff: optional `wrap` folds long lines onto the next row instead of scrolling sideways, for a narrow column (the Code pane). Off by default; nothing else changes.

## [ui-v0.5.1019] - 2026-12-26

- ChatHeader: `reserveEnd` accepts "compact" (room for the bell only, `pe-20`).

## [ui-v0.5.1018] - 2026-12-26

- RightPane: optional `width` (a CSS length) sets `--right-pane-width` on the desktop pane; default stays 22rem (352px). The Code pane passes 25rem.
- Pro skin: the `--pro-*` tokens now apply on any `[data-skin="pro"]` container (and its dark form), not only on `<html>`, so `--pro-text-body` (13px) reaches the sidebar rows.

## [ui-v0.5.1017] - 2026-12-25

- SectionSidebar: optional `searchActions` (compact density). The search becomes an always-open field row with the node (a filter button) at the field's end, in place of the header search icon. Unset, nothing changes.
- ThreadListItems: rows that carry `rows` info get roomier Pro typography (title 13px regular via `--pro-text-body`, `min-h-14`, `py-2`, 2px between rows). Plain rows are unchanged.

## [ui-v0.5.1016] - 2026-12-26

- `ComposerAgentPicker`: the closed control is the composer's quiet model label (`data-slot="model-selector-trigger"`), so the compact composer no longer squeezes it into a round icon that its neighbours overlap; the option rows in the right side are menu rows (`data-slot="composer-menu-item"`), so the compact composer does not resize them.

## [ui-v0.5.1015] - 2026-12-25

- ThreadListItems: `rows` (per thread: kind icon, second line, activity glyph while running, needs-you or failed badge, time waited, a "Needs you" group that lifts rows to the top, `parentId` nesting sub-sessions under their parent row, `lineAvatar` for the companion's own picture) and `visibleIds` (a host filter). Without them the list is unchanged. Label `needsYou` on ThreadListLabels.
- New Element `FilterMenu`: a filter icon button that opens single-choice groups ("All" clears a group) with a dot when a filter is on.

## [ui-v0.5.1013] - 2026-12-25

- New Element `ComposerAgentPicker`: one small composer control that says who answers. Opened, workers on the left (usage beside each, a "Set up" row for one with no account) and the chosen or pointed-at worker's model list, effort strip and usage meters on the right; `locked` fixes the worker with a lock while model and effort stay changeable. Built from the composer's trigger, menu and model-row parts.

## [ui-v0.5.1012] - 2026-12-25

- Pro skin (PRO-SKIN-01): `data-skin="pro"` on `<html>` turns on the work-surface tokens (`--pro-*`: 4px grid, 11/13/15px text, two weights, one accent per theme, 1px hairlines, 8 and 12px radius, 16px icons at a 1.5 stroke, mono). Absent, nothing changes.
- New Elements: `ActivityGlyph` (dots, ring, bars; a registry), `RunningLine` (glyph, word, mm:ss timer), `InlineDiff` (compact unified patch), `StatusFooter` (permission mode, files changed, model, context bar, repo, branch). `ToolGroup` gains `variant="burst"`: a collapsed "Read 2 files, ran 2 commands" line that expands to the calls. Story: `ProKitShowcase`.

## [ui-v0.5.1004] - 2026-12-25

- DropdownMenuContent: optional `width` ("default" | "content"). "content" sizes the menu to its widest row (14rem to 22rem, capped to the viewport) so rows with a description wrap to about two lines. Default is unchanged.

## [ui-v0.5.1003] - 2026-12-23

- Fixed: large-text layout. The compact composer's lead and trail wrappers use `min-height: 48px` (the "Ask" chip no longer overflows). A Thread with a `ThreadViewportExtra` gives its column `px-11` so the conversation-map ticks clear the Send button. `ItemActions` can shrink (`min-w-0 max-w-full shrink`), and a setting select trigger is capped at the row width with its value truncating, so a wide select stays inside a 375 px card. On a phone the dialog footer sticks to the bottom of the scrolling sheet (`bg-popover`), so Cancel stays fully visible.

## [ui-v0.5.1002] - 2026-12-23

- Fixed: the Thread "Jump to latest" button is now a solid, bordered pill with the words "Jump to latest" beside the arrow, above the composer and inside a 375 px width. Clicking it scrolls the viewport element only (never an ancestor or the page), after layout in a frame, and checks again 100 ms later so content that grows during the scroll still ends at the bottom.
- Added: `QuickConfirm` takes `hideMessage` (default false) to show only the buttons; the question stays as screen-reader text.
- Fixed: `PhoneNav` uses a minimum height instead of a fixed 68 px (and drops the 64 px cap on the plain floating bar), and its labels wrap to at most two lines with an ellipsis. `Item size="setting"` rows wrap, so a control moves under its label at narrow widths instead of passing the card edge.

## [ui-v0.5.1001] - 2026-12-23

- Added: Thread follow rules (CHAT-10). While a reply streams the view follows the end only when the person is within 80 px of it; scrolling up more than 48 px stops following and shows the "Jump to latest" button; scrolling back within 12 px resumes and hides it. Sending, pressing the button and opening a thread always go to the bottom. Prepending older messages keeps the scroll anchor. The decision is the pure `nextFollow` in `scroll-follow.ts`.

## [ui-v0.5.1000] - 2026-12-23

- Changed: a fenced code block over 20 lines or 1200 characters folds to its first 12 lines behind a keyboard-operable "Show all N lines" / "Show less" control (`aria-expanded`). The fold is a clip, so the block is highlighted whole, Copy still copies the full code, and nothing folds while streaming. `SyntaxHighlighter` takes `fold` (off by default; markdown code blocks turn it on). Folded state is per block and not kept.

## [ui-v0.5.999] - 2026-12-23

- Added: `SettingRow` takes optional `error` and `onEdit`; a rejected save now shows its plain-words message under that row (`role="alert"`, linked to the control by `aria-describedby`), the control reverts, and the message clears on the next edit or a successful save. `SettingsRenderer` tracks the error per key; the banner above the cards stays only for errors with no row (the option grid).

## [ui-v0.5.998] - 2026-12-23

- Added: `Sources` takes an optional `label`, the word on its built-in trigger (default stays the translated "Sources"), for a list that is not web sources.

## [ui-v0.5.997] - 2026-12-23

- Added: `NoteEditor` Element (`src/elements/note-editor.tsx`), a controlled plain-markdown note editor: title field, markdown source box with a Write/Preview toggle (preview uses the kit `MarkdownText`), a save indicator (saved, saving, unsaved, error with a plain message), Save button and Cmd/Ctrl+S, `readOnly` and `disabled` modes, a `conflict` banner with Reload and Keep mine callbacks, and `[[Title]]` rendered as a link that calls `onOpenLink(title)`. Strings are overridable through `labels`.

## [ui-v0.5.985] - 2026-12-22

- Added: rail profile notifications can hide the avatar count while keeping the menu count; thread lists can fold date groups behind Show more.

## [ui-v0.5.984] - 2026-12-21

- Fixed: `RightPane` keeps the active tab visible. The tab row scrolls horizontally at large text sizes, so the selected trigger now calls `scrollIntoView({ inline: "nearest", block: "nearest" })` on first render and whenever the selection changes. The row's horizontal overflow is unchanged.

## [ui-v0.5.983] - 2026-12-21

- Added: `QuickConfirm` Element (`src/elements/quick-confirm.tsx`), a two-button quick answer under a message: primary "Yes" and secondary "Cancel" with overridable `confirmLabel` and `cancelLabel`, plus `onConfirm`, `onCancel`, `disabled` and `busy`. One tap calls the handler once, then both buttons disable so a double tap cannot send twice. Buttons use the kit Button primitive at the 44px touch size; the pair sits in a `role="group"` named by the `label` prop (default "Quick answer").

## [ui-v0.5.982] - 2026-12-21

- Additive: code blocks over 20 lines fold to 12 with a "Show all N lines" toggle; on touch devices Return in the composer inserts a newline; the thread follows new output only while the reader is near the bottom. (ui-v0.5.981 was tagged before this version bump; use 0.5.982.)

## [ui-v0.5.980] - 2026-12-21

- Additive: `ApprovalCard` accepts labelled string and number `fields` with `onFieldChange`, allowing people to edit values before approving. Fields are disabled after the request is answered.

## [ui-v0.5.979] - 2026-12-21

- Additive: `ToolTimeline` accepts an optional `plan` with steps and progress, rendering the existing `StepList` above tool calls.

## [ui-v0.5.978] - 2026-12-21

- Additive: `StepList` supports a failed state with an attention token icon and accessible status text. Existing states are unchanged.

## [ui-v0.5.976] - 2026-12-21

- Additive: sidebar item data accepts optional `count` and `countLabel`, forwarded to `NavItem` for direct links, collapsed groups, and nested links.

## [ui-v0.5.975] - 2026-12-21

- Additive: sidebar `NavItem` accepts an optional string `count` and caller supplied `countLabel` for an accessible token styled badge.

## [ui-v0.5.974] - 2026-12-21

- Additive: `ToolGroup` takes `variant="summary"` to render caller-provided tool names as a quiet one-line summary. Failed tools open their supplied error detail; an empty list renders nothing.

## [ui-v0.5.968] - 2026-12-19

- Additive: `StackBrowserPage` takes `focusSession` (show that session first) and `canCreate` (false hides every way to start a session). Replaces ui-v0.5.967, whose package.json still said 0.5.966.

## [ui-v0.5.966] - 2026-12-16

- Fix: the trigger popover `heading` draws only while the list is open (0.5.965 showed it under a closed composer).

## [ui-v0.5.965] - 2026-12-16

- Additive: `ComposerMentions` passes `iconMap` and `fallbackIcon` to its list, and both it and `ComposerTriggerPopover` take `heading` (a small label above the list) and `width: "fill"` (spans the composer).

## [ui-v0.5.964] - 2026-12-16

- Additive: the thread find box stays pinned at the top while the transcript scrolls, shows "3 of 12" once there are matches, steps with Enter and Shift Enter, and `find.onClose` adds a Done button that Escape also presses.

## [ui-v0.5.963] - 2026-12-16

- Additive: `components.viewport.footerSpace: "none"` drops the reserve of the footer's height under the last message, for a bottom-anchored thread whose tall footer (cards pinned above the composer) otherwise showed a blank band above the cards. Default `"measured"` is unchanged.

## [ui-v0.5.962] - 2026-12-16

- `QuestionFlow` with one question no longer shows "1 of 1" or the progress bar. Additive: `layout="inline"` draws the compact ask for above a composer (the asker with a dot, a short title, the options side by side as numbered tiles), and `OptionList` takes `layout="row"` for those tiles.

## [ui-v0.5.961] - 2026-12-16

- Additive: the `git-branch` icon. `SectionSidebar` takes `height="fill"` with `standalone`, so a column inside a fixed-height page frame is as tall as its row instead of one viewport (the page no longer scrolls under the header).

## [ui-v0.5.960] - 2026-12-16

- Additive: `composerModes.footerAlign: "split"` draws one row across the composer's width under it (`ComposerFooterStart` at the left; the new `ComposerFooterLead`, the level, the mode and `ComposerFooterEnd` at the right) and moves the notice above the composer. A single level or mode shows as plain words. `ComposerModeData.tone: "risky"` draws the quiet mode pill in the attention colour.

## [ui-v0.5.959] - 2026-12-16

- Additive: `MessageQueue` takes `cancelLabel` (words on the cancel button, such as "Take back") and `width="fill"` (spans the column above a composer). Without them it is unchanged.

## [ui-v0.5.958] - 2026-12-16

- Additive: `ApprovalCard` and `QuestionFlow` take `width="fill"`, which spans the column (for a request pinned above a composer); the default `"card"` keeps today's small card.

## [ui-v0.5.957] - 2026-12-16

- `FolderPicker` compact: only a list longer than six rows scrolls, so a short one shows no stray scrollbar.

## [ui-v0.5.956] - 2026-12-16

- Additive: the Thread takes `ComposerFooterStart` (first in the footer row) and `composerModes.footerAlign: "center"`, which draws the footer as one centred quiet line joined by dots and puts the notice whole on its own line above it. `FolderPicker` takes `density="compact"` for a popover, and `onCreate` is optional (no New folder button without it).

## [ui-v0.5.955] - 2026-12-16

- `TerminalView`: a live terminal element over a `TerminalLink`. Replaces `ui-v0.5.954`, which was tagged without a version bump (its package.json still said 0.5.953, so pin checks refused it).

## [ui-v0.5.953] - 2026-12-16

- Kit batch 3, additive: `ReadAloud` gains `variant="sentences"` with previous, next, pause, stop and a counter; the Thread takes a `find` box that counts and marks every hit and an `earlier` "Show earlier messages" control.

## [ui-v0.5.952] - 2026-12-16

- Kit batch 2, all additive: `QuestionFlow` and `OptionList` take `numbered` (keys 1 to 9), `suggested` options drawn "[name] suggests" and `askedBy`; `QuestionFlow` takes `collapsed`; `ApprovalCard` takes `detail`, `scopes`, `onDecide` and `numbered`; `MessageQueue` takes `onSendNow`.

## [ui-v0.5.951] - 2026-12-16

- Version bump only, replacing `ui-v0.5.950`, which was tagged without one (its package.json still said 0.5.949, so pin checks refused it). Carries kit batch 1: `toolGroupLabel(group, parts)`, named tools kept outside the group, composer mode help and footer facts, and `ChangedFiles`.

## [ui-v0.5.949] - 2026-12-06

- Player `loading` (mini): the title block is the expand button again, disabled but not dimmed (`disabled:opacity-100`), so the loading bar has exactly the playing bar's height and the art and title keep full strength. Replaces the plain title block of 0.5.948.

## [ui-v0.5.948] - 2026-12-06

- Player `loading` (mini): the title block is drawn plain, not as the expand button, so the art and title keep full strength like the playing bar; the close control is disabled too, and the disabled play button is dimmed (`aria-disabled`, `opacity-50`) like the other disabled controls.

## [ui-v0.5.947] - 2026-12-06

- Player: the `mini` layout takes an additive `loading` prop (use it with `placement="dock"`). It draws the same bar with the art, title and subtitle, disables the play, previous, next and expand controls, and swaps the hairline for an indeterminate progress line (`role="progressbar"`, labeled by `copy.loading`) that sweeps across the bottom edge and stays still and full width under `prefers-reduced-motion`. `src` is now optional so a host can draw the bar before it has an address; the host's own `actionsSlot` controls are the host's to disable. New copy key `loading` (reuses the existing "Loading" string).

## [ui-v0.5.946] - 2026-12-06

- Equalizer: `bandsHz` is optional and defaults to the new export `EQ_ISO_BANDS_HZ` (31 Hz to 16 kHz, ten bands); optional `preampDb` and `onPreampChange` add a horizontal preamp slider (same range as the bands, shown only when `onPreampChange` is given). Additive: every existing call renders as before. The studio and Home's player render this one Equalizer.

## [ui-v0.5.945] - 2026-12-05

- MediaShelf heading: the default and the `section` styles both use the section type token (`text-section font-semibold`), the same heading as the All apps and Settings pages (was 18 px bold).

## [ui-v0.5.943] - 2026-12-05

- Fix: the route and page skeletons never appeared. Their `route-skeleton-in` keyframes sat inside `@theme`, where Tailwind drops a keyframe no `animate-*` utility names, so the skeleton stayed at opacity 0. The keyframes are top level now.

## [ui-v0.5.942] - 2026-12-05

- `--radius-md` is the card radius in the generated look blocks too (the edit in tokens.css was overwritten by `gen:looks`; the source is scripts/gen-looks.ts), so the small Button draws 12 px.

## [ui-v0.5.941] - 2026-12-05

- ToggleGroup (the `ui/toggle-group` primitive) is at least 48 px tall, like the dashboard one, so a settings segmented control meets the touch floor.

## [ui-v0.5.940] - 2026-12-05

- Touch floors in px, immune to the phone density multiplier: the Switch hit layer reaches 48 px (`after:-inset-y-[15px]` / `[16px]`), the ToggleGroup root is at least 48 px tall, and the thread list header and row icon buttons keep a 24 px box (`min-h-[24px] min-w-[24px]`).

## [ui-v0.5.939] - 2026-12-05

- The Tailwind theme `--radius-md` is the card radius (the 0.5.933 change edited the wrong line), so the small Button draws 12 px.

## [ui-v0.5.938] - 2026-12-05

- Settings page title and section headings use the section type token (`text-section font-semibold`), the same as the All apps heading.
- The theme `--radius-md` is the card radius in the Tailwind theme block too (the small Button still drew 10 px).
- Touch Chip keeps a 44 px painted box under the phone density multiplier (`min-h-[44px]`).
- Text fields: the 48 px floor selector no longer sits in `:where()` (zero specificity), so `min-h-10` cannot beat it.

## [ui-v0.5.937] - 2026-12-05

- StatusCard `bytes.decimal`: count the byte line in 1000s (972.7 MB of 19.4 GB) for a card whose title quotes a download size the way a store does; the default stays in 1024s.

## [ui-v0.5.936] - 2026-12-05

- Text fields keep their 48 px floor again: the rule sat in the base layer, where a utility such as `min-h-10` (the chat composer) beat it and drew the field 44 px tall. It is unlayered now; it sets no position, so the Studio handles stay untouched.

## [ui-v0.5.935] - 2026-12-05

- PromptBar `stickySubmit`: the fixed Make button is not drawn while the bar's own submit is disabled (an empty prompt has nothing to make); it was a grey pill over the page text.

## [ui-v0.5.934] - 2026-12-05

- PromptBar `stickySubmit`: watches its own wrapper instead of the form inside it, so the fixed Make button also works when the form appears after its choices load (it never showed in Create).

## [ui-v0.5.933] - 2026-12-05

- The Tailwind theme `--radius-md` (and the dashboard theme copy) is the card radius, so `rounded-md` and the small Button draw 12 px, not 10 px.

## [ui-v0.5.932] - 2026-12-05

- PromptBar: optional `stickySubmit` (default off). On a phone it adds a fixed Make button above the bottom navigation while the bar has scrolled out of view; it mirrors the bar's submit label and disabled state and presses its form. Chat and other hosts are unchanged.

## [ui-v0.5.931] - 2026-12-05

- Radii stay on the 0/2/4/8/12/16/20/24 scale: the extra-small Button and icon Button cap at 12 px (was 10 px), the soft media card is 16 px (was 18 px) and the compact media radius is 12 px (was 10 px).

## [ui-v0.5.930] - 2026-12-05

- MediaCarousel: scroll padding matches the row padding (`scroll-px-4`, `lg:scroll-px-6`), so a snapped row rests with its first tile at the heading edge instead of flush against the screen edge.

## [ui-v0.5.929] - 2026-12-05

- StudioNodeView: the editor Shortcuts button fires the window event `maipai:open-shortcuts`, so a package page can open the host shortcut sheet.

## [ui-v0.5.928] - 2026-12-05

- Button: the `icon` size keeps its painted box at 44 px or more (`min-h-[44px] min-w-[44px]`); under the phone density multiplier (0.9) `size-12` was 43.2 px.

## [ui-v0.5.927] - 2026-12-05

- StudioNodeView: the Shortcuts button fires maipai:open-shortcuts.
- `--radius-md` equals the card radius (12 px) in the base and the PRO look, so controls no longer draw 10 px corners.

## [ui-v0.5.926] - 2026-12-05

- TrackStudio: J, K and L work as transport keys (J back ten seconds, K play or pause, L forward ten seconds).

## [ui-v0.5.925] - 2026-12-05

- Cover: a picture that fails to load falls back to the seeded cover (it showed a broken image). MediaCarousel: the native scrollbar is hidden. ShortcutSheet: its category row sets overflow-y-hidden (the scroll axis lint was failing).

## [ui-v0.5.924] - 2026-12-05

- The shared mono text style (feed group headings such as Today, 3 clips, small code and counts) is 12 px, so no rendered text is under 12 px.

## [ui-v0.5.923] - 2026-12-05

- No rendered text under 12 px in the shell: the sidebar group label, the rail labels and the profile badge count use 12 px.

## [ui-v0.5.922] - 2026-12-05

- PromptBar console: below lg the console renders through a portal into the page body, fixed above the phone nav with safe-area padding, so no page container can float it mid-screen.

## [ui-v0.5.921] - 2026-12-05

- Chip: `size="touch"`, a 44 px tall chip for phone rows (the default is 32 px and relies on the row gap).

## [ui-v0.5.920] - 2026-12-05

- Input: a `leading` icon now gets its start padding in the default shape too (it was only the pill), so a search field no longer draws its icon over the first letters.

## [ui-v0.5.919] - 2026-12-05

- MusicTrack: optional `errorActions` slot under the failure line for recovery buttons the host wires; `hint` now also shows on a finished card (it showed only while waiting).

## [ui-v0.5.918] - 2026-12-05

- PromptBar: optional `confirm` shows a dialog before long jobs with the chip values and the estimate; the console status line is a contained pill so it stays readable over page content.

## [ui-v0.5.917] - 2026-12-05

- PromptBar console: fixed above the phone nav on narrow screens (sticky from lg). Image editor: bottom padding for the phone nav. Picker: optional `hide_when_empty`. Billboard and MediaShelf: `loading` may be a boolean or a page-state path.

## [ui-v0.5.916] - 2026-12-05

- ImageEditor: optional `defaultTool` / `default_tool` opens a tool on load, `commentExamples` / `comment_examples` draws example chips in the comment box, the send button reads Make and the preview reads Keep, Try again, Undo; full-width on phones. Header search: optional `actions` and `onAction`, an Actions tab and greyed-out disabled actions with their reason.

## [ui-v0.5.915] - 2026-12-05

- PromptBar: below 640 px the chips sit in their own snapped, horizontally scrollable row under the prompt and the send button stays on the prompt row. ActivityPopover: solid surface so text over page content stays readable.

## [ui-v0.5.914] - 2026-12-05

- PhoneNav: --phone-nav-offset now includes the floating bar's own bottom gap and height, so the global mini player, ActionBar and PromptBar sit above it instead of 35 px into it.

## [ui-v0.5.913] - 2026-12-05

- FileGrid: optional `tileContextMenu` renders each tile inside the kit ContextMenu (pointer, long-press, context-menu key); absent keeps the old callback. ActivityPopover: optional `footerHref` and `footerLabel` footer link, also when idle. Sidebar status line uses 12px text.

## [ui-v0.5.912] - 2026-12-04

- Billboard: optional `fit` ("poster" shows the poster over a blurred copy), `dots` placement and `loading` skeleton. MediaShelf: optional `loading` skeleton and `title_position`. All default to the previous look.

## [ui-v0.5.911] - 2026-12-04

- VC14: FileGrid optionally forwards mouse, touch long-press, and keyboard context-menu requests and renders a caller-provided tile menu trigger.

## [ui-v0.5.910] - 2026-12-04

- VC10: Tour cards render spec step media with its descriptive alt text and support declarative Try it labels, in-app navigation and page state through an optional handler. Existing action callbacks remain supported.

## [ui-v0.5.909] - 2026-12-04

- VC13: Make the prompt console textarea fill the available width when inline, and place its full-width submit on a separate phone row.

## [ui-v0.5.908] - 2026-12-04

- VC3: Add planned, running and failed clip states, export filtering, and a generation console with retry and report hooks.

## [ui-v0.5.907] - 2026-12-04

- VC12: `prompt_bar` can opt into a structured brief route with an editable review sheet, question answers, and an explicit allowlist of page state keys to apply. The original writer path is unchanged when absent.

## [ui-v0.5.906] - 2026-12-04

- UC2: Add the floating prompt console placement, compact labeled chips and changed-value badge, with stacked dock fallback.

## [ui-v0.5.905] - 2026-12-04

- UC4: Show shot lists first for undrawn films, style pending and selected tiles, and add media stage pill bars.

## [ui-v0.5.904] - 2026-12-04

- VC11: Add a FileGrid tile render hook and configurable Toast push duration.

## [ui-v0.5.903] - 2026-12-04

- Fix TrackStudio imports for Home consumers and lint element aliases to keep dashboard-only paths out of kit elements.

## [ui-v0.5.902] - 2026-12-04

- VC2: Replace TrackStudio tiles with an icon toolbar, transport, phone tool dock and compact inspector; add duplicate and ripple delete tools and a compact CreationHeader chip.

## [ui-v0.5.901] - 2026-12-04

- VC7: Add disabled command explanations and about footers to the palette, plus a searchable, tabbed shortcut sheet.

## [ui-v0.5.900] - 2026-12-04

- UC3: Add an inline media shelf toolbar, fill grid rows, polish selected tiles and offer an optional trailing action tile.

## [ui-v0.5.899] - 2026-12-04

- VC1: Rework TrackStudio timeline geometry, lane controls, clip captions, trim handles, playhead, snap feedback and touch targets.

## [ui-v0.5.898] - 2026-12-04

- Restore the ActivityPopover public API and StatusCard activity rows while preserving VC5 run status features.

## [ui-v0.5.897] - 2026-12-03

- VC9: Settings sidebar groups now read Yours, Use, The home and Maintenance.

## [ui-v0.5.896] - 2026-12-03

- UC5: Give the floating phone nav an opaque surface and publish one height based offset for docked action and prompt bars.

## [ui-v0.5.895] - 2026-12-03

- Run status popover: task progress rows, optional computer meters, notices and two-step Stop confirmation; add the floating task card, neutral StatusCard tone and calm toast duration and action styling. Registered both task elements in the kit gallery and element plan.

## [ui-v0.5.894] - 2026-12-03

- VC8: Tour cards now show step pips, optional looping examples and a Try it action; switches add a comfortable large size.

## [ui-v0.5.893] - 2026-12-03

- VC4: Added context menus and platform-aware shortcut keys for pointer, keyboard and touch interactions.

## [ui-v0.5.892] - 2026-12-03

- `media_shelf` honors `fallback_art` and `art_seed_field` (spec 0.1.534): tiles with no thumbnail show a skeleton, then an id-seeded cover with no text, or a kind icon.

## [ui-v0.5.891] - 2026-12-03

- UC6: Added the `TabsList` `ink` variant with a measured sliding selection block for compact mode switches and feed section tabs.

## [ui-v0.5.890] - 2026-12-03

- `ActivityPopover`: optional status capsule trigger for running and blocked jobs, with a normalized progress ring (UC7; details in `UI-DECISIONS.md`).

## [ui-v0.5.889] - 2026-12-03

- VC6: `ErrorState` takes card, action, report, copy and folded-details props; `MediaShelf` collapses a malformed shelf response to an empty list and shows an inline Retry row when a shelf or region fails, so one bad shelf no longer crashes the page.

## [ui-v0.5.888] - 2026-12-03

- Every sideways-scrolling row now sets `overflow-y` (CSS turns `overflow-x: auto` into a two-axis scroller, so a row a pixel too tall scrolled up and down); `src/scrollAxisLints.test.ts` fails on a new one. `LyricsList` carries `data-slot="lyrics-list"` so a host can follow the playing line.

## [ui-v0.5.887] - 2026-12-03

- Studio polish tokens (VC0): shared Studio, danger and lane tokens in `tokens.css`, reused by the Studio wave components.

## [ui-v0.5.886] - 2026-12-03

- UI-SCALE-01: shared radius, control, type, motion, surface and interaction tokens; SplitView control width, rail header height and composer chip fills now read the scale.

## [ui-v0.5.885] - 2026-12-03

- `TrackStudio`: per-lane pan (`StudioLane.pan`, -1 to 1, plan carries it), a dB readout beside the level slider (double click resets), a Loop selection toggle with Start here / End here and From / To fields, and `onLaneDownload` for a per-lane download button. `Player`: `rateVariant="chips"` (speed popover with 0.75, 1, 1.25, 1.5 and Reset) and `size="full"` (the audio layout as a sheet with a close button, `queueSlot`, `lyricsSlot`, Escape closes).

## [ui-v0.5.884] - 2026-12-03

- New `Equalizer` element (vertical or horizontal bands, On switch, response curve, preset slot, no-wrap dB readouts) and `TrackStudio` now draws its EQ with it. New `AudioCompare` (A|B takes with a shared playhead and an actions slot). New `StepList` and a `bytes` line on `StatusCard`; `formatBytes` is exported. `GeneratedCover` gets `textless`; `SafeImage` gets `fallbackArt`, `artSeed` and `loadingSkeleton`, passed through `MediaShelf`.

## [ui-v0.5.883] - 2026-12-02

- `StackModelsPage`: the page-wide Drives section and the page-wide "Which feature goes first" list are gone (the feature sheet's Location tab and a new Settings tab hold them). Each feature sheet gains a Settings tab (its place in the priority order, plus the host's `featureSettings(feature)`) and a Tools tab drawn from the host's `featureTools(feature)` (absent when the host returns null). `StackDrives` is removed.

## [ui-v0.5.882] - 2026-12-02

- `StackNotificationsPage` (spec screen `notifications`) with `StackClient.notifications` and fake data: channels (add, test, pause, remove), the event switches and the sent log; `mode: "home"` hides the Sent tab and the bell inbox (NOTIFY-01)

## [ui-v0.5.879] - 2026-12-01

- `StackActivityPage` (spec screen `activity`) with `useStackActivity`, `StackClient.activity` and fake data: what the Stack is running and has waiting, with percent, time left and the reason for each wait, engines in memory, the computer's memory and heat, recent work and a link to Health. Pause and Stop use the job routes; a host may pass `readOnly`. Needs spec `stack-activity` (spec-v0.1.527).

## [ui-v0.5.878] - 2026-12-01

- `media_stage` waiting card: it spans the stage's full width (it was squeezed into a narrow column), the small-caps word is "Making now" or "Waiting", and the stage's phase and facts form the line.

## [ui-v0.5.877] - 2026-12-01

- `StatusCard` shows a `thumb` (with the share done on it, and the strip) while a job is making or waiting, not only when done. `media_stage` draws one `StatusCard` while its state is `waiting` (preview, status word from `eyebrow`, `title`, `subtitle`, strip, first `waiting_actions` button), so the hero matches the toast, bell and Activity page.

## [ui-v0.5.876] - 2026-12-01

- Stack browser page: when the Stack is waiting for a person it shows why, in one sentence ("This site wants you to prove you are a person" after a CAPTCHA). The session view carries an optional `reason`.
- Tests: a ResizeObserver is put back after any file that removed it (wide batches failed the chat-model tests).

## [ui-v0.5.875] - 2026-12-01

- `prompt_bar` panel: the prompt box (and the error above it) stays at the top of the panel and Reset and Generate stay at the foot; only the rows between them scroll when they do not fit.

## [ui-v0.5.873] - 2026-12-01

- `split_view` `scroll: "panes"`: the main column never scrolls sideways (a few pixels of overflow drew a horizontal scrollbar over the feed).

## [ui-v0.5.872] - 2026-12-01

- `split_view` (main and aside form) takes `scroll: "panes"`: side by side at `lg` and up the form is as tall as the screen and the main column and the aside each scroll inside themselves, so the page behind stays put and a prompt panel never scrolls away with the feed. Stacked it is unchanged. Default `page` is unchanged.

## [ui-v0.5.869] - 2026-12-01

- The Memory for AI card is about the graphics cards: one sentence ("Everything you switched on fits." or the first problem in plain words) and one row per card with its free memory and a thin bar. System memory, the "runs on" rows, the legend, the other problems and the unplug toggle sit behind "Details". The "24 GB of 38 GB across 3 places" total is gone (it added system memory to the cards, which a model cannot use together). The room kept for on-demand features is a soft tint, not stripes.

## [ui-v0.5.868] - 2026-12-01

- The hosted browser shows a Give back button after a person takes a session over from the assistant. It hands control back to the assistant and the Take over banner returns. A session the person started never shows it.

## [ui-v0.5.867] - 2026-12-01

- App rail: the expanded profile row shows the name (and subtitle) beside the avatar, truncated, inside the same menu trigger (`AppRail` marks its profile wrapper `data-expanded`; `RailProfileMenu` reads it). Collapsed stays avatar only; the avatar, badge and dot stay on the icon line and the accessible label is unchanged.

## [ui-v0.5.866] - 2026-12-01

- App rail: the expanded header wordmark reads "MaiPai Home" (new i18n id `ui.MaiPai Home`, replacing `ui.MaiPai`; still truncates, Back and Hide unmoved).

## [ui-v0.5.865] - 2026-12-01

- The AI and models page is calmer. The Memory for AI card shows one sentence and one thin bar; the per-card bars, "runs on" rows with their Change links and the colour legend sit behind "Details". Host extra sections (the admin's "Setup for this computer") move under "More" instead of filling the page.

## [ui-v0.5.864] - 2026-12-01

- App rail: the expanded rail shows "MaiPai" next to the logo (truncates, hidden while a drill-in context shows Back and its title; collapsed stays icon only). One centre line, measured in a real browser at standard and Large targets, collapsed and expanded: the header logo box is offset to the rows' icon line, Search drops its 1px transparent border, the expanded profile control keeps a 40px button (Large no longer pushes the avatar 18px right), and the count badge and status dot attach to a 32px avatar box instead of the larger button, so they only overlay.

## [ui-v0.5.863] - 2026-12-01

- Run on: `StackRunOnSelect` and `StackRunOnSection` in the feature panel's Location tab choose which kind of device a feature runs on (Automatic, Internal GPU, External GPU, Processor), with a warning dialog when a critical feature is pinned to the external card. The Memory for AI card lists where each feature runs, read-only, with "Set by you" and a "Change" link that opens that feature's Location tab (`StackModelsPage` deep link). Optional `StackClient.setRunOn`; the choice hides when the host has none. `StackFitAllocation` takes `onChangeRunOn`; `fakeFit` takes the choices.

## [ui-v0.5.862] - 2026-12-01

- A Download button on each feature card and at the top of the feature panel when the feature's model is not on disk (`StackDownloadButton`; `downloadTarget` picks the headline model, or the first-ranked one when none is chosen). It uses the same install call as the Models tab and tells the Downloads panel at once (`pokeDownloads`). Hidden when the feature is locked.

## [ui-v0.5.861] - 2026-11-30

- `StackDownloadsPage`, the Downloads screen (spec screen `downloads`): the panel under a title, with a sentence when nothing is downloading. `StackDownloads` and the page take `readOnly` (a host sentence; rows show, Pause and Stop are not drawn) for a person who may look but not stop.

## [ui-v0.5.860] - 2026-11-30

- Downloads: `StackDownloads` (a section on the AI and models page that shows each model or engine download with bytes done of total, speed, time left, Pause or Resume, and Stop) and `StackDownloadsChip` ("Downloading 2 of 3, 41%", for any page header). New optional `StackClient.downloads` (`list`, `pause`, `resume`, `stop`); the fake client takes `downloads` to seed rows. Pause keeps the part already downloaded; engine downloads show Stop only.

## [ui-v0.5.858] - 2026-11-30

- AI and models: a "Memory for AI" card above the features, shaped like the memory-in-use bar. One rounded bar per memory device (each graphics card, system memory), a coloured slice and a legend entry for every switched-on feature with its model and size, a hatched slice for room kept free for features that only run when asked, and "N GB free" at the end. Switching a feature on or off asks the Stack's fit solver again (preview only) and the bars move at once. A hover on a slice gives the model file, the context and working space, and whether the size was measured. A small link shows what stays if the external cards are unplugged.
- Recommended setup sheet: the body is now the same bars, one line for each model that would change, one line for downloads and one for licences, and the two buttons. The tier cards and long lists are gone.
- `StackClient.fitSolverPreview` takes `{ features }`; the fake client answers for any set of features.
## [ui-v0.5.857] - 2026-11-30

- The hosted browser has a full screen button next to the speaker. It puts the whole browser window full screen, sizes the hosted page to the screen and back to the pane on exit, and slides the toolbar away after three seconds without a mouse move (it returns when the pointer reaches the top edge). The button is hidden where the browser cannot do full screen. The "Click anywhere to hear sound" message is gone: sound unlocks silently on the first click or key press, and the speaker icon shows the state.

## [ui-v0.5.856] - 2026-11-30

- The Recommended setup sheet shows where memory goes: one bar per graphics card and for system memory, the models placed on each, a hatched block held for on-demand features, and what is free, with a totals line and a "If the external cards are removed" toggle. Each change row names its device ("on RTX 2070 Super, 6.4 of 7.2 GB"). It appears only when the host's client has the optional `fitSolverPreview` method (Stack route `POST /stack/v1/fit-solver/preview`).

## [ui-v0.5.855] - 2026-11-30

- Hosted browser copy and cut work in Safari and Chrome. The page's text arrives after the key press, by which time the browser had withdrawn permission to write the clipboard ("The text could not be copied"). The write now starts inside the key press with a promise the page's answer settles (`navigator.clipboard.write` with a `ClipboardItem`). If the browser still refuses, or has no promise-based write, a bar says "Your browser needs one more click to copy this text" with a Copy button that writes on the click. An empty selection does nothing and says nothing; a page that does not answer in 5 s says so. The text is held only in memory and never logged.

## [ui-v0.5.854] - 2026-11-30

- Hosted browser keys carry their modifiers. A key press goes out with `mods` (alt 1, ctrl 2, meta 4, shift 8), so Ctrl+A, Ctrl+Z, Shift+Arrow, Ctrl+Backspace and Home/End reach the page. On a Mac, Cmd becomes Ctrl for the same edit, Cmd+Left/Right become Home/End, Option+Arrow/Backspace move and delete by word, and Cmd+Backspace deletes to the line start (`browserKeys.ts`). Paste, copy and cut are unchanged.
- Typing is quicker. While a person controls the page (a key, click or paste in the last 2.5 s) the picture waits 40 ms (plus up to 30 ms of the buffer's own growth) instead of the whole playout delay; sound keeps its delay. The delay grows back by slowing the picture to 90%, never a pause. The first 5 s of a stream no longer widen the buffer (the capture starting is not jitter), which had held the delay near 550 ms for half a minute.
- `StackBrowserInput` key messages gain `mods`.

## [ui-v0.5.853] - 2026-11-30

- Hosted browser page recovers by itself. After the Stack reported the picture gone, a later `video restart` (or a picture) reopens the video, clears the "stopped" message and the Reconnect panel; a heartbeat alone no longer hides a message that is still true, so the page keeps the terminal message only while the browser stays gone. The covering message panel was also what stopped clicks reaching the page.
- A blank tab the person opens (Open a blank tab, the plus button, and a connection switch made while the person drives) is theirs at once; before, it started with the assistant in control and clicks were dropped until Take over.

## [ui-v0.5.852] - 2026-11-30

- `StackStoragePage` (STORAGE-USAGE-01): what is using the disks. One stacked bar per drive (models, styles, engines, Stack data, everything else, with sizes), a totals card of models against everything else, and models by feature. A drive that is unplugged says "Not connected". Reads `StackClient.storage.usage(refresh?)` (`GET /stack/v1/storage/usage`); hosts without it draw no such screen.

## [ui-v0.5.849] - 2026-11-30

- Hosted browser page: a clipboard bridge. Cmd or Ctrl+V sends the person's clipboard text into the focused field of the hosted page as one paste (read in the browser's own paste event, only while the person holds control, at most 16,000 characters, never read while the assistant drives); Cmd or Ctrl+C and X ask the page for its selection and write the answer to the person's clipboard. New `StackBrowserInput` kinds `paste`, `copy`, `cut` and stream event `clip`.
- Hosted browser address suggestions with no session yet pass the saved sign-in name being set up (`StackBrowserClient.suggest(id, text, profile?)`), so that sign-in's visited pages are listed before the common sites.

## [ui-v0.5.848] - 2026-11-30

- Studio `layout: "workspace"` on a phone: the preview, then the docked timeline, then the tool tiles and property tabs (they came before the timeline).

## [ui-v0.5.847] - 2026-11-30

- Hosted browser address suggestions also work on a blank new tab, before any session exists (`StackBrowserClient.suggest` takes a null session id and lists common sites). They only appeared once a page was open.

## [ui-v0.5.846] - 2026-11-30

- Studio node and `TrackStudio`: `layout: "workspace"` draws one editor screen (a compact bar with Back, Undo, Redo and an Export menu; the preview; a right panel of tool tiles and the property tabs; the timeline docked below with the transport). `on_back` sets the Back icon. Default stays the stacked page.
- Image editor node and `ImageEditor`: `layout: "workspace"` draws tool tiles with a one-line description in a right panel, a version strip under the picture, and one actions menu in the header on a phone. Default stays the toolbar.

## [ui-v0.5.845] - 2026-11-30

- Hosted browser address suggestions: the list is as wide as the address toolbar on a phone (it was 8 px wider).

## [ui-v0.5.844] - 2026-11-30

- Hosted browser address suggestions: the highlighted row is tinted with the primary token so the arrow-key choice is visible in dark and light.

## [ui-v0.5.843] - 2026-11-30

- Hosted browser page: sound is on by default (a browser that holds sound back until a click says so in a pill, and the first click or key press anywhere unlocks it; a person who muted stays muted). The speaker takes the ok colour when on and the warning colour when muted, from kit tokens.
- Hosted browser page: the address bar completes while typing, from the Stack's visited pages and common sites (`StackBrowserClient.suggest`, kit `Command` list with arrow keys, Enter and Escape). Hosts without `suggest` keep the plain bar.

## [ui-v0.5.842] - 2026-11-30

- `prompt_bar` node `writer` (and `PromptBar` prop `writer`): a "Write it for me" button under the box posts the words, chips, cast, length and previous shot to the page's target and puts the written paragraph in the box, marked "Written for you" with Undo and Write another. Pressing Make on an empty box writes first and makes nothing.

## [ui-v0.5.841] - 2026-11-30

- `StackHealthPage`: a cause that repeats the message is said once, and a long message (an engine's own error) is clamped to four lines with the full text on hover.

## [ui-v0.5.840] - 2026-11-30

- New `StackHealthPage` (NEEDS-ATTENTION-01): the Stack's needs-attention list, worst first (critical, error, warning) with a severity word, the plain message, the cause and the one fix; good-to-know items sit in a quiet list; Remind me tomorrow where the Stack allows it. Takes `StackClient.health` (`read`, `fix`, `snooze`) and an `onOpenScreen` for `open_screen` fixes. `healthCounts` and `healthLine` give the one status line ("1 critical, 1 to look at"). Fake client and tests included.

## [ui-v0.5.839] - 2026-11-30

- Hosted browser picture: a real jitter buffer. The playout delay grows to cover how late pictures and sound actually arrive (up to 700 ms, back down after 30 s of calm), pictures are shown in order one per paint and dropped only when 250 ms behind, and the page reports paint gap and delay. A 500 ms stall every 5 s now paints 30 pictures a second (was 24 with 187 dropped in 30 s).

## [ui-v0.5.838] - 2026-11-30

- `Player` (audio layout): new `statusSlot` prop and `MediaHost.playerStatus(item)` pin a small status to the player's top-end corner. Home uses it for the one-word ad-scan state.

## [ui-v0.5.837] - 2026-11-30

- `PromptBar` panel layout: a chip marked `icon_only` that sits inside a popover group now shows its name and value in the popover. Before, the popover held a bare icon button and looked empty.

## [ui-v0.5.836] - 2026-11-30

- Hosted browser viewer (BROWSER-19): one master clock (the audio context clock while sound plays), a hidden tab keeps decoding and repaints the newest picture on return, `video` restart and unavailable states handled, the JPEG path removed. Pairs with Stack's real-screen capture (one MPEG-TS stream, one clock).

## [ui-v0.5.835] - 2026-11-29

- Schema `media_shelf.search` adds an optional phone-friendly search field with case-insensitive client-side filtering and a plain “Nothing matches” result. Item actions add `share_with`, `choose`, and `download` declarations and dispatch.

## [ui-v0.5.834] - 2026-11-30

- New `StackOsUpdatesPage` (OS-UPDATES-01): pending operating system updates (with security count), restart-needed notice, Check now, Install with a confirm, and an optional confirmed Restart. Takes `StackClient.osUpdates` (`read`, `check`, `apply`, optional `reboot`). `osUpdatesLine` gives the one-line Overview summary. Fake client and tests included.

## [ui-v0.5.833] - 2026-11-30

- `StackNeedsToken` (mounted by `StackModelsPage`, so the Stack admin page and Home both get it): when a download is refused because the model is gated, a dialog asks for the Hugging Face access token, with a link to where one is made, "Save and download", and a note that it stays on this computer. New optional `StackClient.downloadToken` (`gated()`, `saveToken()`); a host without it shows nothing.

## [ui-v0.5.832] - 2026-11-30

- `StackHardwarePage`: `StackCare.unavailable` lists the providers that found nothing on this computer, each with its reason, so the page says plainly what can be monitored and what cannot (a Mac gives no temperature or fan readings without administrator rights).

## [ui-v0.5.831] - 2026-11-29

- Picker (select variant): the map-pin icon shows only when an option asks for the device's place; other pickers (Podcasts filters) show just their text.

## [ui-v0.5.830] - 2026-11-30

- New `StackHardwarePage` (HW-CARE-01): what this computer is (a laptop with an eGPU, say), every temperature and fan the Stack reads, alerts, and the few bounded controls it may change (hold with a lease, give back to automatic). Takes `StackClient.care` (`StackCareClient`: `read`, `history`, `set`, `revert`). Fake client and tests included.

## [ui-v0.5.829] - 2026-11-29

- Hosted browser (`StackBrowserPage`): the page can report what it saw. `StackBrowserClient.report?(sample)` receives a `StackBrowserTelemetry` (picture rate, arrival gap, lateness against the due time, drops, losses, key frame asks, draw cost, decoder queue, canvas and pane size, pixel ratio, visibility, connection kind: numbers and short words, never an address or page content) every 5 s while pictures arrive. A host without `report` sends nothing. `MediaStats.interval()` and `drawn()` feed it.

## [ui-v0.5.828] - 2026-11-29

- Hosted browser (`StackBrowserPage`): steadier picture and sound. While a key frame is awaited the page asks again every 500 ms (`KeyAsker`) instead of once; sound is scheduled `outputLatency` early so it is heard at its due time and re-aligns after a 30 ms drift (was 80); `MediaStats` counts arrival gaps, lateness against the due time, drops, losses and key frame requests and the page publishes them each second as `window.__maipaiBrowserStats`. Needs a Stack that stamps pictures and sound with real capture times (BROWSER-18).

## [ui-v0.5.826] - 2026-11-29

- Hosted browser (`StackBrowserPage`): sound and picture play on one clock. New `browserSync.ts`: `MediaClock` works out the Stack's clock from the smallest arrival delay lately and gives each frame a due time (capture time plus a shared delay: 60 ms, 160 ms while sound is on); video frames wait in a `VideoQueue` and the newest one that is due is drawn, older ones are dropped unseen; sound is placed on the audio clock at its due time (`AudioSchedule.placeAt`), back to back while near it, restarted after a drift of 80 ms, dropped when 150 ms late. `createBrowserAudioPlayer(clock?)` and `createBrowserVideoPlayer(draw, needKey, clock?)` take the shared clock.

## [ui-v0.5.825] - 2026-11-29

- New `StackSelfUpdate`: the Stack's own update card (installed, available, last checked, Update with a confirm, Go back, a rolled-back or failed run in plain words; it keeps reading through the restart). Takes an optional `StackClient.selfUpdate` (`read`, `check`, `apply`, `rollback`); the fake client gains `selfUpdate`.

## [ui-v0.5.824] - 2026-11-29

- New `StackAccountPage`: change the admin password (current, new, confirm; 8 characters minimum, as the Stack requires). Takes an optional `StackClient.account` (`changePassword(current, next)`); a host without it sees a plain line. The fake client gains `account`.

## [ui-v0.5.823] - 2026-11-29

- Hosted browser (`StackBrowserPage`): H.264 video instead of JPEG pictures where the browser can decode it (WebCodecs) and the Stack can encode it. The page asks with `{ t: "video", on: true }`, decodes marker-led frames (`decodeBrowserStreamMessage` returns `video_frame`), draws the newest decoded frame once per display refresh, and asks for a new key frame (`{ t: "keyframe" }`) when frames are lost. JPEG stays when either side cannot do video. New `browserVideo.ts`; `StackBrowserStreamEvent` and `StackBrowserInput` gain the video kinds.

## [ui-v0.5.827] - 2026-11-29

- Audio player: no "Resuming from" line under the controls (it appeared late and shifted the page); the scrubber already shows the resumed place. The video player keeps its line.

## [ui-v0.5.821] - 2026-11-29

- `prompt_bar` adds the panel layout contract, model and tile choices, settings sliders and rows, reference grids, numeric shuffle fields, status, Reset, menu and shortcut footer props. Existing layouts keep their defaults.

## [ui-v0.5.820] - 2026-11-29

- Player details, Transcript tab: when there is no transcript the host can say how to get one. An item's `transcript_empty` text shows in its place, with a button (`transcript_empty_action`) that calls the host's mark tap (`transcript_empty_mark`, default `ads`). A search with no match still says nothing matches.

## [ui-v0.5.819] - 2026-11-29

- Phone Now Playing: the cover is smaller and fades into the page on every side (no overlap with the title); the meta line takes a right-aligned `meta_end` (an episode's number); the host's title action sits at the right end of the tool row; the edit control is an icon in the audio player; the seek buttons are larger; the volume slider is not drawn where a page cannot set the volume (iPhone, iPad); the seek and volume sliders let the page scroll on a vertical drag; the floating menu circle is hidden under a page's own Back button.

## [ui-v0.5.818] - 2026-11-29

- Phone Now Playing (audio with a cover): the cover runs the full width at the top and fades into the background; the title is larger; a host can show a `meta_line` field under the title in place of the subtitle and a control at the end of the title row (`MediaHost.detailsTitleAction`); the seek buttons, tool buttons and status marks are bigger touch targets (`EpisodeMarks` takes `large`). Player details: a `description_more` field is kept behind a More button.

## [ui-v0.5.817] - 2026-11-29

- Player details: the whole description shows (no clamp, no Show more) and the chapters list under it; the facts line wraps instead of cutting off; a host can draw a control at the end of the title row (`MediaHost.detailsTitleAction`). On a phone the Now Playing cover is smaller (30% of the screen height) and the page keeps more room under the controls, so the tool row clears the phone bar.

## [ui-v0.5.815] - 2026-11-29

- Episode row marks: the icon of a busy mark (the broom while a scan runs) also pulses, so a started scan is seen at once.

## [ui-v0.5.813] - 2026-11-29

- Hosted browser page: a download under 1 MB shows its size in KB, not "0.0 MB".

## [ui-v0.5.812] - 2026-11-29

- Hosted browser page: a "Saved sign-in" name (with chips to reuse or forget one) and a "Keep downloads" checkbox before a session starts, and a downloads list under the page with a Save button that works only while a person has control (BROWSER-05, BROWSER-07). New optional `StackBrowserClient.profiles`, `deleteProfile`, `downloads` and `saveDownload`, and `downloads` and `profile` on a session; the fake client carries them. A host without them shows neither control.

## [ui-v0.5.811] - 2026-11-29

- `StackConnectionsPage` no longer draws its own title and sentence; the host's shell supplies them (it showed twice in the Stack admin page).

## [ui-v0.5.810] - 2026-11-29

- New `StackConnectionsPage` (paired Homes, MCP servers, network routes, and host extra sections) and `StackNetworkRoutes` (proxy routes, rules, dry run), over new optional `StackClient.connections` and `StackClient.egress`; the fake client carries both. The route login is write-only.

## [ui-v0.5.804] - 2026-11-29

- Hosted browser page: the start page fits its frame (taller frame, content centred and scrollable), so nothing is cut off on a phone.

## [ui-v0.5.803] - 2026-11-29

- Hosted browser page: the empty state is no longer a big sentence with a button. The browser frame (tab, address bar, page area) always shows, with a short start page that says what the browser is for. Type an address in the bar to start a session and open it; "Open a blank tab" starts one without an address.

## [ui-v0.5.795] - 2026-11-29

- Player (audio): a row field `subtitle_href` turns the subtitle (a podcast episode's show) into a link that navigates there.

## [ui-v0.5.794] - 2026-11-29

- Player details: the About and Transcript tabs are underlined tabs, not pill buttons.

## [ui-v0.5.793] - 2026-11-29

- Player details: the notes and the transcript share one area on two tabs (About, Transcript), instead of a Transcript button that opens a window.
- Episode row: a part-played episode's pill is tinted with the accent colour, so it stands out from episodes not started.

## [ui-v0.5.792] - 2026-11-29

- An app's own search box (`scope`) lists its groups exactly as the caller ranked them, with no separate "Top hit" row pulled out of the first group.

## [ui-v0.5.791] - 2026-11-29

- Episode row: a part-played episode's pill says how much is left ("42m left") over a thicker progress bar; a status mark's badge may be text (a "?"); the progress ring eases between reports instead of jumping.

## [ui-v0.5.790] - 2026-11-29

- Browser page: when the agent's action is held for approval, the page shows it in plain words with Approve and Refuse.

## [ui-v0.5.789] - 2026-11-29

- Browser page: the controls wrap on a phone instead of running off the side.

## [ui-v0.5.788] - 2026-11-29

- Stack: the Browser page (`StackBrowserPage`) and an optional `browser` client on `StackClient`: watch the Stack's hosted browser, take over to sign in or click, give it back to the agent, close the session.

## [ui-v0.5.787] - 2026-11-28

- Audio player: a long title wraps to two lines (three on a wide screen) instead of being cut off with an ellipsis.

## [ui-v0.5.786] - 2026-11-28

- Audio player on a wide screen: the cover sits at the start of its column instead of floating in the middle.

## [ui-v0.5.785] - 2026-11-28

- Audio player with `details_placement: side` on a wide screen: the whole page takes the cover art's colour as a soft wash, and the title is shown once (in the details column), not twice.

## [ui-v0.5.784] - 2026-11-28

- `episode_list` `paging`: the list asks for a page at a time, sends the last row's position back, and loads the next page as the end nears the screen (`useListBinding`). Lists without `paging` are unchanged.

## [ui-v0.5.783] - 2026-11-28

- Phone Now Playing: the audio Player marks `<html data-immersive-player>` while the immersive look is up, and the kit stylesheet hides the app header and section tabs and drops the page padding then (it was a Home stylesheet rule).

## [ui-v0.5.782] - 2026-11-28

- Episode rows skip drawing while off screen (`content-visibility`), so a show with hundreds of episodes lists them all and still scrolls smoothly.

## [ui-v0.5.781] - 2026-11-28

- Shelf rows scroll sideways only: they no longer move up and down under a finger or trackpad.
- `search` node: `autofocus` puts the cursor in the field when the page opens.

## [ui-v0.5.780] - 2026-11-28

- Phone Now Playing: the cover is a whole square (no cropped top), centred under room for a Back button; the wash fills the screen down to the bottom edge (room kept for the phone nav).

## [ui-v0.5.779] - 2026-11-28

- Audio `player` node: `details_placement: "side"` puts the description, chapters and transcript in a column beside the player on wide screens (the cover is left-aligned over the controls); the phone layout is unchanged.
- Status marks: `progress` (0 to 100) on a busy mark draws a progress ring instead of the endless spin.
- Shelf rows no longer draw a horizontal scrollbar (they still scroll by touch, wheel, trackpad and keyboard).

## [ui-v0.5.778] - 2026-11-28

- `MediaHost.markTap` handles a tap on a status mark (episode rows and the audio player's tool row), so the host can open its own details sheet; the player's marks become buttons when it is present.

## [ui-v0.5.777] - 2026-11-28

- Icon `broom` (clean-up, used for the ad status mark).

## [ui-v0.5.776] - 2026-11-28

- Phone immersive Now Playing: tighter gaps and a 40%-height art so the title, scrubber, transport, volume and tool row all fit on one screen.

## [ui-v0.5.775] - 2026-11-28

- Audio `Player`: `marks` (node `marks_field`) draws the status marks at the start of the tool row. Phone immersive Now Playing: the full-bleed art is 46% of the screen height (was 36%) now that the app header can step aside.

## [ui-v0.5.774] - 2026-11-28

- Episode row status marks sit on the play button's line (end side) instead of the meta line, so a phone keeps the whole date.

## [ui-v0.5.773] - 2026-11-28

- `episode_list` status marks: `item_marks_field` (rows hold `[{ id, icon, label, tone, badge?, busy? }]`) draws a strip of small icons at the end of the meta line (tone `muted`, `warn`, `ok`, `accent`; a count badge; a busy ring), and `on_mark` maps a mark id to the action its tap runs. Colours come from `--status-warn` and `--status-ok`.

## [ui-v0.5.772] - 2026-11-28

- Phone Now Playing: the full-width art is capped at 36% of the screen height (cropped, still fading) so the scrubber and play controls are visible without scrolling.

## [ui-v0.5.771] - 2026-11-28

- The phone Now Playing wash fades out at its bottom edge instead of ending in a hard line above the details.

## [ui-v0.5.770] - 2026-11-28

- Phone Now Playing (audio `Player`): once the art's colour is read, the art runs full width at the top and fades into a wash that covers the whole screen (the art's tone at the top, deeper at the bottom), with light text, and the volume slider is a full-width row above the tool buttons. `ArtGradient` `immersive`. Wider screens are unchanged.

## [ui-v0.5.769] - 2026-11-28

- `SafeImage` `initialOnly`: with a `tintSeed`, a missing picture is the tinted tile with the name's first letter (no generated cover). `EpisodeRow` uses it, so episodes without art look calm.

## [ui-v0.5.768] - 2026-11-28

- `episode_list` rows follow the host's playback: the Play pill of the playing episode shows Pause and pausing works (`EpisodeRow` `playing`, `onPause`).

## [ui-v0.5.767] - 2026-11-28

- Add optional `episode_list.group_field` headings when adjacent rows change grouping value; empty values are skipped.

## [ui-v0.5.766] - 2026-11-28

- Fix: clicking anywhere on an `EpisodeRow` (art, title, summary, blank space) now opens the episode; the content layer sat above the row's click target and swallowed the click. The Play pill and the menu still work on their own.

## [ui-v0.5.765] - 2026-11-28

- Fix: an `episode_list` with no rows now draws its `empty_state` (it drew nothing when an empty state was declared).

## [ui-v0.5.764] - 2026-11-28

- Add `EpisodeRow` and the bound `episode_list` UI schema node for podcast episode feeds, including playback progress, menus, empty state, and Adult Lock handling.

## [ui-v0.5.763] - 2026-11-27

- Fix: `SplitView` main and aside now switch to side-by-side based on the available container width, keeping the main column at least 520 px wide.

## [ui-v0.5.762] - 2026-11-28

- The Player node also reads `skip_ranges` and `skip_bar` when the bound package data is one row object (not only a list of rows), which is what the Podcasts `item` data call returns.

## [ui-v0.5.761] - 2026-11-28

- Player `skip_ranges` and `skip_bar` bindings can read fields from the bound row, while direct lists and objects keep working.

## [ui-v0.5.760] - 2026-11-28

- Version alignment: the skip-range Player (`skipRanges`, `onRangeSelect`, overlay slots, skipped-time display), the Player node's `skip_ranges`, `skip_bar` and `skip_actions` mapping, and the action-reply directives (seek, play once, announce, refresh) are all in this version. The tags ui-v0.5.757, ui-v0.5.758 and ui-v0.5.759 were cut before this version number matched; use ui-v0.5.760.

## [ui-v0.5.757] - 2026-11-27

- Apply optional Player directives from action replies: seek, play through a boundary once, announce, and refresh.

## [ui-v0.5.740] - 2026-11-22

- Fix: on a device with no hover (a phone or tablet) the "..." menu of every project row and chat row in the thread list is visible, and the row title leaves room for it; before, it showed only on hover or for the open chat.

## [ui-v0.5.739] - 2026-11-22

- Add: `projects.defaultOpen` on the thread list; each project row starts open when true. Default false, so nothing changes for current callers.
- Change: the Projects section lists eight projects, then a Show more row that expands the rest inline (Show less folds it); See all projects still follows.

## [ui-v0.5.738] - 2026-11-22

- Add: kit tokens for the thread list project rows (`--aui-thread-list-project-chevron-display`, `-project-items-indent`, `-project-note-padding-x`, `-project-note-font-size`, `-project-show-more-height`, `-project-show-more-font-size`), the group labels (`-group-label-pt`, `-group-label-first-pt`, `-group-label-pb`, `-group-label-font-size`) and the reply action bar (`--aui-assistant-action-bar-min-height`). Defaults equal the old look.

## [ui-v0.5.737] - 2026-11-22

- Change: the Projects heading in the thread list has a chevron that collapses and reopens the section (the plus stays), and a project lists five chats before Show more instead of six.

## [ui-v0.5.736] - 2026-11-22

- Fix: in the composer footer row the notice shrinks (and truncates) before the mode, level and footer end wrap, so a phone keeps them on one line.

## [ui-v0.5.735] - 2026-11-22

- Fix: the quiet (footer) mode list is as wide as its longest label and uses normal text size, so a long label no longer wraps.

## [ui-v0.5.734] - 2026-11-22

- Add: `Thread` `composerModes.placement: "footer"` moves the mode pill and the Quality chip out of the composer into a quiet, right-aligned row below it (small muted words, no fill, no icons), with `ComposerNotice` at its left and the new `ComposerFooterEnd` slot at its right. `ComposerModePill` takes `quiet`; `ComposerChips` takes `quiet`; `ComposerChipPopover` has a `quiet` variant. Default placement is unchanged.

## [ui-v0.5.733] - 2026-11-22

- Fix: the compact composer text lines up with its controls. The text field is `display: block` (an inline textarea left a 5 px descender gap under it, so the placeholder and typed text sat 5 px above the centre line of the Add, mode, level and send buttons).

## [ui-v0.5.732] - 2026-11-22

- Fix: header rows line up. The right pane header is 56 px (`h-14`) like the chat header, and a compact section sidebar title sits on the same centre line (`pt-3.5`), so the three headers of a page with a sidebar, a thread and a right pane no longer sit 2 to 4 px apart.

## [ui-v0.5.731] - 2026-11-22

- Fix: the 0.5.730 fix missed focusable groups. A roving-focus group (the toggle group behind the Add voice filters) is `tabindex=0` too, and its layer still covered the buttons inside it. The touch floor now skips any `tabindex` element that holds buttons, links, inputs or other controls.

## [ui-v0.5.730] - 2026-11-22

- Fix: buttons inside a tab panel, a dialog or a region did nothing (the Add voice window, any tabbed page). The 48 px touch floor gave every `tabindex` element an invisible full-size layer, and a Radix tab panel is `tabindex=0`, so its layer sat on top of its own buttons and swallowed the clicks. Focusable containers (`role` tabpanel, dialog, alertdialog, region) no longer get the layer.

## [ui-v0.5.729] - 2026-11-22

- `Thread` `composerDensity: "compact"` now also works with `composerModes`. Before, a Thread with modes dropped compact and drew the large unified panel (about 170 px for an empty composer), so the Code app's composer took a third of the screen. Now compact wins: Add, the modes' chips (the Quality chip) or the mode pill, the text and Send share one slim row (about 62 px) that grows with the text, then moves the controls to a bottom bar. The unified panel stays the default when density is not set, so chat and Create are unchanged. On a phone a composer with a mode pill puts the text on its own row. Chips keep their own width with the common control height; the compact text field no longer shows scrollbars for a long placeholder.

## [ui-v0.5.728] - 2026-11-21

- The shared AI and models page (STACK-MODELS-PAGE-01): `StackModelsPage` in `src/stack/`, with `useStackChoices`, the `StackClient` interface (`StackClientError`), a fake in-memory client for tests and screenshots, and host slots `extraSections`, `lockedItems` and `onNavigate`. One card per feature, search over name, id, repository, family, version, precision, licence, engine and description, a details sheet per feature, recommended setup (preview first), free up space, add a chat model, order and priority. Needs `@maipai/spec` 0.1.478 (`stack/ts/stack-choices`). See `docs/stack-models-page.md`. Additive; nothing existing changes.

## [ui-v0.5.727] - 2026-11-21

- Code app parts (CODE-KIT-01): `FileTree` takes `selectedPath`, `onSelect` (click, Enter, Space) and `live` (every node, no reveal animation); `CodeDiff` and `ReviewableDiff` take `onLineComment(path, line)`, `compareLabel` and `commentLabel`; `TerminalBlock` takes `streaming` and `followTail`; new `CodeView` (read-only file view with line numbers and a `streaming` flag). Without the new props the output is unchanged.

## [ui-v0.5.726] - 2026-11-20

- `StoryboardPlayer`: while no shot has a picture or a clip the stage is one 4 rem line (icon and "No picture yet"), not a 16:9 box. `ActionBar` on a phone with a secondary button is one compact row: the buttons side by side, the estimate and note lines kept for assistive tech only, so the bar no longer covers the player (VIDEO-KIT-01).

## [ui-v0.5.725] - 2026-11-20

- `StoryboardPlayer` empty state is a 16:9 card (the stage's own shape), so an empty film page does not jump when shots arrive (VIDEO-KIT-01).

## [ui-v0.5.724] - 2026-11-20

- A vertical `media_shelf` row keeps its `row_actions` words visible under the PRO look (outline pills with their label, for example Keep, Skip, Make again); rails and grids keep the icon-only ghost buttons (VIDEO-KIT-01).

## [ui-v0.5.723] - 2026-11-20

- `ResultFeed`: a `cancelled` entry is one compact line (its words and "Stopped. Nothing was kept."), no player card, in every look. `MediaShelf` density `compact`: rail tiles 140 px wide (sm and up keep their share), grid 3 columns on a phone, 4 from sm, 6 from lg. The reference slot row of the Create and chat composers wraps instead of scrolling, so no slot is cut mid-word (VIDEO-KIT-01).

## [ui-v0.5.722] - 2026-11-20

- `prompt_bar` reference slots take kind `prop` (Box icon, asks the host for a prop); `place` and `prop` slots honor `max` (VIDEO-KIT-01).

## [ui-v0.5.721] - 2026-11-20

- The `media_stage` block takes `hide_when_empty`: an answered empty list renders nothing; loading still draws the stage (VIDEO-KIT-01).

## [ui-v0.5.720] - 2026-11-20

- `MediaStage` takes `waitingActions` and the `media_stage` block takes `waiting_actions` (at most 2 buttons): drawn under the progress strip while the stage state is `waiting`, for example Stop (VIDEO-KIT-01).

## [ui-v0.5.719] - 2026-11-20

- `prompt_bar` submit arguments fall back to page state: a `{name}` in `submit.call.args` that the bar does not own (not its prompt, a field, a chip, a reference, the tier, the mode or a suggestion) is read from page state when it is set, so a rename page reached by `navigate {to, state: {id}}` posts the id instead of the literal "{id}" (the 404 on Video Templates and Elements rename). The bar's own names never fall back, so a hidden field's old value is still not sent (VIDEO-KIT-01).

## [ui-v0.5.718] - 2026-11-20

- `TrackStudio` on a phone (VF-EDIT-01 fix): the sticky export bar is one compact row, about 60 px (the primary export button plus the secondary as an icon button, the hint moved to a screen-reader line and the bar's tooltip), and the transport bar is in flow under the preview instead of sticking over the video, for video and audio alike (VIDEO-KIT-01).

## [ui-v0.5.717] - 2026-11-20

- Submenus on a phone (VF-EDIT-04 fix): the kit's `DropdownMenuSub` is an inline accordion below 640 px (the fly-out opened beside its parent, off the left edge and taller than the screen, so nothing showed by touch). The trigger toggles on tap, Enter or Space, ArrowRight opens and ArrowLeft closes, `aria-expanded` follows, and the group's items sit indented right under it inside the same menu, each at 48 px. From 640 px up it stays a fly-out. This covers every grouped menu: the clip row's More menu, the overlay pills' More pill and the media tile menu. The duplicate arrow on grouped triggers in the clip menu is gone (the trigger draws its own chevron). Opened in a browser: at 375 touch the four items are visible at left 63, 48 px apart; at 1280 the fly-out is visible (VIDEO-KIT-01).

## [ui-v0.5.716] - 2026-11-20

- `TrackStudio` (VF-EDIT-01, spec 0.1.464): trim handles are a visible grip, at least 40 px tall and 12 px wide (16 px on a phone) with three grip dots and a 48 px hit layer from the shared floor formula; fit-to-film zoom uses the film length (at least about 2 s) so a 3 s clip fills the ruler, user zoom still overrides; new `exportPlacement` (`top` | `auto` | `bottom`, `studio.export_placement`): the export actions as a sticky bar above the phone's bottom bar, and on a phone the order is preview, transport in flow, tracks, panels.

## [ui-v0.5.715] - 2026-11-20

- `result_feed` actions with a `group` (spec 0.1.463): the clip row's More menu shows each group as one submenu item (ArrowRight opens, Escape closes) holding its actions with their icons, disabled reasons and `starts`; with `overlay_actions` the grouped ones are never pills and open from one "More" pill. `VideoPlayer` `actionItems` take `group` too. Ungrouped actions are unchanged (VIDEO-KIT-01, VF-EDIT-04).

## [ui-v0.5.714] - 2026-11-20

- `MediaShelf` rail and grid tiles take `renderMenu` and `hasMenu`: a small "⋮" overflow button at the tile's top corner (48 px hit layer, Tab stop, Enter or Space opens, arrows move, Escape closes and returns focus, pressing it never opens the tile) opens the row's `row_actions` with words and icons from the kit menu; a tile with no visible action draws no button; vertical rows keep their pills. `media_shelf` nodes feed it from `row_actions` (`show_when_field` and `hide_when_field` honoured, same dispatch), and `group` nests actions under one submenu item (spec 0.1.461, VIDEO-KIT-01).

## [ui-v0.5.713] - 2026-11-20

- Pill tabs (the dashboard `TabsTrigger` in the pill variant, for example the Video app's section tabs) get a `::before` hit layer to 48 px: after the layer fix their only pseudo-element was the 1.8 px active underline, so they measured 44 px with no hit area. `media_stage` refetches with `poll_while` (spec 0.1.460); the polling loop is the shared `usePollWhile` hook (VIDEO-KIT-01).

## [ui-v0.5.712] - 2026-11-20

- FIX (regression from ui-v0.5.702, A11Y-DEBT-01): the touch-floor rules in `tokens.css` were plain CSS, and an unlayered rule beats every layered Tailwind utility, so `position: relative` forced on every focusable element overrode `.absolute` (the Studio's trim handles and playhead could not be dragged, the Play button on a clip card and the phone menu button sat in the wrong place) and the pseudo-element rule overrode every `after:` utility. Both rules, and the text-field minimum height, now live in `@layer base`, under the utilities, so a class such as `absolute`, `fixed`, `sticky` or `after:inset-0` wins. The 48 px hit areas stay. A test keeps the rules inside the layer. Any global CSS rule change must ship with a before and after layout comparison (VIDEO-KIT-01).

## [ui-v0.5.711] - 2026-11-20

- No sideways scroll on a phone from a media stage or an ambient glow: the schema page body clips horizontal overflow (a glow bleeds past the stage box, and the waiting and error stage keeps its drift inside), `AmbientGlow` clips its own blurred blobs, and the waiting and error stage clips only sideways so it still grows to fit its overlay. Measured at 375 px: scroller width equals its client width for idle, waiting and error (it was 5 px wider). Row actions and the subtitle wrap items are in ui 0.5.710; the package check for them is spec 0.1.457 (VIDEO-KIT-01).

## [ui-v0.5.710] - 2026-11-20

- `media_shelf` vertical rows: the subtitle wraps to three lines instead of one line with an ellipsis (compact rows keep one line). A test confirms row actions draw as labelled pills beside their icon (only the play action is icon-only) and that a non-vertical shelf draws none (spec 0.1.455, VIDEO-KIT-01).
- `SchemaPage`: the page body's bottom padding is the phone bar's inset (`--phone-nav-offset`, 0 from 640 px up) plus 1 rem, so the last item of a long page scrolls clear of the floating bottom bar (it ended 63 px under it at 360, 375 and 402 wide once the sections left the phone layout). A page with no bar keeps 1 rem as before; `floatingBar` keeps its fixed 6 rem (PHONE-07).

## [ui-v0.5.708] - 2026-11-20

- `Page`: the root is `flex-1 min-h-0` as well as `h-full`. Under a row in a flex column (a package app's section tabs on a phone) it was as tall as the whole column, so its scroller ended one row (about 69 px at 375 wide) below the screen and hid the last lines; it now takes only the room that is left. Parents that are not a flex column are unchanged (PHONE-07).

## [ui-v0.5.707] - 2026-11-20

- `JobProgress` shots: a running shot with no `etaSeconds` draws no time line at all (it said "Time left unknown"; the bar and percent stay). A shot with a real estimate keeps its line (VIDEO-KIT-01).

## [ui-v0.5.706] - 2026-11-20

- `ActionBar`: a sticky bar now sits above the shell's bottom bar at any width, using the one value PhoneNav publishes (`--phone-nav-offset`, which already includes the floating variant, the PRO look's gap and the device safe area, and is 0 from 640 px up) instead of its own guess (it hid under the floating bar at 375 px). New `note` prop and `action_bar.note` field (spec 0.1.453): a plain helper line that does not disable the primary action (VIDEO-KIT-01).

## [ui-v0.5.705] - 2026-11-20

- `JobProgress` with shots and no stages: the job is finished only when no shot is queued, running or held (it read "done" with a running shot, and the Cancel control never drew). While a shot is active the header shows no outcome word and Cancel stays; when none is active the header reads done (all done), partial (some failed) or failed (none done), unless the caller sets `outcome` (VIDEO-KIT-01).

## [ui-v0.5.704] - 2026-11-20

- `job_progress` refreshes itself with `poll_while` (spec 0.1.451); a bound `action_bar` draws nothing once its data answers with an empty list (it showed an enabled primary button with no reason); `job_progress` and `media_stage` draw no row-dependent controls (cancel, pills, error actions) for an empty answer. Empty answers: `storyboard_player` draws its empty state, `proposal_card` and `voice_line` draw nothing, `clip_compare` draws only when both clips resolve.

## [ui-v0.5.703] - 2026-11-20

- Settings landmarks (A11Y-DEBT-01): a settings group drawn by `SettingsRenderer` is a named `role="group"` (it was a `<section>` region that repeated the name of the pane around it, which failed the audit's landmark-unique check), and the docked settings pane drops its own name when it equals the area's. No visible change.

## [ui-v0.5.702] - 2026-11-20

- Touch floor (A11Y-DEBT-01, Home issue 322): every control now has a 48 px tappable area without changing how big it is drawn. The default look scales spacing by 0.9, so a 48 px class painted 43 px and a rail row 46 px; one zero-specificity `::after` in `tokens.css` (buttons, links and the ARIA button-like roles) grows only the hit area to 48 px, and the shared hit layer (`HIT_FLOOR`, used by `hitArea()`, the `control` and `icon-control` Button sizes, the thread list, the section sidebar, file tiles and the like) reaches 48 px at any density instead of a fixed spacing step. Text fields, which cannot carry a pseudo-element, are 48 px tall at minimum. `data-touch-target-exempt` still opts out. Home's own accessibility check went from 950 touch-target findings on 44 pages to none.
- `ItemGroup` (a plain list): its `Item` rows now say `role="listitem"`, so the list has the children a list needs (the critical `aria-required-children` finding on Home).

## [ui-v0.5.701] - 2026-11-20

- Media tiles hold their title on pale and light covers: the tile label now draws a real bottom scrim (the old class set a background colour from a gradient, so no scrim was ever painted) from the new `--art-scrim-strong` token, and a generated cover dims or scrims under its title (`--art-dim`, `--art-scrim-strong`; theme tokens in both the PRO and the default art sets). The kind icon on a fallback cover moves to the top corner so the scrim does not dim it (VIDEO-KIT-01).

## [ui-v0.5.700] - 2026-11-20

- `MediaStage`: in `waiting` and `error` the stage keeps its aspect ratio and grows with its overlay, so the eyebrow, title and facts line can no longer spill out of the top over the block above (an explicit min-height had replaced the browser's content minimum). On a phone the error message no longer takes a fixed 14 rem. `aspect: "short"` is now a 21 / 6 banner on a wide screen (16 / 9 on a phone) (VIDEO-KIT-01).

## [ui-v0.5.699] - 2026-11-20

- The UI schema renders `job_progress` and `clip_compare`, the player's `retake_from` action, `time` and `facts` on the quality choice, `facts` and the display variant on `creation_header`, and the optional storyboard fields (shot framing and place line under the shot number, a note sentence, shots being redone) (spec 0.1.443, VIDEO-KIT-01).

## [ui-v0.5.698] - 2026-11-20

- `MediaStage` (spec 0.1.441): the stage grows to fit its overlay in `waiting` and `error` so nothing clips on a phone; pills are hidden in `waiting`, `loading` and `error` unless a pill lists `states`; `aspect` is `wide`, `standard` or `short`; a pill or error action with `starts` is disabled with the host's making notice; on a phone the first pill shows its word, the others are icons, extras go in a More menu. The retake action says the armed time ("Retake from 0:07").

## [ui-v0.5.697] - 2026-11-20

- `empty_state` takes `action_variant` (`default`, `secondary`, `ghost` or `outline`, spec 0.1.439): the main button draws in that kit Button look; without it the button stays `secondary`. `EmptyState` (`primitives/EmptyState`) has an `actionVariant` prop for it, `AsyncState` and `MediaShelf` pass `emptyActionVariant` on, and every block that draws a page's `empty_state` button (list, card grid, media shelf, music blocks, answer blocks, billboard, reader, player, clip feed, storyboard player, image editor) passes it through.
- `result_feed` (spec 0.1.439): `fields.facts` draws a server line in the kit's facts line under the words; `overlay_actions` sets the VideoPlayer's `overlayActions` for each entry; `look: "stage"` draws each finished entry (`ready` with a picture or a clip) as a `MediaStage` in a single column, the words as the title pill, Download, the row's own actions, Make another and Favorite as floating pills (a `starts` action disabled with the host's notice keeps its reason as the pill's title), a muted looping take or the still, and the facts under it. Queued, running, draft, failed and stopped entries keep the default layout, so Stop, progress and Try again stay as they are. `ResultFeed` takes `overlayActions` and an entry `facts`; `MediaStage` pills take `pressed` and `reason`. Existing looks draw as before.

## [ui-v0.5.696] - 2026-11-20

- `MediaStage`: at phone width the pills stay in one row at the top and never reach the title; more than two collapse into one "More" menu. `MediaShelf` tiles take an optional `loop` (a muted mp4) that plays after a short hover or on focus, never on touch or under reduced motion (VIDEO-KIT-01).

## [ui-v0.5.695] - 2026-11-20

- The UI schema renders five new blocks (VIDEO-KIT-01, spec 0.1.437): `storyboard_player`, `action_bar`, `proposal_card`, `voice_line` and `media_stage`, each mapped to its kit Element through the same bound data, state and action helpers `clip_feed` uses. A bad `disabled_when` keeps a button off instead of unmounting the page.

## [ui-v0.5.694] - 2026-11-20

- New `MediaStage` (`elements/media-stage`, VIDEO-KIT-01, K9): a big picture stage in two sizes, `hero` (the composer sits on the picture) and `stage` (a player or progress stage). A still with a slow drift or a muted loop, a token scrim, an eyebrow, display title and subtitle, floating `pills`, a `titlePill`, a bottom `overlay` with `MediaStageProgress`, an optional centered play button, and the states idle, looping, paused, loading, waiting and error. The drift is off under reduced motion and while a loop plays. `option-cards` now exports its `useMatches` hook.
## [ui-v0.5.693] - 2026-11-20

- `VideoPlayer`: `overlayActions` draws the row actions as floating glass pills on the picture (wrapping, at most 80% wide, each a real button with a visible label that hides to an icon on a phone). `creation-header`: a `display` variant with the serif display title, an eyebrow and a subtitle. A `facts` line slot (monospace, muted, one line from the server) on `creation-header` and `TierSegment` (VIDEO-KIT-01).

## [ui-v0.5.692] - 2026-11-20

- `VideoPlayer`: a `retake_from` action reports the scrubbed time through `onRetakeFrom(timeSec)`, marks that moment on the scrub bar, and says why when it is not available; every action can carry a one-line `note` (what it keeps and how long it takes) and a `busy` state, for another take, extend and enhance (VIDEO-KIT-01).
- New `ClipCompare` (`elements/clip-compare`): a before-and-after of two clips or two stills, side by side or as a wipe, with one play button and scrub bar that keep both clips in step (VIDEO-KIT-01).

## [ui-v0.5.691] - 2026-11-20

- New video kit Elements (VIDEO-KIT-01), none wired into Home yet: `StoryboardPlayer` (`elements/storyboard-player`, a timed rough cut of shots with voice lines and an optional sound bed, a scrub bar marked at shot boundaries, captions and a shot strip with waveforms; states loading, no picture, being changed, playing); `ActionBar` (`elements/action-bar`, a sticky bar with a primary and a secondary action, a server-supplied estimate line, busy and disabled states and a reason line); `ProposalCard` (`elements/proposal-card`, pictures with "Matches your photo" or "Guessed by MaiPai" badges, an editable description, approve, change and discard); `VoiceLineRow` (`elements/voice-line-row`, play, speaker, reading n of m, say it differently, use the other reading, making state).
- `TierSegment`: a level can carry `time` (a short server-supplied time); the segment draws it after the hint on one line, and the cards use it before `details`. `JobProgress`: a `shots` list with honest time left per shot and overall, a held state, a failed state with next-step actions and a "fixed on its own" note slot.

## [ui-v0.5.689] - 2026-11-17

- `prompt_bar`: a recipe field that is shown sends what was typed with the submit under its own state name, so a `{blank_subject}` argument fills (before, it reached the server unfilled, so a template's typed words were dropped).

## [ui-v0.5.688] - 2026-11-17

- `PromptBar`: when a recipe field is shown (`fields` is not empty) the submit button works with an empty main box, so a template can be made from its examples or the typed fields alone. Without fields the box still needs text.

## [ui-v0.5.687] - 2026-11-17

- The package version matches its tag again. Tags `ui-v0.5.681` to `ui-v0.5.686` were cut without the version bump (the package stayed at 0.5.680), so a consumer whose gate checks the version against the tag must pin 0.5.687 or later. No kit part changed since 0.5.686.

## [ui-v0.5.680] - 2026-11-16

- SETTINGS-CHATGPT-02: the Settings column is dense like ChatGPT's: 32 px rows with a 4 px gap (a 36 px pitch, was 48), plain icons with no tile, a 232 px column, and `SettingsShell` no longer wraps labels (area names are short enough for one line; `wrapLabels` stays an opt-in prop of SectionSidebar).

## [ui-v0.5.679] - 2026-11-16

- SETTINGS-CHATGPT-01: `SettingRow` no longer draws "Reset to default" unless `showReset` is passed (owner ruling SETTINGS-LOOK-01); a secret row keeps it because that is how a stored secret is cleared.

## [ui-v0.5.678] - 2026-11-16

- SETTINGS-CHATGPT-01: `TabsList variant="pill"` (the active tab is a soft filled pill, the others plain text, no underline) and the Settings shell draws its page tabs with it.

## [ui-v0.5.677] - 2026-11-16

- SETTINGS-LABELS-01 fix: a wrapped Settings column row now overrides the base menu button's `[&>span:last-child]:truncate`, so long area names really wrap (0.5.676 added the class but the base rule still won; found on the workbench).

## [ui-v0.5.676] - 2026-11-16

- SETTINGS-LABELS-01: Settings column labels wrap to a second line when needed, with growing rows and top-aligned icons; other SectionSidebar columns keep truncating by default.

## [ui-v0.5.675] - 2026-11-15

- The feed and the video player take up to 24 row actions (was 16); extras go in the player More menu.

## [ui-v0.5.674] - 2026-11-15

- A `list` node reads page state: `$state.*` in its `bind.params` now resolves like the other bound nodes (the "How it was made" page needs it).

## [ui-v0.5.673] - 2026-11-15

- The video player draws up to 16 row actions (was 8), matching the feed schema limit of 16; those past `actions_inline` go in its More menu.

## [ui-v0.5.672] - 2026-11-15

- VIDEO-STUDIO-NLE-01, additive. Studio can show `Export for editing`; it sends the current clip and plan to `handlers.export_nle`, downloads the returned file using its `content-disposition` filename, and defaults to `studio-timeline.zip`.

## [ui-v0.5.671] - 2026-11-15

- A `result_feed` accepts up to 16 `actions`; those past `actions_inline` go in the player More menu (PHOSPHENE-PARITY).

## [ui-v0.5.667] - 2026-11-14

- Replace the selected-item left bars in the app rail and app menu with soft primary-token glows and hairline rings. Selected rows retain their tinted fill and primary text/icon; hover remains a calm foreground fill without a glow, and transitions respect reduced motion.

## [ui-v0.5.666] - 2026-11-13

- Modern rail and app-menu look, all from theme tokens (no new tokens). Rail: the selected item is a rounded tile tinted `bg-primary/15` with a primary icon (and label when labelled or expanded) and a slim 3 px primary pill (`data-slot="rail-indicator"`); hover is `bg-foreground/10` with the icon moving from muted to full foreground over 150 ms (off under reduced motion), a deeper pressed state, and the focus ring is kept. It applies to icons-only, labelled, grouped, the All apps launcher and its popover list, and the phone list. App menu (second column, `SectionSidebar`): the selected row is a soft `data-active:bg-primary/10` rounded-lg row with primary text and icon, medium weight and a 2 px primary indicator inside its left edge, with no box behind the icon; hover is `bg-foreground/5`. The full-layout sidebar item drops its solid primary pill for the same tint. Shared classes live in `dashboard/lib/navItemStyle.ts`.
- Fix: the collapsed grouped rail items (icon only, the main app destinations) had no tooltip since the grouped rail arrived in 0.5.598, so hovering showed nothing; they are now wrapped in the rail tooltip (expanded rows already print their name).

## [ui-v0.5.665] - 2026-11-13

- VIDEO-LD-05: a `player` takes `marks` (`{ bind?, field?, heading? }`): saved moments `{ at_s, label? }` draw as a wrapping row of 44 px buttons under the player, and a tap seeks to `at_s`. An empty list draws nothing. A player action's args may use `{position_s}`, the player's current time in seconds at the click (a number when the whole argument is the token), so a button can save a moment.

## [ui-v0.5.664] - 2026-11-13

- `media_shelf.poll_while` takes `{ field, values }`: while a row field such as `badge` matches one of the configured values, the shelf refetches its whole bound list every three seconds. It pauses while the tab is hidden, resumes when visible, and keeps the current tiles on screen during each refresh.

## [ui-v0.5.663] - 2026-11-13

- A `prompt_bar` reference takes `max` (1 to 3, default 1). Picture and character slots can add up to that many distinct references, show each as its own tile with a numbered remove control, and send their ids joined by commas in state and submit arguments. Existing single reference values stay unchanged.

## [ui-v0.5.661] - 2026-11-13

- Image Editor More panel. A `choice` with more than four options is one labelled Select instead of a wide toggle row; the operation tabs, the controls and the Preview button wrap inside the panel (no sideways scroll), so Preview is always reachable at desktop and phone widths. Four or fewer options are unchanged.

## [ui-v0.5.660] - 2026-11-13

- ONE-COMPOSER, additive. A combined group chip honours `icon_only`: when any chip of the group sets it the trigger is the icon alone (no words) and its tooltip and accessible name read "Shape · Length: Landscape · 5 s"; the popover still lists every family. The `prompt_bar` `chips` cap is 16 (was 10; spec-v0.1.388). `ui/package.json` is 0.5.660.

## [ui-v0.5.659] - 2026-11-13

- ONE-COMPOSER label fix. A single chip group over the three-chip cap is drawn as itself (its own name, icon and words, for example Shot); the "More" chip appears only when two or more groups overflow. Ledger note: the `prompt_bar` `chips` cap of 10 stays (the composer folds chips into groups, so it only bounds page data). `ui/package.json` is 0.5.659.

## [ui-v0.5.658] - 2026-11-13

- A prompt bar chip can set `icon_only` to show its selected option icon in the modes composer. The option name remains in the chip's accessible name and hover title, and the popover keeps full option names and icons. The Quality and Presets triggers also show only their icon and chevron, with their full accessible names and hover titles. A disabled chip keeps its reason as the tooltip.

## [ui-v0.5.657] - 2026-11-13

- A prompt_bar reference takes `disabled_reason`. In the modes composer its slot and the round "+" draw disabled with that plain line instead of doing nothing. No change when it is not set.

## [ui-v0.5.656] - 2026-11-13

- ONE-COMPOSER follow-up. A prompt_bar chip in a page node takes `icon` (a name from the kit icon set); in the modes composer a combined chip's trigger shows the first icon any chip of its group sets, so Style and Settings can look different. No change when no chip sets one.

## [ui-v0.5.655] - 2026-11-13

- ONE-COMPOSER one-line pass (owner: the Picture composer still looked like rows of dropdowns). The bottom row of the modes composer never wraps: mode pill, then the chips, then the primary, on one line; the chips scroll inside their own room with a fade at the edge, never onto a second row (the phone chips-on-their-own-line rule of 0.5.650 is replaced). At most three combined chips show, further groups fold into one "More" chip. A popover whose group holds three or more chip families (Look, Light, Angle, Format) opens as tabs, each section scrolling inside the popover; quiet defaults stay out of the chip's words. `mode.onAdd` also opens the top row, and a `prompt_bar` on a Create page passes the first reference slot's picker as the round "+". Every chip is now a soft filled pill with a small icon (`chip.icon`, else sliders) and its short value, settings of one group join with " · " (Kling's "1080p · 15s · 16:9"), and the primary gets a soft gradient of the theme's primary. `ui/package.json` is 0.5.655.

## [ui-v0.5.654] - 2026-11-13

- EDITOR-PANEL-LAYOUT follow-up. In an operation's level control, the chosen level (Quick, Better, Best) reads as pressed again: a kit Tooltip around each toggle item had overwritten its pressed state, so an off level now says its reason through the native tooltip and the description line. `ui/package.json` is 0.5.654.

## [ui-v0.5.653] - 2026-11-13

- EDITOR-PANEL-LAYOUT. The ImageEditor's tool option panels (More, Resize, Crop, Adjust, Erase, Comment, Markup, Remove BG) no longer stretch across the window. The popover is `w-max` capped at 32 rem (and at the room Radix reports), and its collision boundary is the editor's own section, so it never covers the app's sidebar. The panels drop their second pill surface (the popover's `surface-menu` is the surface) and share one left-aligned column with kit spacing and a Preview/Apply row at the bottom right. More draws the operation buttons, the Quick/Better/Best control (an off level shows its reason as a tooltip and as the description line), one level line with the time, a labelled choice row ("Size": Same size, 1.5x, 2x) and Preview. The operation's long summary is no longer drawn inside a panel that lists levels. `ui/package.json` is 0.5.653.

## [ui-v0.5.652] - 2026-11-13

- ONE-COMPOSER fixes from use, additive. (1) Chip popovers cap at the available height (and 28 rem) and scroll inside; a phone sheet caps at 70 percent of the screen. (2) Phone modes composer: the chips take their own line above the bottom row (mode pill, round submit at the end), so the scroll area never passes under the submit. (3) `mode.allowEmpty`: the primary is on with no words (a sound from chips alone); other modes still need words. (4) The mode and option lists use the opaque `surface-menu` level instead of a translucent blur. (5) A composer with one mode draws no mode pill (`PromptBar` and `Thread`). (6) The `prompt_bar` node takes `disabled_reason`: one plain line that turns Generate off, with no host `makingNotice` needed. (7) `MediaHost.composer.presets` draws the Presets pill on a Create page. (8) The composer panel (`PromptBar` modes and `Thread` with `composerModes`) is `surface-float` with the 30 px radius set through `--elev-2-radius`, its popovers and lists are `surface-menu`, and the ImageEditor floating bars and busy line are `surface-float`. `ui/package.json` is 0.5.653.

## [ui-v0.5.651] - 2026-11-13

- `Player` takes an optional `spectrum={{ levels }}` for the `mini` layout: a faint live spectrum behind the whole bar (`data-slot="player-spectrum"`). Bars rise from the bottom edge across the full width, drawn on a canvas from the host's `levels()` (0..1 per bar per frame; the host owns the AnalyserNode, the kit does no audio analysis) in the `--progress-accent` token at low opacity. `pointer-events: none`, `aria-hidden`; under reduced motion one static frame; the loop runs only while playing and the page is visible, at half rate when the window is unfocused. Absent: no canvas, no cost. New `PlayerSpectrum` and `drawSpectrum` in `primitives/PlayerSpectrum.tsx`. TrackStudio's Compare toggle is size `sm`, matching the ImageEditor's. `ui/package.json` is 0.5.651.

## [ui-v0.5.650] - 2026-11-13

- MAKE-CLEARER-02 (MAKE-CLEARER-2026-11-13). `ImageEditor` takes `resizeUpscale` (default true) and the `image_editor` schema node takes `resize_upscale` (default true). When false, the Resize bar draws no Upscale 2x and 4x buttons and no upscale note, so a host with Make clearer has one upscaler. Left out, nothing changes. `ui/package.json` is 0.5.650.

## [ui-v0.5.649] - 2026-11-13

- SURFACE-SYSTEM-01 follow-up: `surfaceLints` ignores ids and words that only mention a shadow (`option_label.shadow`, a lint family name), so a host app can run the same scanner over its own source. The Toaster now takes its radius and shadow from the level-2 tokens (sonner's own stylesheet had outranked the rule in 0.5.648).

## [ui-v0.5.648] - 2026-11-13

- SURFACE-SYSTEM-01 (owner bug: modal shadows were square and did not follow the rounded panel). Cause: global `[data-slot=...] { box-shadow }` rules for the dialog, alert dialog, popover, menu, tooltip and card sat in unlayered CSS, so they beat every utility, even `shadow-none`: a variant that draws its look on an inner element (the command palette) got a second, square shadow on its radius-less outer box. The rules are gone. One definition replaces them: surface levels `--elev-1..4-{bg,border,radius,shadow}` and the utilities `surface-card`, `surface-float`, `surface-menu`, `surface-dialog`, `surface-sheet`, `surface-sheet-bottom`, which put background, border, radius and shadow on the same element. Card, Popover, DropdownMenu (and sub menu), Select, HoverCard, Dialog (default and flow), AlertDialog, Sheet, Drawer, the command palette, the dashboard card, sheet and context menu, `floating` and the Toaster use them; the Neutral and other looks flatten level 1 through `--elev-1-border` and `--elev-1-shadow` (gen-looks output). `shadow-xs` to `shadow-2xl` read the elevation tokens, `--elevation-4` gains a tight contact layer. New kit lint `surfaceLints.test.ts`. No prop or schema change; a Card, menu or dialog keeps its size, only its shadow now follows its radius. Home pins this and its own lint covers local shadows.

## [ui-v0.5.647] - 2026-11-13

- `ErrorBoundary` takes an optional `fallback`. When given, a render error in the children draws that (`null` draws nothing) instead of the whole-page recovery screen, so one shell part (Home's Music player bar) that fails leaves the rest of the app on screen. Left out, nothing changes. `ui/package.json` is 0.5.647.

## [ui-v0.5.647] - 2026-11-13

- `ErrorBoundary` takes an optional `fallback`. When given, a render error in the children draws that (`null` draws nothing) instead of the whole-page recovery screen, so one shell part (Home's Music player bar) that fails leaves the rest of the app on screen. Left out, nothing changes. `ui/package.json` is 0.5.647.

## [ui-v0.5.646] - 2026-11-13

- ONE-COMPOSER phone fix: the reference tiles no longer shrink under the Presets pill in the top row (they keep their width and the row scrolls sideways). `ui/package.json` is 0.5.646.

## [ui-v0.5.645] - 2026-11-13

- MAKE-CLEARER-01, additive. A host operation row (the `image_editor` node's `operations` binding, `ImageEditorExtraOperation`) may carry `levels` (`{ id, label, summary, eta, enabled, reason }`). The choice control named `level` is then drawn as those levels: each is a button, the chosen one shows its one-line description and "Takes {time}.", and a level that is off stays in the row, looks off, and says its reason when chosen (Preview is disabled for it). The first ready level is chosen to start. A row with no `levels` draws as before. `ui/package.json` is 0.5.645.

## [ui-v0.5.644] - 2026-11-13

- ONE-COMPOSER fix found previewing the Thread binding in Home chat. `ComposerInputField` itself now takes the unified field (20 px, two lines) and the picked mode's placeholder when the Thread has `composerModes`, so a host `ComposerInputOverride` that renders the kit field (Home's dictation waveform does) gets both without knowing the mode; the field-end tools wrap the override too. `ui/package.json` is 0.5.644.

## [ui-v0.5.643] - 2026-11-13

- ImageEditor panel fixes (owner report: the three dots menu opened at the top of the picture, appeared abruptly, and did not always close). The More menu and every tool panel (markup, comment, erase, remove background, resize, crop, adjust) are now the kit `Popover` anchored to the tool button that opened it: directly below that button (above it on the phone layout, where the tool bar sits at the bottom), with collision handling, never at the top of the stage. They reveal and hide with `motion-reveal` (140 ms in, 100 ms out, origin at the button, reduced motion respected). The Apply and Undo preview bar stays over the stage. Dismissal: a press anywhere outside (the picture and its canvas included, decided in the capture phase because the crop frame stops presses from bubbling to the document, which swallowed some outside presses), Esc, choosing an operation, another tool opening, and for the two menus (More, Resize) a scroll. The working tools keep their panel while the person draws or crops on the picture; a press elsewhere closes the panel and the tool stays chosen, and pressing the tool again reopens it. The Esc handler reads the latest render (layout effect). `ui/package.json` is 0.5.643.

## [ui-v0.5.642] - 2026-11-13

- ONE-COMPOSER visual pass fixes from the 0.5.640 preview. On a phone the `PromptBar` modes primary is a 56 px round button (the label shows from sm up), the top row of slots and Presets scrolls sideways and nothing wraps; chips, slots and Presets never wrap their words. A `Thread` with `composerModes` replaces `composerDensity: "compact"` with the unified panel (the compact row squeezed the mode pill into the field). `ui/package.json` is 0.5.642.

## [ui-v0.5.641] - 2026-11-13

- ONE-COMPOSER (COMPOSER-03), additive. `MediaHost.composer` (`modes`, `current`, `onModeChange(id, { text })`, optional `quality`): when a host lists the composer's modes, a `prompt_bar` with `layout: "chat"` draws the kit composer (the 0.5.640 panel) for its page: this page's mode carries the node's placeholder, slots, Quality and chips, one combined chip per `group` (the Shape, Length and Pictures of a Create page read "Landscape / 5 seconds"), the other modes are a name and an icon that hand the typed words to the host. Nothing is a dropdown in a box; every chip stays reachable. `ComposerChipData` gains `variant: "cards"` with `cardOptions` (picture cards inside the group's one popover, with the one Adult lock tile), `quietValue` (an "Auto" choice adds nothing to the trigger's words) and `note`. The host's `quality` list narrows the node's tiers (a minor never sees Max). `ui/package.json` is 0.5.641.

## [ui-v0.5.640] - 2026-11-13

- ONE-COMPOSER visual pass (owner: one unified panel like Artlist, not dropdowns in a box). The modes composer and the Thread with `composerModes` draw one 30 px panel (hairline border, `--surface-2` fill, 24 px padding on desktop) with a borderless 20 px field two lines tall. Top row: an optional round "+" (`mode.onAdd`), reference slots as soft tiles with an icon and label, a soft Presets pill at the right. Bottom row: the mode pill on a raised surface, then chips drawn as plain text-and-icon buttons with a small chevron (no border, no fill; settings of one group join with " / " and open one popover), the Quality chip, and in `PromptBar` one large pill primary button (56 px, `bg-primary`, label and arrow). In `Thread` the pill and chips sit in the action row after "+" and the slots and Presets row sits above the field. Phone: the bottom row stays one row, the chips scroll sideways, the primary stays visible. Theme tokens and the motion tokens only. `ui/package.json` is 0.5.640.

## [ui-v0.5.639] - 2026-11-13

- ONE-COMPOSER fixes found at the first preview of 0.5.638, no prop changes. The Presets button reads "Presets" (it showed the chosen preset); on a phone the modes composer's control row stays one row (the mode pill, the chips scrolling sideways with no visible scrollbar, the round submit) instead of wrapping; the Thread mode row hides its scrollbar. `ui/package.json` is 0.5.639.

## [ui-v0.5.638] - 2026-11-13

- ONE-COMPOSER (COMPOSER-01 and COMPOSER-02), additive. New module `composer-parts` holds the one composer's parts once: mode pill, reference slots, combined chips (each group opens one popover, a sheet on a phone), Presets button, field tools (clear, improve, lyrics), the Quality chip and a mode zone that opens and closes on the collapse tokens and cross-fades on the fade tokens. `PromptBar` `modes[]` gain `placeholder`, `references` (with `value`, `thumb`, `onRemove`, `max`, `disabledReason`), `chips`, `presets`, `tools`, `toolDisabledReasons`, `primary` and `onTool`, and the bar takes `quality`; the field's placeholder cross-fades without remounting it (new `data-placeholder-fade` rule in tokens.css). `Thread` takes `components.composerModes` and draws the pill and Quality chip beside Send and the slots, chips and Presets as one extra row under the field, with no `ComposerInputOverride`. A child, a teen or an unknown band never sees Thinking or a model choice in the Quality chip. The dummy "Upload reference" plus in the modes composer is gone (it had no action). `ui/package.json` is 0.5.638.

## [ui-v0.5.637] - 2026-11-13

- MP-04 follow-ups, additive. `TrackStudio kind="audio"`: (1) draws only lanes that have content, the stem lanes the host listed, and the Voice or Music lane the host offers an Add for (`onAdd` with `add_voice` or `add_music`); a song with no stems no longer shows an empty "No voice yet." lane, and the video lane is never drawn. (2) The transport no longer sticks over the Tracks card on a phone in an audio studio (the video studio is unchanged). (3) New prop `compare` (`{ before_url, after_url, label? }` or `{ versions, current_id, label? }`): a Compare toggle (key C, `aria-keyshortcuts`) opens an A/B player with Before and After that swaps the source at the same second; the "before" is the newest version earlier than the current one, as in the ImageEditor's Compare (`compareBase`); with none it is disabled with "Nothing to compare yet: this is the first version." (4) Waveforms: a piece (or `lanes[].pieces[]`) may carry `peaks` (0 to 1, about 400 to 800 values) or `peaks_url` (JSON, an array or `{ peaks, duration? }`); with them the browser never decodes the song. Without them the decode runs at 8000 Hz in a one-channel `OfflineAudioContext` (callback form, so older Safari works) and folds channels one at a time, so a long song stays small; when that fails the lane draws a plain neutral bar with no error text and the audio still plays. The "This audio could not be drawn" line is gone. No new animation; the compare bar uses the kit `Button`.

## [ui-v0.5.636] - 2026-11-13

- MP-03, additive. `TrackStudio kind="audio"` gains the `eq` and `compressor` panels (`StudioPanel`; an audio studio shows Volume, Fades, EQ and Compressor by default, a video studio is unchanged). EQ is six bands at 60, 170, 500, 1500, 5000 and 12000 Hz, -12 to 12 dB; the compressor has threshold, ratio, attack, release and makeup; each has Reset. The preview plays them through Web Audio (`BiquadFilter`, `DynamicsCompressor`) and is listening only: new props `effects`, `onEffectsChange(effects, changed)`, `effectsDisabledReason` and `onPanelChange` let the host persist on its own Apply. New lane kind `stem` (`stem-vocals`, `stem-drums`, `stem-bass`, `stem-other`, each with its own name and hue; Mute, Solo and Level apply; `toPlan` adds `stems` only when there are some). A time-range selection for audio: drag on the ruler or an empty part of a lane (a plain press still moves the playhead), `[` and `]` set its ends at the playhead, Esc or Clear selection clears it, with a readout; props `selection` and `onSelectionChange({ start_s, end_s } | null)`. New `PreviewEngine` option `maxAudio` (an audio studio lifts the four-element cap to eight) and method `setEffects`.

## [ui-v0.5.635] - 2026-11-13

- MOTION-01: the Base UI `Dialog` bottom sheet below sm draws its drag-handle bar (the Radix one already did). `ui/package.json` version matches the tag again (0.5.633 was tagged with 0.5.632 inside).

## [ui-v0.5.634] - 2026-11-13

- MOTION-01 phase 2. Sonner toasts and the vaul Drawer use the slide and fade tokens; tool disclosures and reasoning use the collapse token and slide curve; a plain Dialog is a bottom sheet below sm (slide-up, handle, safe-area padding, both dialog sets; call, flow, command and AlertDialog unchanged); `FullLayout` fades the page body on a route change (opacity only, no remount); `useInsertedKeys` and `motion-list` animate rows added to RunningNow, ActivityFeed, ResultFeed and MediaShelf; `MediaViewer` grows from the thumbnail that opened it and returns to it. Additive: no prop changed.

## [ui-v0.5.633] - 2026-11-13

- MOTION-01 one motion system. New `--motion-*` tokens (enter and exit easing, slide curve, reveal, rise, slide, collapse, fade and list durations, distances and scales) and four Tailwind utilities, `motion-reveal`, `motion-rise`, `motion-fade`, `motion-list`, defined once in `tokens.css`. Every menu, dropdown, submenu, context menu, menubar, select, combobox, popover, tooltip and hover card (Radix `ui/` and Base UI `dashboard/` copies), the mention popover and the composer menus now reveal the same way (140 ms in, 100 ms out, fade plus scale 0.96 plus 6 px from the trigger side). Dialog and AlertDialog rise; backdrops and tab content fade; Sheet, the sidebars, the rail, section columns and collapsible panels run on the slide and collapse tokens. Reduced motion and calm drop distance and scale. Additive: no prop changed.

## [ui-v0.5.632] - 2026-11-13

- EDITOR-OVERLAY and EDITOR-FIT, owner bug fixes. In `ImageEditor` the tool option bars (Comment, Erase, Crop, Adjust, Resize, More, Markup, the preview Apply bar) and the busy and error messages now open as an overlay on top of the stage (at the top on a wide layout, at the bottom on a phone) instead of in the column beside it, so the picture never moves when one opens or closes; a press outside the More menu closes it (Esc already did). Fit is the largest size that fits the visible stage on both axes (a small picture is enlarged to fill it, up to 400%), measured from the stage's visible box and re-measured when the stage resizes. The status line keeps its row so the stage height is steady.

## [ui-v0.5.631] - 2026-11-13

- EDITOR-HANDOFF fix, additive. On a phone layout an `ImageEditor` hand-off with an `icon` is an icon button named by its label (the long label no longer runs off the header); `ImageEditorAction` gains `icon`; the `image_editor` node gives the Video hand-off a film icon. Choosing a reference picture clears an earlier error line.

## [ui-v0.5.630] - 2026-11-13

- EDITOR-HANDOFF, additive, with spec 0.1.377. `MediaHost` gains `handOff(to, { file })`; an `image_editor` `actions` entry may use `hand_off: "video_create"`. With no host hand-off the button is drawn disabled and says so. `ImageEditorAction` gains `disabledReason`.

## [ui-v0.5.629] - 2026-11-13

- EDITOR-HANDOFF, additive, with spec 0.1.376. `ImageEditor` gains `actions` (`{ key, label, onSelect }`): quiet header buttons for the host's own hand-offs, called with the current version. `image_editor` gains `actions`, so a page can offer "Make a video from this" (a `navigate` to the Video Create form with the picture as its start picture) without a wrapper.

## [ui-v0.5.628] - 2026-11-13

- EDITOR-AGE-ADD, EDITOR-TOOLS-READY and EDITOR-07, additive, with spec 0.1.375. `image_editor` draws "Add a picture" (the host's `pickMedia`, which lists the person's Library pictures and takes an upload through the Library's own route) as the main action of its empty state and as a button under the page's picker; with no picker the button is disabled and says why. Its Comment "Add a reference picture" now opens the host's picker first, then asks `pick_reference` with `{ file, ref }`. Rows of `operations` with a `tool` set a built-in tool's readiness: a tool the host says is not ready is drawn disabled from the start and its reason is the editor's one line before any click (the host's `makingNotice("picture")` when the row has no words). `ImageEditor` gains `onOpenInStudio`, drawn as "Open in Studio" beside Share.

## [ui-v0.5.627] - 2026-11-13

- IMG-STUDIO-03, additive. The `image_editor` node leaves 8px free under the editor when it fits its page, so the tool pill clears a fixed bottom bar by more than a few pixels.

## [ui-v0.5.626] - 2026-11-13

- IMG-STUDIO-03, additive fixes found in the first real use of the picture Studio, with spec 0.1.374. The `image_editor` node fits the room its page gives it (the bottom padding a page keeps for fixed bars is left free), so the tool pill and zoom bar stay above a phone's bottom navigation; the chat editor is unchanged. Compare's before side is the newest earlier version of the same shape (never a picture stretched into another shape), and Compare is off with "Nothing the same shape to compare with yet." when there is none. A long version label is cut with an ellipsis and its time stays. `EmptyState` gains `secondaryLabel` and `onSecondary`; `empty_state` gains `secondary_action`; `image_editor` gains `empty_state`, `hide_when_empty` and `fields.empty`; an Apply or Markup reply with `locked: true` keeps the picture on screen and shows its `note` (or "Saved to your Library behind your Adult lock. Unlock it there to keep editing it.").

## [ui-v0.5.625] - 2026-11-13

- IMG-STUDIO-01, additive. `ImageEditor` gains Crop (drag handles, Free, Original, 1:1, 4:5, 16:9, 9:16, rotate left and right, flip horizontal and vertical), Adjust (brightness, contrast, saturation, warmth, Auto, live CSS preview), Compare (before and after the first version), a Comment Brush mode with an optional PNG `mask` and an optional reference picture, a host-listed `operations` list drawn under More, key hints in tooltips, and `initialTool`. New props: `operations`, `initialTool`, `compare`, `commentBrush`, `onPickReference`; `tools` may carry `crop` and `adjust`; `ImageEditorOperation` gains `crop`, `adjust` and `custom`; the Comment request gains `mask` and `reference`. Every new control is off unless the host passes its prop, so the chat editor is unchanged. New schema node `image_editor` (`ImageEditorNodeView`), with spec 0.1.373.

## [ui-v0.5.601] - 2026-11-11

- PACK-GESTURE-01, additive. Add the standalone `synth-motion` module for pitch accent analysis and gesture clip selection; the ordinary clip sequencer skips gesture clips.

## [ui-v0.5.595] - 2026-11-11

- PACK-SOURCE-01, additive. `CompanionPackPlayer` reads the optional pack field `source: { x0, size }` once and draws every speaking layer (mouth, eyelids, head flows, emotion mix) in that frame: canvas scale is canvas width / size and x is offset by x0, and the life micro-motion scale is size / 480. Absent means `{ x0: 224, size: 576 }`, the old constants, so existing packs render identically. A pack made by the maker in a plain 480 tile declares `{ x0: 0, size: 480 }` and its mouth now lands on the face. `geometry.ts` exports `DEFAULT_FRAME` and `PackFrame`; `frameScale`, `toCanvas`, `regionBlock` and `WarpSpec` take the frame as an optional last argument. Pairs with spec-v0.1.366.

## [ui-v0.5.588] - 2026-11-10

- Additive. Icon registry: `lock-open` (the Library marks an item that is locked but open right now). `ui-v0.5.587` was cut one commit early with the version still 0.5.586 and is not used.

## [ui-v0.5.586] - 2026-11-10

- PACK-06c, additive. `CompanionPackPlayer`: the speech overlay stopped drawing for good after the document was hidden and shown again (a stale animation-frame id kept the frame loop from restarting), and a frame that threw (a speech clock on a suspended audio context, a host `onSpeechFrame`) ended the loop. The loop now restarts when the tab is shown and survives a throwing frame (one console warning). Speech draws whenever `speech` is defined, with the clip playing or held at a rest frame.

## [ui-v0.5.585] - 2026-11-10

- VIDEO-COMPOSER-04 fix. An icon-only chat toolbar dropdown hides its words visually (they stay in the accessible name).

## [ui-v0.5.584] - 2026-11-10

- VIDEO-COMPOSER-04, additive. Chat prompt toolbar dropdowns share one height (pill, icon-only chips keep their chevron inside the pill instead of a clipped ring); the in-field image control is a Plus button; a chip that is unusable at the chosen level and has a `quiet_value` shows that value while disabled.

## [ui-v0.5.583] - 2026-11-10

- MAKER-G, additive. `CompanionPackPlayer` plays a still-plus-parts pack (no `states`, a `voice` layer): a 2D canvas draws the base picture and the reactive parts, driven by the same `state` and `speech` props (heart pulse and glow, eye squash and blink, visor sheen in the MaiPai pack). No video element and no WebGL; reduced motion, pause and sizes of 36 px or less show the plain rest picture. New pure module `voice-layer.ts` (curves, attack and release smoothing, per-state drives, `VoiceRuntime`, `drawVoiceFrame`) and `voice-player.tsx`; `CompanionPackData.states` is now optional. Packs with `states` behave as before (a `voice` layer on a video pack is ignored for now). Pairs with spec-v0.1.365.

## [ui-v0.5.582] - 2026-11-10

- PACK-05b, additive. `CompanionPackPlayer` loads and speaks a pack that has no `head` and/or no `eyes` layer: the loader fetches no `head/` or `eyes/` file, no head or eyelid layer is created, and the mouth, emotion and shoulder layers run as before. Pairs with spec-v0.1.364, where those two layers are optional.

## [ui-v0.5.581] - 2026-11-10

- VIDEO-COMPOSER-03. The chat prompt toolbar adds a compact Image / Video selector and distributes the existing choices to the leading and trailing sides. The mode keeps its icon and word; compact Sound and Shape choices show only their icons when closed. The Quality dropdown reuses Chat’s icon-only answer-style control and explains each level in one line. Image prompts hand off to Chat for the real image-generation tool; sending remains the person’s choice. Existing block and composer layouts are unchanged.

- PACK-05, additive. `CompanionPackPlayer` speaks: an optional `speech` prop (cues, loudness, events, emotion, audio clock) drives the mouth (photo warp or tile morph), head and brow flows, eyelids, the four emotion looks and the shoulder shift on a 2D canvas over the matte video, ported from the proof of concept and checked on three real packs in WebKit. Each layer fades when the head track is unreliable. The player keeps the picture's aspect ratio in any container (it stretched in a tall pane before) and the speech canvas sits exactly over the video canvas. Not yet used by Home for speech.

## [ui-v0.5.578] - 2026-11-10

- VIDEO-COMPOSER-02. `prompt_bar.layout: "chat"` adapts the Chat input pattern for video creation: one growing prompt field, frame attachment and compact option and tier controls in a shared toolbar, with a round Generate action. Existing block and composer layouts are unchanged.

## [ui-v0.5.577] - 2026-11-10

- VIDEO-COMPOSER-01. `prompt_bar.layout: "composer"` puts the prompt, references, choices, tier and Generate inside one compact bordered composer. A host availability reason now disables Generate only; people can still type, choose options and attach references while an engine is unavailable. Default block layout is unchanged.

## [ui-v0.5.576] - 2026-11-10

- PACK-03, additive. New kit element `CompanionPackPlayer` (`ui/src/elements/companion-pack/`): plays a companion pack (spec-v0.1.360): several clips per state picked at random and never the same twice in a row, switches only at rest frames, Safari-safe transparent video (matte stacked under the colour, one small WebGL pass), lazy loading, pauses when hidden, still for reduced motion and tiny sizes, a `layers` hook for the next slice. Not used by Home yet; `CompanionStage` and `CompanionAvatar` are unchanged.
## [ui-v0.5.571] - 2026-11-10

- CLIPS-FEED-02, fixes to `clip_feed` from a browser QA of Home. The feed measures where it starts in its scroller and cancels the shell's padding after it (`--clip-feed-top`, a negative bottom margin), then takes `100dvh` minus that start minus `--phone-nav-offset`, so the whole stage, the notice and the progress bar are visible on desktop and clear of the bottom nav on phones. The feed takes focus on load (no scroll), so arrows and Space work at once. The progress track is drawn in `--art-foreground-muted`, thicker, for contrast on the scrim. The node draws the page's `empty_state` action (`action_label`, else a plain word). Request-storm guard: a clip file that fails to load is retried once after 1.5 s, then stays its poster; failures are remembered for the page for 60 s so a remounted feed does not start requesting again (a source that always fails costs two requests). No new strings.

## [ui-v0.5.570] - 2026-11-10

- VIDEO-UI-15 (pairs with spec-v0.1.356). A `call` action may carry `fresh_confirm`: the kit asks the host (`MediaHost.confirmFresh`) for a fresh secret ticket for the row before the call and merges it as `{ticket}`. A result feed action may carry `show_when` (a truthy row field) and a feed now allows eight actions. `AdultLockDialog` and `AdultLockProvider` take an optional `onPasskey`, drawing a "Use a passkey" button. Default unchanged.

## [ui-v0.5.569] - 2026-11-10

- CLIPS-FEED-01 (pairs with spec-v0.1.355). New `clip_feed` node and `ClipFeed` Element (`elements/clip-feed.tsx`): a full-screen vertical feed of the household's own clips, composed from the shipped vertical `Carousel` and the `VideoPlayer` Element (new optional props `bare`, `muted`, `preload`, `mediaRef`, `onMediaError`; defaults unchanged). One clip per screen (100dvh minus the phone header and nav on phones, a centered 9:16 stage from `sm`). The visible clip plays muted and loops; it and the next are loaded, every other clip is its poster. One tap toggles play; a mute button keeps the person's choice (`maipai.clips.muted`); a thin `Slider` scrubs; the rail holds Like (heart pop) and Make another (44 px or larger, labelled); the title and subtitle sit over `--art-scrim`; arrow up and down page, Space plays or pauses, a wheel turn pages once; the tab being hidden pauses; a bad file shows its poster; an empty feed shows the `empty_state` card. Close is always drawn (`on_close`, else back). Reduced motion or `autoplay: false` / `autoplay_field` false (a child band): nothing plays by itself, the poster and a Play button show. Make another follows the host's `makingNotice` (`starts`, default video): disabled, with the notice beside it. `localPicture` moved to `schema/mediaPath.ts` so two views share it.

## [ui-v0.5.568] - 2026-11-10

- PODCAST-RATE-01 (pairs with spec-v0.1.354). The `player` node reads `rate {field?, value?, on_change?}`: the Player starts at the row's `field` number (else `value`, else 1x), snapped to the nearest speed option (`snapRate`: 0.5 to 2), and picking a speed fires `on_change` quietly with the item's fields plus a numeric `{rate}` (typed, so `args: {rate: "{rate}"}` sends a number). The Player's own `rate` prop also snaps and follows a changed value. Without `rate` nothing changes. No new strings.

## [ui-v0.5.567] - 2026-11-10

- QA-FINISH-01 (pairs with spec-v0.1.353), fixes from a 375 px phone and desktop QA of Home. `TrackRows` takes `renderMenu(item)` (`DropdownMenuItem`s); under `sm` it replaces `renderActions` with one 44 px "More actions for {title}" button, and the `track_rows` node feeds it from `row_actions`, so the title keeps its room (it already truncates with `min-w-0`). In reorder mode on a phone a row is only the handle, the title and Move up / Move down (the number, duration and menu are hidden), so the title keeps over 40 percent of the row. The reorder handle and Move buttons are 44 px under `sm` (32 px from `sm`). `Item`/`ItemContent`/`ItemTitle` gain `min-w-0` (title also `max-w-full`) so a long title truncates instead of collapsing its neighbors. `creation_header`: the share panel uses `candidates_bind` rows `{id, name}` when it is set; an array from `bind` alone is the header row and is never the candidate list. `list.hide_when_empty` draws nothing, not even the empty text; a load error still shows. `action.call.success_label` shows a kit toast with that text (`{field}` placeholders allowed) once the call succeeds; a failed or quiet call shows none. The Sleep timer menu opens above the shell header (new token `--z-popover: 70`) and keeps 72 px clear of the top of the viewport. `settings-default-markup.json` updated for the two `Item` classes; catalogs gain "More actions for {title}".

## [ui-v0.5.566] - 2026-11-09

- MEDIA-PARITY-02 (pairs with spec-v0.1.352), additive. `media_shelf.reorder` and `track_rows.reorder` `{call, id_param}`: `MediaShelf` and `TrackRows` take `reorder: {onReorder(keys, revert)}` (new `useReorder`, `moveKey`, `ReorderFailure` in `primitives/reorder`), drawing a drag handle per row or tile (pointer drag with a drop line, arrow keys) and a quiet Reorder / Done button that shows Move up and Move down icon buttons. The node fires the call once with the full key order under `id_param` (typed array, beside the call's own `args`), keeps the new order at once, and on failure puts the old order back with a problem `StatusCard`. `media_shelf.item_badge_presentation: "dot"`: the badge field is a small accent dot with an accessible name (the field's string, else "Not played yet"). `search.suggest {bind, item_key_field?, item_label_field?, max?, min_chars?}`: a listbox under the field (debounced 250 ms, newest answer wins, arrow keys, Enter, tap fills and submits, Escape closes). `action.confirm.status`: `ConfirmDialog` draws the bound status-card row (`{state, title, detail}`; `kind` and `text` also read) above its buttons; `PendingConfirm` gains `status`. `DialogContent` takes `error` (StatusCard props, kind defaults to `problem`), drawn after the children. New `widget_tiles {bind}` node and `DeviceTiles` (`elements/device-tiles`): a two-column grid (auto-fill from `md`) of the light, switch, fan, cover, lock, scene and climate tiles from device rows `{id, kind, name, state, room?, on?, brightness?, percentage?, position?, locked?, mode?, current?, target?, min?, max?, unit?, pending?, unavailable?}`; `pending` and `unavailable` (or those `state` words) disable the tile; a tile runs the row's `actions[<command>]` or `action` (any schema action, the slider value joins the row as `value`). The bind may be a widget list (`size: "tiles"` widgets, each with its own data, same as `widget_card`) or the device rows themselves. `WidgetDescriptor.size` accepts `"tiles"`. Icons `grip-vertical` and `chevron-up` added (`repeat` and `repeat-1` already existed). Fix: the `media_shelf` sort select now writes its value for every option including the first (it used to clear the key on the first option, so the saved choice stayed); an unset key still shows the first option. Skipped: a `MenuStatus` for `DropdownMenu` (no natural slot).

## [ui-v0.5.565] - 2026-11-09

- KIT-QA-01 (visual QA of Home on a 375 px phone and desktop), additive. `Billboard` takes `kind` (and each slide may carry its own): the placeholder icon for a slide with no art, music a note, `podcast` a mic (new `SafeImage` kind), video a film (the default); the schema `billboard` node passes the row's `kind`. `StatusCard` washes the whole card with its kind's ink at about 8 percent over `--surface-2` (`statusCardSurface`), AA tested in both themes. The default `SettingsShell` is full bleed on a phone (the rail body's padding gives way below lg). `TabsList variant="bottom"` draws its active tab as a pill with no square outline (focus ring and roving focus unchanged). The Weather page's phone controls bar gives the search the flexible width, uses small icon buttons and a short "Search" placeholder. `DialogContent variant="flow"` sits under the safe area and the new `--phone-header-height` (3.5rem) on a phone, with a filled Close. A small tinted `SafeImage` cover (a row's art) shows the kind icon instead of oversized initials (the initials return from 6rem wide). `cardSizeGridTemplateColumns` caps the minimum track just under half the grid, so card-size grids (files, widget cards, Studio) keep two columns on a phone; carousels are unchanged.

## [ui-v0.5.564] - 2026-11-09

- PRO-LOOK-01 (pairs with spec-v0.1.351), additive. `Chip` `tone="quiet"`: a text-only pill with a hairline ring and no fill, lightly filled when selected, no check; schema `media_shelf` chips, search type chips and sort chips use it (`outline` and `surface` stay). `MediaShelf` `cardRadius="soft"` (schema `card_radius: "soft"`) draws tiles with the new `--media-soft-radius` (18 px). `SafeImage` `tintSeed`: an empty or broken picture becomes a soft tile tinted from a theme token chosen by the seed, with the first letters (or the kind icon); schema media shelves and music art pass the item's title, so songs and videos with no art no longer show a flat gray square. `StatusCard` attention reads amber in light mode: new `--status-attention-ink` and `--status-attention-wash` tokens (light, dark), with an AA contrast test and a test that the wash is amber, not gray.

## [ui-v0.5.563] - 2026-11-09

- STATUS-CARD-TINT-01. `StatusCard` kinds now differ by lead and tint, all theme tokens: progress lime ring (`--status-progress-ink`), waiting muted (`--status-waiting-ink`), done teal (`--status-done-ink`), attention amber, problem red, info blue (the existing `--tint-*` tokens). They were gray or white on neutral themes because progress and done used `--accent-app`, which is `--primary`. New tokens carry light and dark values and clear AA on their wash (tested). The `accent` prop no longer defaults to `"app"`: progress uses the lime token unless a consumer passes `accent="app"` or `accent="create"`. The bar takes its kind's ink. `JobProgress` follows through `StatusCard`. Exports `statusCardInk` and `statusCardWash`.

## [ui-v0.5.562] - 2026-11-09

- NOW-PLAYING-01, additive. The `Player` audio layout is a Spotify and Apple Music style Now Playing: a large square cover with a soft `--radius-card` corner over a static gradient from the cover's colors (`ArtGradient`, the AmbientGlow sampler, `--muted` fallback, no animation), the title and artist under it, the scrubber with elapsed and remaining time, a primary row of shuffle, previous, a large round play and pause, next and repeat, and a quiet tools row (like with the kit's pop, Up next, Lyrics, Transcript, Sleep timer, Share, speed, chapters, cast, and volume on wide screens only). The cover sits left and the controls right from `sm` up (the container variant from `@md`). The host-owned media element is adopted and parked exactly as before, so docking to the mini bar and back does not restart playback. New optional Player props: `shuffle`, `repeat` ("off" | "all" | "one", one draws a 1 badge), `onShuffle`, `onRepeat`, `liked`, `onLike`, `onQueue`, `onShare`; new copy keys `shuffle`, `repeatOff`, `repeatAll`, `repeatOne`, `like`, `unlike`, `share`. Passing `onShuffle` or `onRepeat` drops the default 15 and 30 second buttons (pass `skip` to keep them); without them the audio layout keeps those buttons. `MediaHost` gains optional `playMode {shuffle, repeat, onShuffle, onRepeat}` and `openQueue`, which an audio `player` node reads to draw shuffle, repeat and Up next. Lyrics now uses the mic-vocal icon. Video and mini layouts are unchanged.

## [ui-v0.5.561] - 2026-11-09

- PARITY-01 (pairs with spec-v0.1.349), additive. Player: `sleepTimer` (Off, End of episode, 5 to 60 minutes, live countdown, fades out unless reduced motion) with `onSleep("end" | "timer")`, where End of episode keeps `onEnded` and the Up next countdown from running; `skip {back, forward}` numbered seek buttons (also on a phone in the video layout); `transcript` lines with a Transcript button that swaps the art for the new `TranscriptPanel` (large text, current paragraph bright, others dim, tap to seek, search box); `doubleTapSeek`, `longPressSpeed` and `pip` switches (all default on, the existing behavior). New `TranscriptPanel`, `SleepTimer` and `ArtGradient` (static art-colour gradient from the AmbientGlow sampler, `--muted` fallback). Nodes: `player` sleep_timer, skip, transcript_bind and details_show `transcript` (a Transcript button opening the reader in a dialog or phone sheet), `media_shelf` sort, chips, item_avatar_field, pinned_field, up to 3 row_actions (also `track_rows`), `creation_header` backdrop `art_gradient`, `search` type_chips, and the `share` action (device share sheet, else copy a hub link). The details description already clamps to two lines with Show more. Icons repeat, repeat-1, timer, scroll-text. Stale PRESS-01 snapshots refreshed.

## [ui-v0.5.560] - 2026-11-09

- PRESS-01 one press feel, an idea from a review of an open-source dashboard theme, built our way. New tokens `--press-scale` (0.96), `--press-duration` (150 ms) and `--press-ease`, collapsing to no scale and no duration under `prefers-reduced-motion`. `Button` and the cover, climate, lock and scene tiles press through them (shared `PRESS` class in `utils`), and shelf cards (`--media-press-scale`) now read the same scale (was 0.98). New `formatTileNumber(value, { unit, maximumFractionDigits })` in `format` (locale-aware decimals; a degree or percent unit hugs the number); the climate tile shows its setpoint and current value through it.

## [ui-v0.5.559] - 2026-11-09

- Ambient glow is on by default. `Player` (video layout) and `VideoPlayer` draw the blurred backdrop without a prop, so Home gets it for free through the schema `NodeRenderer` (page JSON has no field for it and needs none). `ambient={false}` opts out. Never on the `mini` layout or an audio-only element; still honors prefers-reduced-motion (poster only) and stays silent on cross-origin or canvas errors. `Billboard` gets a Plex-style backdrop: a soft blurred color wash sampled once from each slide's art (new `still` mode of `AmbientGlow`: one sample, no frame sampling, no animation), drawn behind the words at 30 percent opacity under the scrim, so text keeps its theme-token contrast. `Billboard ambient={false}` draws none.

## [ui-v0.5.558] - 2026-11-09

- KIT-POLISH-2: `MediaTile` is `w-full` and follows its grid cell (Library and Studio song cards fill two to a row on a phone); `MediaCarousel` fixes the tile width itself (`w-44`, `sm:w-52`) for its horizontal track. The `MediaCarousel` heading is the sentence-case section heading (no all-caps, no font-black). Under the PRO look a pill tab strip draws no scroll-fade background, so the header shows no light patch behind Browse and Create on any theme. `Billboard` contained art (small or square, such as podcast covers) now fills the hero width, top-aligned, behind the scrim. `Chip size="strip"` is `shrink-0 whitespace-nowrap`. New opt-in `ambient` prop on the kit `Player` (video layout) and `VideoPlayer`: a blurred glow behind the player takes four colors from the poster and, while playing, a 16x9 sample of the current frame about once a second (1 s color transition). `aria-hidden`, poster only under reduced motion, silent on cross-origin or canvas errors; default off. Home turns it on.

## [ui-v0.5.557] - 2026-11-09

- TALK-04c: `CompanionAvatar` mouth shapes choose openness only from the level (A closed under 0.06, B, C, D; the round E and pursed F come only from `mouth.cue`), a shown shape is held 70 ms and opens at most two steps or closes one at a time, so shapes no longer flicker. While the mouth path is active the whole figure (still, mouth and eye crops) gets a subtle breathing, sway and drift, with a small nod on loud syllables, pivoting at the neck; `mouth.life` scales it (0 off, default 1). Still off under reduced motion, `animated=false`, a hidden page and the header size.

## [ui-v0.5.556] - 2026-11-09

- KIT-POLISH: `MusicTrack`'s queued line no longer talks about memory or room ("Waiting its turn. Your song starts soon."). The Favorite toggle (`VideoPlayer`) and the `MediaShelf` tile heart pop briefly when turned on (motion-safe only) and call `navigator.vibrate?.(10)` (guarded). The `Player` mini bar draws its progress as a hairline along its bottom edge instead of the top and takes an optional `swipeToSkip` (a mostly-sideways touch drag calls `onNext` left or `onPrevious` right; off by default, never fights `swipeUpToExpand`). `SheetContent side="bottom"` draws a small `aria-hidden` grabber at the top. Defaults remain unchanged except the hairline moving to the bottom edge.

## [ui-v0.5.555] - 2026-11-09

- TALK-04: `CompanionAvatar`'s `mouth` prop takes optional `shapes` (A to F crop pictures), `anchor` (fractions of the rest picture) and `cue` (the current shape letter from timed speech, or null; X draws no crop); without `shapes` it is unchanged. New optional `eyes` prop (`closed`, `half`, `anchor`, `random`) draws a blink every 3 to 6 s, only while the keyed still is shown during speech, never over a playing clip, never at the header size, and not under reduced motion. The kit draws every crop. Pairs with spec 0.1.348.

## [ui-v0.5.554] - 2026-11-09

- `PhoneNav` takes an optional `leading` button (`{ label, icon?, onClick, disabled? }`, icon defaults to `arrow-left`) drawn first in the bar. It takes one slot like `trailing`. Defaults remain unchanged.

## [ui-v0.5.552] - 2026-11-09

- PRO-LOOK-PHONE-FIX: the video `Player` box no longer shrinks below 16:9 (the control bar was clipped on a phone) and keeps a minimum height; `PromptBar` draws its error as an in-flow status row above the field (status-card problem tokens); `section` headings carry `data-slot="section-heading"` and drop the brand rule under `html[data-pro-look]`; the watch page action buttons scroll in their own strip while Edit stays pinned outside it. `media_shelf` `row_actions` take optional `show_when_field` and `hide_when_field` (also added to spec/ui/schema.json) and draw as ghost icon-only buttons in the PRO look; `circle-dot` icon added; `CreationHeader` studio heading is now `text-2xl font-semibold` sentence case and eyebrows drop uppercase. Defaults remain unchanged.

## [ui-v0.5.551] - 2026-11-08

- TALK-01: optional `mouth` prop on `CompanionAvatar` (`{ still, level }`). While speaking, the rest still is shown with the mouth picture crossfaded by the speech level; ignored under reduced motion or `animated={false}`. Defaults remain unchanged.

## [ui-v0.5.550] - 2026-11-08

- PRO-LOOK-KIT-02: accessible status card progress, phone player art sizing and transparent title controls, plus an optional leading Input slot; defaults remain unchanged.

## [ui-v0.5.547] - 2026-11-08

- PRO-LOOK-ART-01: gate fixed light-on-dark art foreground, muted text, track, scrim and overlay tokens behind `html[data-pro-look]`; default art values remain unchanged.

## [ui-v0.5.546] - 2026-11-08

- PRO-LOOK-TOKENS-01b: add gated PRO type, card radius, settings and sidebar surfaces, semantic Tailwind text utilities, and ease scaling.

## [ui-v0.5.545] - 2026-11-08

- PRO-LOOK-KIT-01h-1: add opt-in `ImageGeneration` status-card treatment, caller-supplied state words and accent; default rendering is unchanged.

## [ui-v0.5.544] - 2026-11-08

- PRO-LOOK-KIT-01g: add shared status card anatomy with opt-in Alert, JobProgress and recovery toast presentations; defaults unchanged.

## [ui-v0.5.543] - 2026-11-08

- PRO-LOOK-KIT-01f: add an opt-in labelled AppRail, complete the requested icon registry names, and show existing interactive controls in the kit gallery; defaults remain unchanged.

## [ui-v0.5.542] - 2026-11-08

- PRO-LOOK-KIT-01e: `CreationHeader variant="hero"` (art under the shell header row, scrim, `stats`, `accent`); `FullLayout` `headerSurface="glass-on-scroll"` and `headerOverArt`; new `useScrolled` hook; additive, defaults unchanged.

## [ui-v0.5.541] - 2026-11-08

- PRO-LOOK-KIT-01d (renumbered from 0.5.539, which was tagged by mistake and is never to be pinned): MediaShelf `headingStyle="section"`, `tileSize="pro"`, `bleed`, `cardRadius="card"`; tile overlay options; List `rowSize="media"`, `renderThumb`, `hover="surface"`; additive, defaults unchanged.

## [ui-v0.5.540] - 2026-11-08

- PRO-LOOK-KIT-01b (renumbered from 0.5.537, which was tagged by mistake and is never to be pinned): add optional chip, field, flat card, skeleton and empty-state tile styles; defaults unchanged.

## [ui-v0.5.538] - 2026-11-08

- PRO-LOOK-KIT-01c: PhoneNav `surface`, `inset`, `activePill` and `labels` options (glass floating bar, icon-only entries keep an accessible name); PromptBar `shape="pill"` and `accent="create"`; additive, defaults unchanged.

## [ui-v0.5.536] - 2026-11-08

- PRO-LOOK-KIT-01a: Button variant glass, sizes control and icon-control; additive, defaults unchanged

## [ui-v0.5.535] - 2026-11-08

- PRO-LOOK-TOKENS-01a: add additive type, spacing, surface, accent, motion, control and icon tokens derived from each Look; extend ease scaling and add 16-pair token resolution coverage.

## [ui-v0.5.534] - 2026-11-08

- PRO-LOOK-GALLERY-01: add `KitGalleryShowcase`, a scrollable baseline of existing kit parts, their states, token swatches and type/radius samples. Additive; all existing part defaults stay unchanged.

## [ui-v0.5.533] - 2026-11-08

- WEATHER-APPLE-LOOK pass 3: the Weather summary and advice row use the sky ink so they read on every sky; the Temperature/Precipitation/Wind switch has readable labels; one hourly strip on top (the duplicate is gone).

## [ui-v0.5.532] - 2026-11-08

- WEATHER-APPLE-LOOK pass 2: one full-bleed sky behind the whole Weather detail, glass tiles, a shorter phone header block, Apple tile order (Conditions, 10-day, then the grid), full-width Wind and Moon, glass bottom bar with room under the last tile.

## [ui-v0.5.531] - 2026-11-08

- WEATHER-APPLE-LOOK: on a phone the Weather page opens straight into the selected place (sky, big temperature, Feels Like, H/L, two-column tiles) instead of a list that needed a tap; a bottom control opens the place list. Clouds lose the hard flat shelf and get a feathered underside.

## [ui-v0.5.530] - 2026-11-08

- HOUSE-08b, additive. New device card Elements `FanTile` (spinning icon, speed follows the percentage, slider commits on release), `CoverTile` (fill follows position, open, stop and close), `ClimateTile` (dial with a rotating setpoint thumb, heat or cool glow, plus and minus buttons as the accessible control) and `RoomHeader` (master toggle, "N of M on" counter, then the room's tiles). `SwitchTile`, `FanTile`, `CoverTile` and `ClimateTile` show a pulsing pending ring; `LockTile` gains a hold-fill (a scaleX transform over 700 ms) while pressed. `LightTile` glow is capped near 30% opacity so the card stays readable. Motion is transform and opacity only, with `motion-reduce` fallbacks; every colour is a theme token. `SettingsRenderer` takes an optional `matrixRowSources` prop that supplies rows for the `house/exposure` matrix source (the grants grid). `DeviceCardsShowcase` shows every card. Spec: `settings-area` `matrix.rows` accepts `house/exposure` (spec-v0.1.344).

## [ui-v0.5.529] - 2026-11-07

- PhoneNav `docked` variant: 0.5rem side inset on the bar so the first and last entries and the active pill sit inside the screen edge. Height stays 49px; the bar, prompt-bar and transport offsets are unchanged.

## [ui-v0.5.528] - 2026-11-07

- NEWS-TODAY-PHONE: a phone story feed with topic chips that has something above it (a briefing row or shelf) now uses a flat layout: the header stays in the page flow so nothing sits under the menu button or companion, and the chips strip starts at the page margin, spans the full width and fades at the right edge. The in-the-bar chips look is kept when the feed is the first thing on the page. Also versions the docked PhoneNav variant that ui-v0.5.526 and ui-v0.5.527 shipped without a version bump.

## [ui-v0.5.523] - 2026-11-07

- WEATHER-SCENE-08 fix: the cloud shelf was cut with a mask-composite list (`intersect, add, ...`) that the browser computed as all `add`, so every cloud rendered as a solid rectangular slab. The soft puff mask stays; the flat bottom is now `clip-path: inset(...)` driven by a per-shape `--shelf`, with no mask compositing. (ui-v0.5.517 has the broken clouds; use this tag.)

## [ui-v0.5.522] - 2026-11-07

- PHONE-KIT-02: the phone `page-controls` row no longer pulls past the page edge and its buttons use the same round card look as the article toolbar.

## [ui-v0.5.521] - 2026-11-07

- PHONE-KIT-01: keep the mini player dismissible on phones, switch a playing billboard action to Pause, contain small billboard and article artwork, align related thumbnails, use two phone header rows with a `page-controls` slot for detail pages, show a failed block as one compact error row with no reserved height (AsyncState errorLayout="row"), and ensure an empty Up next sheet button is not drawn.

## [ui-v0.5.520] - 2026-11-07

- UI-ACTION-CAPS the result feed `actions` list takes up to 5 entries (was 4) and the Studio `export_result.actions` list up to 3 (was 2), so a second entry can post its own body through `call.args` (for example `{ surround: true }`). Additive: the schema and `spec/ui/schema.json` agree; 6 and 4 still fail. No per-action disabled hint was added.

## [ui-v0.5.519] - 2026-11-07

- UI-KIT-GAPS the kit gaps the audit's UI walk and the i18n slices found. `SettingsRenderer` keeps a fixed 20 px `data-slot="settings-saved"` line, so "Saved." appearing no longer moves the rows. `SettingRow` "Reset to default" (and the extra action link) wraps with `whitespace-normal` and carries a `title`, so the Spanish text is never clipped at 375 px; a settings `ItemTitle` takes `min-w-0 max-w-full line-clamp-2` and breaks long words, so a long label no longer runs under a Set or Not set badge. The `key` icon name is registered (the lucide `Key`, beside `key-round`). `SafeImage`: a class that sizes the tile (`size-full`, `w-`, `h-`) now beats the width and height hints, which had drawn the fallback box 320 px wide inside a 164 px tile and pushed the centred icon out of view. `FullLogo` takes `full` to show the whole wordmark below `lg` (it stays cropped to the 40 px mark by default, for the header and the rail). New `HeaderTitle` (icon and name for `useHeaderExtra`): the name wraps to two lines, breaks inside a very long word and shrinks to `text-base` on a phone, instead of cutting to "Recordator...". The phone story feed with topic chips: the shell bar now spans the row, so the avatar and settings button sit at the right and no longer cover the menu button, and the chips keep clear of them.

## [ui-v0.5.518] - 2026-11-07

- I18N-K1 the kit has its own message catalogs. The user-visible English in the files Home renders (about 1,170 messages across 150 files: the shell rail and drawer, the composer, thread and thread list, the settings renderer and fields, DataTable, the readers, the News feed, the schema renderer, track studio, weather and the rest) goes through `i18n._({ id: "ui.<English>", message })` from `@/kit/i18n`, which reads Lingui's global `i18n` (new peer dependency `@lingui/core ^6.6.0`) and shows English from a private instance when Home has loaded nothing. New `loadKitCatalog(locale)` (call before `i18n.activate`), `kitLocaleTag()`, catalogs `locales/{en-US,en-GB,es}/messages.po` with compiled `messages.ts`, and `src/kitLocales.ts` for the chains. The Spanish is machine-written by the household's own model and every entry is flagged `needs-review`; 13 entries (robot and similar protected copy) stay English. `formatRelative`, `dayHeading`, `formatBytes` and the absolute-time formatters follow the active locale through `Intl`. Exported English constants that held user text became functions or getters (`defaultTiers()`, `defaultPlayerCopy()`, `defaultMediaViewerLabels()`, `defaultDataTableSelectionLabels()`, `modelUsageColumns()`, `statusWords()`, `laneDefaults()`, `packageBindingRefused()` and `packageActionRefused()`, and others). New gate `src/i18nLints.test.ts` with a shrink-only `src/i18n-baseline.json` (kit parts Home never imports) and `src/i18n-allowlist.json`.

## [ui-v0.5.517] - 2026-11-07

- WEATHER-SCENE-08 picture polish, from an art review of real screenshots. Clouds: the authored puff tables of the design are restored (shrunk uniformly to fit the box with a 4 percent margin), the extra outer fade is gone, edges stay soft through the mask stops (86 percent near and mid, 62 percent far), bottoms are cut flat on a per-shape shelf (74, 78, 80 percent) with an intersecting mask-composite, opacities are near .96, mid .74, far .42, far clouds take a sky tint, and each cloud is painted by two pseudo-elements (a shaded body with a rim light, and an offset soft shadow). Overcast, rain and storm shade tokens are darker so grey reads on grey. Brighter picture: the flat scrim is only on compact and lite, the vignette starts at 62 percent, the text scrim is a corner gradient (to top right, 58 percent, alpha .50), and the sky caps are .50, .56, .58. Clear and partly cloudy day mid and bottom stops were lowered (.47 to .44 and .50 to .47 for clear, .47 to .45 and .50 to .48 for partly cloudy) to keep white text at 4.5:1; rain and storm day stops were raised by .04 and .05. Dusk and dawn get a violet-to-orange palette and a static horizon glow layer (twilight peak at --wx-t .5, a pale day horizon). Rain has near, mid and far streaks with a bright head (steady 22, heavy 32), snow ranges 2 to 11 px with soft pendulum flakes for the six largest, a haze layer and 36 flakes, and the sun is a 56 px disc (64 px at twilight, sitting at 66 percent down) with larger halos. The contrast proof now composes the corner text scrim, the variant-conditional flat scrim, the horizon layers and the real base gradient exactly as the CSS paints them.

## [ui-v0.5.516] - 2026-11-07

- WEATHER-SCENE-06 orchestration and the UI half of WEATHER-SCENE-07. A shared `useSceneRunning` (one IntersectionObserver with a 100px margin, plus tab visibility) pauses every weather animation off screen or in a hidden tab; the `running` prop still overrides it for tests. A change of condition now cross-fades: the old group fades out in 400 ms and unmounts at 500 ms, the new one fades in over 800 ms after 300 ms, and clouds persist (extra clouds fade out over 1.2 s). Reduced motion (the OS setting and calm mode) no longer removes the animation: a scoped exception freezes each loop mid-cycle so the still frame shows clouds, rain, flakes, the pile and stars. Per-variant animation budgets are tested (full 90, wide 110, compact 50, lite 24); compact stars are capped at 30, lite shows no corona, no pile and stars only on star classes. `AnswerBlock` passes the weather block's `sunrise`, `sunset` and `wind_speed` (as `wind`) to the card so the sky follows the real sun and wind. `paused` is documented as deprecated for `variant="lite"`, and the props and budgets are documented on `WeatherSky`.

## [ui-v0.5.515] - 2026-11-07

- WEATHER-SCENE-05 lightning: storms now strike at random (first strike 1.5 to 6 s in, then every 6 to 18 s, one in four a double at least 1 s apart, so no flash repeats more than three times a second). Each strike plays one of three authored 20-segment bolts at a random spot, a sky sheet and a cloud-light overlay, with an optional small thunder jolt (`thunderJolt`, on for full and wide). The old fixed-loop `flash` and `bolt` and their `wx-flash` and `wx-bolt` keyframes are gone. Strikes stop when the scene is not running, paused, unmounted, or under reduced motion (which shows a still bolt). The sun and moon position is clamped to 12 to 88 percent across and 14 to 70 percent down so the disc is never cut by the card edge, and the snow pile now fades in from a transparent top.

## [ui-v0.5.514] - 2026-11-07

- WEATHER-SCENE-04: replace rotating sun rays with a breathing radial corona, render `MoonDisc` from date-derived phases, and add phase-aware light placement and night-scaled star fields.

## [ui-v0.5.513] - 2026-11-07

- WEATHER-SCENE-03 fix: the snow container had no CSS, so it collapsed to zero width and every flake sat at the left edge. It now fills the sky (`inset: 0`), and a test checks that every `*-field` wrapper in the sky has a sizing rule.

## [ui-v0.5.512] - 2026-11-06

- WEATHER-SCENE-03 precipitation and fog: intensity and area-scaled rain pools, per-drop splashes, depth-based snow with a settling pile, and three soft token-colored fog layers.

## [ui-v0.5.511] - 2026-11-06

- WEATHER-SCENE-02 cloud fix pass: circular soft puff masks fit inside each silhouette, cloud widths scale with the sky container, cloud bottoms stay above the text area, and night and twilight tints meet the palette limits in every theme.

## [ui-v0.5.510] - 2026-11-06

- WEATHER-SCENE-02 clouds: the hand-placed blob stacks (and their `filter` blur) become mask-image clouds in three depth layers (far, mid, near) with three silhouettes, phase-tinted by new `--weather-*-cloud-*` tokens in all three theme blocks, per-class and per-variant counts, drift that always enters and leaves off the card, and wind-driven retiming at each cloud's next iteration. (ui-v0.5.509 was tagged by mistake on an old commit and is unusable; use this tag.)

## [ui-v0.5.508] - 2026-11-06

- WEATHER-SCENE-01 fix: the sky gradient's `color-mix` calls had the mix percentage after a comma, which is invalid CSS, so every sky fell back to the registered navy. The percentage now follows the second colour, and a test checks the shape of every `color-mix` in the sky rule.

## [ui-v0.5.507] - 2026-11-06

- WEATHER-SCENE-01 scene foundation: phase-aware sky palettes, time-derived elevation and light positioning, sky-owned gradient and scrims, and WMO intensity mapping. Clouds, precipitation, and orchestration remain on their existing behavior.

## [ui-v0.5.506] - 2026-11-06

- CAPTION-01e fix. `LyricsList` with `renderLine` now draws each line in a plain container instead of a button. A text box inside a button cannot take focus or typing in a real browser, so the transcript editor could not save. Lines without `renderLine` are unchanged. Tests: the custom line is not inside a button; plain lines still are.

## [ui-v0.5.505] - 2026-11-06

- CAPTION-01d: add native WebVTT tracks and captions copy forwarding to `VideoPlayer`, plus speaker labels, literal case-insensitive highlighting, and a custom line renderer to `LyricsList`. Defaults and timed lyric behavior stay unchanged.

## [ui-v0.5.504] - 2026-11-06

- STYLES-04 fix. `prompt_bar` `style_suggest` read only `{ rows }`, but the package data route answers a bare list, so no chip ever showed on a real page. It now accepts both. Test: a bare list shows the chip.

## [ui-v0.5.503] - 2026-11-06

- STYLES-04 (needs spec-v0.1.329), additive, every default unchanged. `prompt_bar` gains `style_suggest` `{ rows, style_state?, character_state?, max? }`: up to two removable "Style: <name>" or "Character: <name>" chips under the prompt, from a bound list of `{id, name, kind}`. The bar asks about 500 ms after typing stops (3 or more characters), ignores stale and failed answers, and never replaces a value the person chose by hand. A chip left on sends its id under `style_state` (default `style`) or `character_state` (default `character`); a removed chip sends nothing and stays away for that prompt. Those keys stay out of the address. `PromptBar` gains `suggestedStyles` and `onDismissSuggestion`. Tests in `schema/promptBarSuggest.test.tsx` and `elements/prompt-bar-suggested.test.tsx`.

## [ui-v0.5.502] - 2026-11-06

- HOUSE-08a. Adds platform-neutral device cards `LightTile`, `SwitchTile`, `SceneTile` and `LockTile` (hold to confirm, with a Confirm button alternative) and a `DeviceCardsShowcase`. Props are plain values and callbacks, so any smart-home source (Home Assistant, HomeKit, SmartThings or a later one) can feed them. Transform and opacity motion only, with reduced-motion fallbacks; a light's own colour comes in as the `swatch` prop.

## [ui-v0.5.501] - 2026-11-06

- `JobProgress` gains `notes` (plain text lines under the bar) and `actions` (named buttons beside Cancel) so a job card can show a short plan and Go, Resume or Redo. (ui-v0.5.500 was cut on a commit whose package version was still 0.5.499 and is unusable; use this tag.)

## [ui-v0.5.499] - 2026-11-04

- VIDEO-STUDIO-12. Removes the `VideoPlayer` action `sheet` (K7: `sheet` and `onSubmit` on `actionItems`, the `VideoPlayerSheet*` types and their exports); it never had a user once VIDEO-UI-08 was dropped. Every other prop is unchanged.

## [ui-v0.5.496] - 2026-11-03

- MUSIC-GEN-20b and MUSIC-GEN-20c (home `docs/design/music-generation-2026-10-17.md` 18.5a and 18.5b), additive, every default unchanged. `TimedLyricLine` gains `words` (per-word times; the active line wipes word by word with theme tokens, plain under reduced motion) and `secondary` (a translation or pronunciation line under the line). The active line lights `LYRIC_LEAD_S` (0.55 s) early, never steps back except on a seek over 0.75 s (`nextActiveIndex`), and a kit `Progress` count-in shows over the last 3 s of a gap of 2 s or more. Tests in `elements/lyrics-list.test.tsx`.

## [ui-v0.5.495] - 2026-11-03

- VIDEO-LORA-09 (needs spec-v0.1.320), additive. A `prompt_bar` chip with `private: true` keeps its choice out of the page address (`SchemaPage` leaves it out of the address mirror, as it does a search box's text); it stays in page state and in the submit item. Test in `schema/promptBarStyles.test.tsx`.

## [ui-v0.5.494] - 2026-11-03

- VIDEO-LORA-09 (needs spec-v0.1.319), additive. The `prompt_bar` node accepts up to ten chips (was six). No other change.

## [ui-v0.5.493] - 2026-11-03

- VIDEO-LORA-09 (needs spec-v0.1.318; `UI-DECISIONS.md` row first; home `docs/design/video-loras-2026-11-02.md` 6.2 and 6.4), additive, every default unchanged. `prompt_bar` chips gain `locked` (the cards chip ends with the one `LockTile`, which opens the page's `AdultLockProvider` dialog), `enabled_tiers` and `disabled_reason` (at a level outside the list the chip is drawn disabled, shows its one plain line under the cards, and sends nothing in the submit item; a bar with no level segment counts as Standard) and `quiet_value` (while that value is chosen the chip adds nothing to its group's summary). Options gain `note`, one plain line shown under the chip's cards while the option is chosen. `PromptBarChip` has `disabledReason` and `quietValue`, `PromptBarOption` has `note`; a new private `ChipCards` draws the cards and the line in every layout (popover, sheet, flat). Tests in `schema/promptBarStyles.test.tsx`.

## [ui-v0.5.492] - 2026-11-02

- `MusicTrack`: the edit dialog fits a phone screen. Its content column no longer grows past the dialog and the tab row scrolls sideways instead of clipping. No prop changes.

## [ui-v0.5.491] - 2026-11-02

- `MusicTrack`: optional `editOpen` and `onEditOpenChange` let a host open and close the edit dialog (to close it once a change is sent). Without them it keeps its own state as before; additive.

## [ui-v0.5.490] - 2026-11-02

- `MusicTrack` (`elements/music-track.tsx`): the pencil's edit panel (Remix, New cover, Full song, Quality, Stems, Details) opens in a dialog instead of a 22rem popover, so the tabs and fields have room to read and type. Same props (`editModes`, `editContent`, `editLabel`, `editPanelLabel`, `defaultEditOpen`); the trigger button is unchanged. Test updated beside it.

## [ui-v0.5.489] - 2026-11-02

- `DestructiveConfirm` (`primitives/DestructiveConfirm.tsx`) is now a modal dialog (kit `AlertDialog`) instead of an inline bordered block, so every delete, remove or discard confirm in every app looks and behaves the same. Same props; a caller still mounts it while the question is open. Escape or a click outside cancels (not while busy). Not additive in look, no prop changes, so no caller edits are needed. Test beside it.

## [ui-v0.5.488] - 2026-11-02

- VIDEO-SETTINGS-07 (`UI-DECISIONS.md` row first; home design `settings-media-2026-11-02.md` section 7, kit gap G1), additive. New `PhraseListField` (`settings/PhraseListField.tsx`): free-text chips on the vendored `ComboboxChips` with no option list; props `label`, `help`, `value`, `onChange`, `addLabel`, `maxItems`, `maxItemChars`, `maxTotalChars`, `disabled`, `invalid`. Enter or a comma adds, a paste splits on newlines and commas, Backspace on an empty input removes the last chip, blur adds the pending text, each chip has a "Remove <phrase>" button. Duplicates (any letter case), over-limit phrases and a full list are refused with one plain line and the text stays to fix. A live count line ("120 characters each, 400 in all (n used)") and a polite status region announce adds and removals. New `PhrasePairsField` for avoid with say instead (two inputs, Add, a list of rows with Remove; the avoid side must be unique; both sides count toward the total). Story `PhraseListFieldShowcase`. No spec change: Home draws these inside the Style editor dialog, not from a settings key.

## [ui-v0.5.487] - 2026-11-02

- VIDEO-STUDIO-05 (needs spec-v0.1.315; home design `video-studio-2026-11-02.md` K3, the editing half), additive. `TrackStudio` gains trim handles (two named sliders on the selected piece; pointer drag or arrow keys, 0.1 s, Shift 1 s; a trim cannot pass the source's own end), Split at playhead (also `S`), Delete piece (also Delete; the video lane closes up), Add a clip, Add a voice, Add music (through `onAdd`, with the limits of six clips, two voices, two songs and 60 s, each refused with one plain line), moving a voice or music piece by drag (snaps to other edges within 8 px) or Alt+arrows, the Fades, Crossfade (a cut or 0.3 to 1 s, shown as a hatched overlap) and Level (the five `MIX_LEVELS` balances) panels with Reset, Undo and Redo (Ctrl or Cmd Z; a drag or a slider is one step), Make more buttons, Export as a new clip (disabled until something changes, or with a reason) handing the host the plan `{ version, film_s, video, voice, music }`, and the export job's card in the monitor's place with Keep editing. After a split or delete focus moves to the piece now selected. `track-studio-edit.ts` is the pure editing model. The schema node maps `handlers`, `make_more` and `export_result` (`DispatchOptions` gains `onReply` and `onError`, so a `call` reply can come back to the node). On a phone the panels are one card with a four-way choice.
## [ui-v0.5.486] - 2026-11-02

- ADULT-LOCK-07 (`UI-DECISIONS.md` row first; defect found by the ADULT-LOCK-03b and -06 agents), additive, every default unchanged. `AdultLockDialog` and `AdultLockProvider` take `credentialKind: "passcode" | "password"` from the host. `password` draws the kit `Input` (masked, autocomplete off, Enter submits) with a show/hide button instead of the digit boxes, in the word "password"; the field goes back to masked after each try. The host callback, failure lines and lockout countdown are unchanged. The code landed on main earlier (commits ed8758f and 410f00a); the tags cut for it then (ui-v0.5.483, ui-v0.5.484) carry the wrong package version: pin ui-v0.5.486 or newer, never those two.

## [ui-v0.5.485] - 2026-11-02

- VIDEO-STUDIO-04 (needs spec-v0.1.314; `UI-DECISIONS.md` row first, with the Kibo, `@xzdarcy/react-timeline-editor` and wavesurfer.js re-check; home design `video-studio-2026-11-02.md` K3 and K4, playback half), additive. New Element **`TrackStudio`** (`elements/track-studio.tsx`) and schema node **`studio`** (`schema/StudioNodeView.tsx`): the monitor, a ruler, three lanes (Video, Voice, Music) with a thumbnail strip and waveforms drawn inside the Element, one playhead (drag the ruler, arrow keys, Home and End), the transport (Play, Back to start, Loop, Zoom, the time), per-lane Level, Mute and Solo, and the Volume panel (Level in dB, Lower under speech) for the selected piece. The preview is client side and renders nothing (`track-studio-engine.ts`): one `<video>` is the clock and the monitor; each voice or music piece is an `<audio>` element (at most four); Web Audio gains carry lane level, mute, solo, piece level, fades and the sound of a crossfade as linear ramps; audio elements are compared with the clock every 250 ms and corrected past 120 ms; it cuts where the export dissolves, and says so. `track-studio-model.ts` is the pure timeline math (layout, ripple, crossfade overlap, level and fade curves). Peaks (`decodeAudioData`) and thumbnails (a scratch video drawing 96 by 54 frames) are made inside the Element. Relock (K4): a `locked` row draws ONE `LockTile`; an open clip that becomes locked, or a page that closes, stops every element, removes every `src`, calls `load()`, removes the video, closes the audio graph, aborts every fetch and drops every peak, thumbnail and edit (nothing is kept in storage, the URL or a cache). Studio tokens only; reduced motion: the Element animates nothing. `tokens.css`: the transport sticks above PhoneNav on a phone. Measured in a real browser in `docs/dev/videos-studio.md` of Home (VIDEO-STUDIO-07 records them); numbers are in the landing report.

## [ui-v0.5.482] - 2026-11-02

- VIDEO-STUDIO-08 (found building the Home Create page; a token on the existing studio scope, no new part, every default unchanged). `[data-surface="studio"]` sets `--prompt-panel-offset: 14rem` (the plain page's 8rem plus the pane padding and the studio header), so a side-by-side prompt panel under the studio header scrolls inside itself and its pinned Generate stays inside a 900 px window at 1440. Measured in a dev hub: panel bottom 956 px before, 860 px after.

## [ui-v0.5.481] - 2026-11-02

- ADULT-LOCK-06 (home `docs/design/video-loras-2026-11-02.md` 3.10; `UI-DECISIONS.md` row first), additive, every default unchanged. `AdultLockDialog` takes `title`, `description` and `actionLabel`, so the same modal, passcode field, lockout countdown and plain failure lines also serve the creator's confirm before removing the Adult lock (a fresh passcode for one action). Without them the dialog reads as before.

## [ui-v0.5.480] - 2026-11-02

- ADULT-LOCK-03b (found building the Home host; `UI-DECISIONS.md` row updated first; home `docs/design/video-loras-2026-11-02.md` section 3.9 item 2), additive, every default unchanged. The schema nodes' picture rule (`localPicture`, `RowMedia`) accepts a `blob:` object URL of the page's own origin besides a same-origin path: an unlocked adult-only picture or clip is fetched by the host with the proof header into a Blob (a header cannot ride on `<img src>` or `<video src>`) and the row carries that URL. Any other scheme, host or origin is still refused. The `player` node passes `mediaSession={false}` to the `Player` for a row with `adult_only: true`, so no title or artwork reaches the Media Session.

## [ui-v0.5.479] - 2026-11-02

- VIDEO-STUDIO-03 (needs spec-v0.1.312; `UI-DECISIONS.md` row first; home design `video-studio-2026-11-02.md` K2 and K5), all additive, every default unchanged. `CreationHeader` and the `creation_header` node gain `variant: "studio"`: an optional `eyebrow` (small uppercase tracked line), the title as a huge bold uppercase heading, the row's art at the start (drawn by `Cover` bare), and `secondary` (quiet pill) then `primary` (the lime pill) at the end; no creator line, date, description or visibility chip. `locked` (`fields.locked` on the node, default `locked`) draws no art, eyebrow or title and keeps the actions. `MediaShelf` (`headingStyle`) and `ResultFeed` (`headingStyle`), with `heading_style: "eyebrow"` on `media_shelf` and `result_feed`, draw the heading, the day group labels and the feed's filter labels as a small uppercase tracked muted line (new `eyebrow` class in `surfaces.tsx`). Opened at 1440 and 390, light and dark.

## [ui-v0.5.478] - 2026-11-02

- VIDEO-STUDIO-02 (needs spec-v0.1.311; `UI-DECISIONS.md` row first; home design `video-studio-2026-11-02.md` K1 and K1b): the studio token scope `[data-surface="studio"]` in `tokens.css`, the Music look for the Videos pages. Dark (the `dark` class, or the device's dark when no class is set) is the Music app's near-black neutrals and lime `--primary` whatever `ui.look` is selected; light is a soft grey page, white cards and a deeper lime (`#648e00`, near-black label 4.9:1, 3:1 or more against the card and the slider track, so the slider fill and the focus ring pass). It sets the surface, text, border, primary, ring and kicker tokens and maps `--surface-page`, `--surface-card`, `--surface-pane`, `--surface-sidebar` and `--surface-stage` onto the same steps, so a part that reads them (the kit `Card`) follows the pane; Music's own utility leaves those navy. The ease "more contrast" setting still applies inside it. The `page` node takes `surface: "studio"` (`PageNode.surface`): its body draws as one pane carrying `data-surface="studio"`, rounded from `lg`, full bleed on a phone, default unchanged. New `studio-surface.test.tsx` (contrast of every text token on every studio surface, label on the lime pill, ring and fill against card, page and track, dark values equal Music's, the pane on and off); `text-opacity-contrast.test.ts` now covers both studio values. Opened at 1440 and 390, light and dark, with and without a look, beside the Music pane.

## [ui-v0.5.477] - 2026-11-02

- ADULT-LOCK-01 (needs spec-v0.1.310; `UI-DECISIONS.md` row first; home `docs/design/video-loras-2026-11-02.md` section 3.8), all additive, every default unchanged. New `elements/adult-lock.tsx`: `LockTile` (one button named "Locked items. Press to enter your passcode." with a lock icon, the words "Locked items", and a decorative spinner while `making`; `shape` fill, card or row picks its box; tokens only), `AdultLockDialog` (the kit `Dialog` and `PasscodeInput`, focus on the first box, plain failure lines for a wrong code, a lockout with a countdown, an unreachable host and a person with no passcode set), `AdultLockProvider` (holds the proof in React state only, never storage, a cookie or a URL; a polite live region says "Unlocked" and "Locked items hidden"; host callbacks `unlock(passcode)` returning ok, failed or locked_out, `onRelock`, `onUnlocked`), `useLockProof()` (`unlocked`, `proof`, `requestUnlock`, `relock`), and the helpers `collapseLocked` and `isLockedRow`. The locked state: `MediaShelf` (`isLocked`, `isMaking`, `onUnlock`; also `media_shelf` `locked_field` and `making_field`), `ResultFeed` entries `{ key, locked: true, making? }` (also `result_feed` `fields.locked` and `fields.making`), `VideoPlayer` `{ locked: true }` (renders the tile, loads nothing; the unlocked props are now exported as `VideoPlayerProps`), `OptionCards` and `PromptBar` chip options `{ locked: true, making? }` (one tile outside the radio group; never in a dropdown), and `LockedSettingRow`. A locked row is dropped unread: no key, label, caption, picture, tag or count reaches a callback or the DOM, even from a host that forgot to redact. `MediaItemRef` gains `adultOnly`, with `refuseAdultOnly()` and `ADULT_ONLY_PAGE_ONLY`; the kit never hands an adult-only item to the host's `mediaFor` and the `play` action refuses a row with `adult_only: true`.

## [ui-v0.5.476] - 2026-11-02

- Fix (found building VIDEO-UI-15 in Home): a Style popover that opens to the right of a left panel (the wide Look and Camera popover at 1440 px) was wider than the room left, so its right edge ran off the screen. Its width is now also capped at the room Radix reports (`--radix-popper-available-width`), default and wide size alike. No prop or default changes.

## [ui-v0.5.475] - 2026-11-02

- VIDEO-UI-14 (needs spec-v0.1.308; home design `video-create-feel-2026-11-02.md` items 2, 6 and 8): the media-first feed, all additive, every default unchanged. `VideoPlayer` gains `caption` (false drops the caption under the clip; the prompt stays its accessible name), `badges` (short strings on the picture's top edge, any status), `chrome: "overlay"` (Favorite top end, a Play button bottom start, the icon row bottom end, all over a `ready` or `draft` picture on `--art-overlay` and `--art-foreground`; the native controls appear while playing) and `actionsReveal: "hover"` (the icon row of `ready` and `draft` shows on hover and on keyboard focus anywhere in the player, always on a touch device; the notice, progress, Stop, the failed reason and Try again never hide). `ResultFeed` and the `result_feed` node gain `look: "media"` (the newest entry wide at `xl`, the rest in a grid that is two columns only while the feed's own pane gives each at least 320 px, by a CSS container query on the feed, never the window; tags and the Start frame chip move onto the picture as badges; the feed's own words paragraph under the player is the one caption) and `filtersPresentation` / `filters_presentation: "popover"` (one View button, with a count of what is on, opening the same controls in a popover, or in the kit `Drawer` on a phone). New `LoopPoster` primitive and `media_shelf` `media_loop` with `item_loop_field`: a muted looped clip over each poster, playing only while the tile is in view, poster only under reduced motion. `ActionRow` takes a `className`. Opened at 1440 and 390, light and dark.

## [ui-v0.5.474] - 2026-11-02

- VIDEO-UI-13 (spec-v0.1.307, additive, defaults unchanged): `PromptBar` chips gain `trigger: "banner"` (a popover group's trigger becomes a 16 by 6 poster banner: the chosen card's picture on `--art-scrim`, the group's names, the chosen words, a Change pill; the group name shows above it) and `popoverSize: "wide"` (a 760 px popover, each card chip its own section, `OptionCards` `columns: "six"`: six to a row from 640 px, three below). `SplitView` (main and aside) gains `mainSurface: "stage"`, the main column as a recessed pane on the new token `--surface-stage` (`data-surface="stage"`). New token `--surface-stage` in `tokens.css`: `#e8edf4` in light, `#02070e` in both dark blocks, one step darker than `--surface-page`, never the raised `--surface-pane`, with contrast tests (`surface-stage.test.ts`, `contrast.test.ts`, `text-opacity-contrast.test.ts`). The schema node passes `trigger`, `popover_size` and `main_surface` through. UI-DECISIONS has the row.

## [ui-v0.5.473] - 2026-11-02

- VIDEO-UI-12, with spec 0.1.306 (`UI-DECISIONS.md` row first): `SplitView` `asideWidth: "wide"` (420 px at `lg`, `data-aside-width`), `PromptBar` `fieldSize: "large"` (a five row box, not in the phone dock), reference `placement: "tile"` with `hint` (a full-width dashed tile in the box; the chosen file shows as the named thumbnail with a remove control), `TierSegment` `presentation: "cards"` with `details` (three cards: label, hint as the promise, time words; a disabled level shows its reason as visible text) and `PromptBar` `submitDetailPlacement: "in_button"` (the time as the second line inside a 64 px button, which keeps the label as its name and the time as its description). The `split_view` and `prompt_bar` nodes pass them from `aside_width`, `field_size`, `references[].placement` and `hint`, `tier.presentation` and `submit_detail.placement`. Every default is unchanged.

## [ui-v0.5.472] - 2026-11-02

- `media-tiles` moves from `src/elements/` to `src/ui/` (it is a set of building blocks like `button`, not a page Element, so Home's wrapper lint does not treat a page that composes it as a wrapper). Import `@maipai/ui/src/ui/media-tiles`. Same exports as ui-v0.5.471, which is now unused.

## [ui-v0.5.471] - 2026-11-02

- New Element file `media-tiles` (additive, no spec change): `Cover` (a real picture, or three soft hue lights drawn from the id with the title in big type), `MediaTile` (tall tile with hover lift, play overlay, glass pills, shimmer while busy, progress bar), `MediaCarousel` (snapping row with arrows), `GlassPill`, `Shimmer`, and `seedOf`/`coverVars`. (`ui-v0.5.470` was cut one commit early with the version still 0.5.469; do not pin it.)

## [ui-v0.5.469] - 2026-11-02

- VIDEO-UI-04 realignment (no spec change; `ResultFeedNodeView` only): `result_feed` entries now pass the real `VideoPlayer` API that VIDEO-UI-02 shipped (ui-v0.5.467). The built-ins go in as `onStop`, `onRetry`, `onMakeAnother`, `onRender`, `onAnotherStill`, `onEditWords` and `onFavorite` with `controls.<name>` carrying `starts` and the K8 `disabledReason` (`makeAnother`, `anotherStill`, `editWords` are the camelCase of the schema's `make_another`, `another_still`, `edit_words`); extra `actions` become `actionItems` (`when`, `starts`, `disabledReason`, `icon`, `onSelect`) instead of hand-built buttons; the host's `makingNotice` goes to `notice`; `actions_variant` and `actions_inline` map to `actionsVariant` and `actionsInline`; entries use `size="lg"` (768 px) and a `draft` row draws its still (the `poster` field). Before this, the guessed prop names (`disabledReasons`, `onRender` and the rest) were ignored by the Element, so K8 disabled nothing and drafts drew no still or actions. Additive; the node's schema and the `ResultFeed` Element are unchanged.

## [ui-v0.5.468] - 2026-11-02

- VIDEO-UI-03 (needs spec-v0.1.305): `PromptBar` and the `prompt_bar` node gain `placement: "panel"`. Inside a side-by-side `SplitView` (`lg`, 960 px, and up) the bar is a rounded pane whose body scrolls inside itself with Generate and its detail line pinned in a foot; inside a stacked one it is a bottom dock (the box, a round Options button, a round Generate) fixed above the phone nav, with the controls in a bottom sheet (three picture cards to a row, Generate fixed at its foot). `SplitView` (main and aside form) now exposes its layout through `SplitViewLayoutContext` and `useSplitViewLayout()`, and takes `asideSide: "start"` (node `aside_side`); the bar runs no media query of its own, and outside a `SplitView` `panel` draws as `inline`. New: `suggestions` idea chips while the box is empty; `submit_detail` (a time, never credits); chip `presentation: "popover"` with `group` (one Style trigger with two thumbnails and the chosen words, a popover, a sheet on a phone); `fold` (More settings); reference `placement: "in_field"` (the Start frame as a named thumbnail with a trash control inside the box) and the kinds `audio` and `video`; `starts` with the new optional `MediaHost.makingNotice(kind)`, whose line becomes the bar's `disabledReason`. K6: the node bar now also follows page state that changes while it is mounted (a Remix navigation refills words, chips, tier and references), not only its first render. `OptionCards` takes `columns: "three"`, `OptionThumb` is exported, `MediaHost.pickMedia` accepts the new kinds, `PhoneNav` stamps `data-floating`, and tokens.css gains `--prompt-panel-offset`. Default placement is unchanged.

## [ui-v0.5.467] - 2026-11-02

- VIDEO-UI-02 (K1, K7; no spec change, the generic `player` is untouched): `VideoPlayer` gains, all additive with defaults unchanged: a `draft` status (the `still` plus built-in `onRender`, `onAnotherStill`, `onEditWords`, and `onStop` as Cancel); `controls` giving every built-in (stop, retry, makeAnother, render, anotherStill, editWords, favorite) a `disabledReason` and a `starts` marker (`data-starts`; Retry, Make another and Render default to `video`, Another still to `picture`); `actionItems` with per-action `when` (default `ready`), `disabledReason`, `starts`, `placement` and K7 `sheet` (`number`, `text`, `clips` fields, validated, values returned to `onSubmit`); `actionsVariant="icons"` (label as accessible name and tooltip; a disabled action keeps a focusable wrapper that shows its reason); `actionsInline` with a More menu (at most 8 actions in all); a Favorite toggle (`favorite`, `onFavorite`, `aria-pressed`) at the end of the row; a new `notice` line shown in every status (`hint` stays live-only); `size` (`default` 576 px, `lg`, `xl`, `full`). New `scissors` icon. Shared parts in `video-player-actions.tsx`; story `VideoPlayerShowcase`.

## [ui-v0.5.466] - 2026-11-02

- VIDEO-UI-04 (K9, K10; needs spec-v0.1.304): new `ResultFeed` Element and `result_feed` schema node. A newest-first feed of a package's rows: each entry shows its words, tags and reference chips (a Start frame chip with its thumbnail) above one `VideoPlayer` (queued, generating, ready, failed, cancelled, and `draft` once the player draws it, VIDEO-UI-02); a filter bar (switches and selects that write page state the binding reads as `$state.<name>`); `DayDivider` headings with a count ("Today, 5 clips"), or the words while a toggle marked `group` is on. The player's built-in Stop, Try again, Make another, Render, Another still, Edit words and Favorite are mapped from `handlers`; only extra buttons are `actions` (with `when`, default ready). `starts` on a handler or action is K8: it reads `MediaHost.makingNotice(kind)`, disables the action and passes the line as the player's `notice`. `poll_while` is required and fixes the stale-entry bug at the source (`ui/src/schema/feedPolling.ts`): while any row is queued or generating, only those rows' own records are re-read every 3 s (`FEED_POLL_INTERVAL_MS`), polling stops when none is running, a hidden tab waits and re-reads at once when shown, and a settled job refreshes the list once. Tests use fake timers. The player props VIDEO-UI-02 adds (`status: "draft"`, `onRender`, `onAnotherStill`, `onEditWords`, `onFavorite`, `favorite`, `notice`, `disabledReasons`, `actionsVariant`, `actionsInline`) are passed by name and ignored by the current `VideoPlayer`. Additive; no existing part changes.

## [ui-v0.5.465] - 2026-11-02

- VIDEO-UI-05 / K12 (needs spec-v0.1.303): `media_shelf` gains `group_by_field` (day groups in grid layout, each headed by the shipped `DayDivider`, "Today, 5 clips", then "Yesterday", then "Fri, Oct 30"; `group_noun` sets the counted word), `size_control` (the shipped `CardSizeSlider` above a grid, tile size through `--maipai-card-size`, two columns kept on a phone where the slider is hidden) and `favorite` (`{field, action}`, a heart toggle on each tile: a pressed button beside the tile button, turns at once, sends the row with its new value, and the refresh brings the stored value). `MediaShelf` takes the matching props `groupBy`, `sizeControl` and `favorite`. All optional; a shelf without them draws exactly as before. Opened at 1440 and 390 in both themes.

## [ui-v0.5.464] - 2026-11-02

- MUSIC-TILES-01: `MediaShelf` frameless rail (`variant="plain"`) honours `density="compact"` (tiles 44% wide on a phone, about four and a fifth from 640, about six and a third from 1280; the default is unchanged). `TopResultCard` title wraps to two lines instead of being cut to one. No spec change.

## [ui-v0.5.463] - 2026-11-02

- MUSIC-STUDIO-EDIT (needs spec-v0.1.301): new `Album` Element (Apple Music / Spotify shape: large rounded cover, title, band, round play button, numbered track list whose number turns into a play icon on hover) and new `SongStyleCard` Element, both with answer-block kinds `album` and `song_style`. Every generation card now has an edit mode as props: `Band`, `Album` and `SongStyleCard` take `editable` (shows an Edit button), `defaultEditing` and `onEdit(patch)`; edit mode makes name or title, blurb, look, sound and style tags fields (the album also moves, removes and re-covers tracks; the style also has instrumental, tempo, key and length), and Save reports only the changed fields. The answer block reports `edit_band`, `edit_album`, `edit_song_style` and `play_track` through `onAction(blockId, action, detail)` (the new optional third argument carries the patch). Shared parts live in `music-edit.tsx`. Existing cards draw as before.

## [ui-v0.5.462] - 2026-11-02

- VIDEO-CREATE-02 U1 (needs spec-v0.1.300): `prompt_bar` chips take `variant: "cards"` (new `OptionCards` Element: a radio group of picture cards, arrow keys move the choice, Space or Enter selects, accent border through the primary token, visible focus ring, sideways scroll on a phone, an optional muted looped inline video per option that plays on hover on a wide pointer screen and while in view on a phone, first frame under reduced motion) and options take `media`. `prompt_bar` takes `references` (dashed square slots, thumbnail and remove control when filled, file id written under `state` into the submit item). `MediaHost` gains the optional `pickMedia` and `assetUrl`. All additive.

## [ui-v0.5.461] - 2026-11-02

- MUSIC-LIKE-02 (needs spec-v0.1.299): the Player takes `actions_wrap`; the actions row wraps onto more lines instead of scrolling sideways with its scrollbar hidden. Default off, so every other player is unchanged.

## [ui-v0.5.460] - 2026-11-02

- MUSIC-LIKE-01 (needs spec-v0.1.298): an action `call` runs its `then` navigation after the call succeeds with the response merged over the item, and a Player action with a `busy_label` shows it and disables that button while the action runs. No new prop.

## [ui-v0.5.459] - 2026-11-02

- MUSIC-LISTEN-C5: new `Band` Element and the `band` answer-block kind (needs spec-v0.1.297): a made band's portrait, logo, name, genres, back story, members, inspired-by line and first single, with up to four semantic actions (make album, remake logo, remake portrait, keep, remake, discard, open app). Tokens only, images through `resolveImageSrc`, no route data. The Player `actionsSlot` and `MusicTrack` `actions` props already exist for the like-this buttons, so no prop was added.

## [ui-v0.5.458] - 2026-11-02

- `formatBytes` promotes to the next unit when rounding reaches 1024, so 1048575 bytes reads "1 MB" instead of "1024 KB". Bug fix, no API change.

## [ui-v0.5.457] - 2026-11-01

- MUSIC-POLISH-01: the circle tile centres itself in its grid cell (`mx-auto`), so it stays under its centred name when a large text scale makes one column wider than the circle. Additive.

## [ui-v0.5.456] - 2026-11-01

- MUSIC-POLISH-01: the kit icon set registers `shuffle` and `radio`. `CreationHeader` asked for `shuffle` all along and drew the unknown-icon question mark in its place. Additive.

## [ui-v0.5.455] - 2026-11-01

MUSIC-POLISH-01 (pairs with spec-v0.1.295). All additive.

- `MediaShelf` with `artShape="circle"` draws a fixed circle of `--media-artist-size` (9.5rem, about 150 px) with a centred name, in a rail or an auto-filling grid, instead of a card-width circle. New token `--media-artist-size`.
- `CategoryTiles`: the tile colour variable moved to the tile itself (it was set on an inner span, so the background never saw it and every tile drew flat grey); the colour now mixes at 58% and the title uses `--art-foreground`.
- `TrackRows` gains `renderActions` (and the `track_rows` node `row_actions`): quiet ghost icon buttons at the row's end, dimmed until the row is hovered or focused.
- `CreationHeader` `shuffle` gains `icon` and `labeled` (an outline pill with the label beside the icon).
- Rail page header: the right group draws nothing, and gives up its gap, when its slot is empty, so a phone title keeps the room.

## [ui-v0.5.454] - 2026-11-01

- MUSIC-KIT-01 (schema): the renderer draws the new nodes `quick_tiles`, `top_result`, `category_tiles` and `track_rows` from `MusicBlocks`, and `media_shelf` passes `card_radius`, `press_scale`, `on_play` (a hover Play that dispatches its action with the tile's row, the same as `on_select`) and `play_label` to `MediaShelf`; `player` passes `art_spring` and `lyrics_blur`. A category tile's colour must be a hex value or an rgb(), hsl() or oklch() function; anything else is dropped. Pairs with spec-v0.1.294. All additive; a page that sets none of them draws as before.

## [ui-v0.5.453] - 2026-11-01

MUSIC-KIT-01, the modern music look. Every prop is optional and off by default; with none set the markup and look are unchanged. Motion uses `motion-safe:`, so reduced motion gets none.

- New tokens in `tokens.css`: `--media-card-radius` (8px), `--media-press-scale` (0.98), `--media-play-size`, `--art-resting-scale`, `--art-spring-duration`, `--art-spring-ease`, `--lyrics-blur-step`, `--lyrics-fade-step`, `--lyrics-distance-max`.
- `MediaShelf` gains `cardRadius` ("default" | "tight"), `pressScale`, `onPlay` and `getPlayLabel`. `onPlay` draws a round Play button that slides up over the tile on hover or focus (hidden on touch screens), and in vertical rows with `renderIndex` turns the number into a play icon.
- `LyricsList` gains `blurByDistance`: lines blur and fade by distance from the active line; hover and focus clear it. Exports `lyricDistance`.
- `Player` gains `swipeUpToExpand` (mini bar: a touch drag up calls `onExpand`), `artSpring` (audio layout: art rests smaller while paused, springs to full on play) and `lyricsBlur`. `playerLogic` exports `isSwipeUp` and `SWIPE_UP_PX`.
- New primitives in `primitives/MusicBlocks`: `QuickTiles`, `TopResultCard`, `CategoryTiles` and `TrackRows` (hover-number rows with disc headings).

## [ui-v0.5.452] - 2026-11-01

- VIDEO-CREATE-01: `PromptBar` element (`elements/prompt-bar.tsx`) and the `prompt_bar` schema node. Text box, chips, the kit `TierSegment` and one Make button; used by the Videos Create page and the chat video card. Theme tokens only.

## [ui-v0.5.450] - 2026-11-01

- `HeaderSearch` gains `scope={{ label }}`: an app's own search. The trigger is a field ("Search Music") from 900 px up and a 40 px icon below; the dialog is titled and worded for the app, lists no shell pages, tabs, Ask or web rows, and leaves Cmd+K to the rail. Without `scope` nothing changes.

## [ui-v0.5.449] - 2026-11-01

- `AnswerStyleSelect` (elements/answer-style-select): an icon-only 44 px composer dropdown named by its current word, with icon, word and one plain line per choice in the open menu; an optional accent mark on a choice's icon.

## [ui-v0.5.448] - 2026-11-01

- Icons: `zap` (lightning bolt) joins the registry. (`ui-v0.5.447` was cut before its version bump; use 0.5.448.)

## [ui-v0.5.446] - 2026-11-01

- `pendingActions`: a queued `VideoPlayer` with answers shows the host phase line (the question), and `ImageGeneration` wraps its caption instead of truncating it while it has answers.

## [ui-v0.5.445] - 2026-11-01

- `VideoPlayer`, `MusicTrack` and `ImageGeneration` take an optional `pendingActions: {label, onSelect, variant?, disabled?}[]`, drawn as kit Buttons only while a job is queued (image: while generating; the host passes them only when the job is held).

## [ui-v0.5.444] - 2026-11-01

- `Thread`: with `composerNoticeReserve`, `composerNoticeLayout: "wrap"` keeps the 24px slot and lets a long notice wrap instead of truncating. (ui-v0.5.443 was tagged before its version was bumped; use 0.5.444.)

## [ui-v0.5.442] - 2026-11-01

- `ArticleView` header order is byline, kicker row, breadcrumb, title; the last breadcrumb item stays a link when it has a click.

## [ui-v0.5.441] - 2026-11-01

- `ArticleView` takes an optional `providerLabel` that replaces the publisher name in the provider row.

## [ui-v0.5.440] - 2026-11-01

- `ArticleView` formats date-only bylines without a time and sizes its sticky rail to the nearest scrollable ancestor.

## [ui-v0.5.439] - 2026-10-31

- News article kicker chips open their `kicker_channel` through `onAction("open_channel", ...)`; explicit Wikipedia `onKicker` callbacks keep priority.

## [ui-v0.5.438] - 2026-10-31

- Package version matches its tag. `ui-v0.5.437` was cut with the package still at 0.5.436 and cannot be pinned; use this tag for `ArticleSkeleton`.

## [ui-v0.5.437] - 2026-10-31

- Add `ArticleSkeleton`, a delayed article-shaped loading placeholder with a category chip, title, byline, lead image and body lines.

## [ui-v0.5.436] - 2026-10-31

- `RobotFace`: a representation of a StackChan robot's face (seven face colours, night, eleven expressions, header and stage sizes) for the ambient companion spot in Home.

## [ui-v0.5.435] - 2026-10-31

- `AppDirectory`: a held favorite star stays clickable so it cannot activate the app tile underneath. At the rail limit, clicking it explains how to make room; while a favorite save is busy, it does nothing. APPS-DIRECTORY-02.
- `AppRail`: pinned apps are unlimited and scroll within the rail when needed; Home, fixed destinations and the foot controls stay in place. `RAIL_APPS_MAX` remains exported as deprecated for compatibility.
- `Sources`: optional source URLs now make rows in both layouts open the source in a new tab.

## [ui-v0.5.434] - 2026-10-31

- `EmptyStateGreeting` takes `size` (`default` or `lg`): the new-chat greeting in Home uses `lg`.

## [ui-v0.5.433] - 2026-10-31

- `ArticleView` reading settings: the "Aa" toolbar button now opens a panel with Typeface (Serif or Sans), Text size (four steps), Line spacing (Tight, Normal, Roomy) and Page width (Normal or Narrow). Each choice is kept per person in this browser (`maipai.article.text-size`, `.font`, `.spacing`, `.width`) and applies to every article the reader draws, the news included. New `ReadingSettings` module (`useReadingPrefs`, `ReadingSettingsButton`, `READING_CLASSES`). Colours are not part of it: the page follows the person's theme. The old one-tap size button is gone (its label "Text size" is now the panel's "Reading settings").
- `ArticleView` `onKicker`: the label above the title (the category chip in Reference) becomes a button when the page gives it. An article without a publisher row now shows its title in the pinned toolbar once the headline scrolls away, as the news does.
- `ArticleView` right column (`article-rail`, the facts card, contents and related list): it now has its own scroll below the sticky offset (`lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto`), so a tall rail is never cut off at the bottom of the screen.

## [ui-v0.5.432] - 2026-10-30

- New `TierSegment` Element: the Standard, Boost, Max choice for a picture, video or song card (give it only the tiers the person may pick; a tier with a `confirm` line asks once before it applies) and `TierChip`, the composer model chip's tier marker (a held Max can be tapped to release). Additive; nothing else changes. TIER-UI-01. `ui-v0.5.431` was cut before this version bump and is not used.

## [ui-v0.5.430] - 2026-10-30

- `HeaderSearch` Web tab: before a search is run the empty list says "Nothing is sent to the web until you press Enter." (the footer already carries the key hint). WEB-TAB-02.

## [ui-v0.5.429] - 2026-10-30

- Command palette Element, additive: `PaletteTab.submit` marks a tab whose results are fetched only when the person presses Enter, with `onSubmitQuery` and `submittedQuery` on the Element. Defaults unchanged.
- `HeaderSearch` gains an optional `webSearch` (also settable through `HeaderSearchOptionsContext`): a Web tab appears only when it is given. The function runs on Enter, never while typing; its rows (kind `web`) open in a new tab with no opener, and a reason from the caller's own server (`note`) shows when there are no rows. WEB-TAB-02.

## [ui-v0.5.428] - 2026-10-30

- `ArticleView`: a Related row with no picture (or one that fails to load) shows the title's first letter on a quiet tile instead of an empty square; with a breadcrumb the article column starts below the toolbar below `lg`, so the Back button no longer covers the breadcrumb on a phone. READER-POLISH-01.

## [ui-v0.5.427] - 2026-10-30

- `WeatherCard` accepts optional `moon` (phase and illumination) and draws the phase-accurate `MoonDisc` in the clear night hero icon and sky. Without it the generic moon is unchanged. MOON-LOOK-02.
- Reader thumbnails (related list, infobox image, link preview) render through `SafeImage`.

## [ui-v0.5.426] - 2026-10-30

- Command palette Element, additive: `placeholder`, `prefiltered` (a caller that already ranked its results), `emptyMessage`, `tabs` / `activeTab` / `onTabChange`, `footer`, and per-command `match` (emphasized range), `source`, `description`, `meta`, `thumbnailUrl`, `actionLabel` for rich result cards. Defaults unchanged.
- `HeaderSearch` now draws the Element: tabs (All, Chats, Files, Wikipedia, Home) under a typed query, rich rows from a result's `snippet`, `source`, `meta`, `thumbnail`, `action`, a `recents` list under the empty query, an optional `onAsk` row, and a footer hint. `remote`, `size` and `triggerClassName` are unchanged. `HeaderSearchOptionsContext` sets `recents` and `onAsk` once around a layout, so nothing is threaded through the header and rail. SEARCH-MODERN-04.

## [ui-v0.5.425] - 2026-10-30

- Reader (`ArticleView`), additive: `breadcrumb` (items are text or buttons; the last is the page), `kickerStyle: "chip"`, `actionRow: "top"` (the labelled Save, Listen and Share row beside the chip in the header; `true` and `"under-hero"` keep the row under the hero), `floatFirstFigure` (the first figure floats left of the paragraphs before the first section on a wide screen), and an `image` in the infobox card. Data without these fields draws as before.

## [ui-v0.5.424] - 2026-10-30

- Reader (`ArticleView`), additive: an `infobox` card (a closed box on a phone), a `hatnote`, a `contents` list that marks the section being read, `foldSections` (every section after the lead folds on a phone), and a hover-card link preview through the new `loadPreview` prop (called only when a card opens); an `image.badge` chip on the hero, a bold `lead`, an `actionRow` (labelled Save, Listen and Share under the hero on a wide screen), a `quick_fact` card and a `related` list with thumbnails in the right column. Data without these fields draws as before.

## [ui-v0.5.423] - 2026-10-30

- Weather forecast page: the Moon Phase tile draws a phase-accurate `MoonDisc` (waxing lights the right side, waning the left; colors from the `--weather-moon-*` tokens; the glow pulse stops under reduced motion) and shows the next full and new moon from the optional `moon.nextFull` and `moon.nextNew` (`YYYY-MM-DD`). Additive; a moon without the dates looks as before apart from the disc.

## [ui-v0.5.422] - 2026-10-30

- News reader (`ArticleView`): the right column (Listen, Discuss, Key points) sits at the far right and the article takes the space; Key points draw as a lead line and a short bulleted list (first three, then "Show all N"); Save fills its icon at once; the Listen button reads Starting, Listening or Paused for the story being read (new `ArticleSpeechContext` in `articleSpeech.ts`, which the host provides: `{ storyId, phase, progress }`); the words being spoken are lit through the CSS Custom Highlight API (`::highlight(article-spoken)` and `::highlight(article-speaking)` in `tokens.css`).
- `list` node: a row with a `row_action` opens on a click anywhere on the row, not only on the action's button (which stays for the keyboard).

## [ui-v0.5.421] - 2026-10-29

- Additive, every default unchanged: `Textarea maxRows` (the `ui` Textarea the companion screens use) caps how tall the box grows and scrolls inside itself past it.

## [ui-v0.5.419] - 2026-10-29

- Additive, every default unchanged: `DialogContent variant="flow" size="xl"` is the wide card (`sm:max-w-7xl`, the default flow card stays `sm:max-w-5xl`); `DialogBody columns="three"` lays three columns from `lg`; `Textarea maxRows` caps how tall the box grows and scrolls inside itself past it.

## [ui-v0.5.418] - 2026-10-29

- The video `Player` layout is never taller than the window: its width stops where the 16:9 picture is as tall as the window less 14rem (never under 22rem), so the title and the buttons under it stay on screen. Phones and the mini and audio layouts are unchanged.

## [ui-v0.5.417] - 2026-10-29

- Additive, every default unchanged: `GenerationStage` and `CompanionStage` gain `frame` ("default" | "strong": a clear 2px token border and a quiet `bg-muted` fill, so a transparent character shows where its box ends) and `transparency` ("plain" | "checker": a token-based checkerboard behind the picture, inside the picture area only; follows light and dark). Data attributes `data-frame` and `data-transparency` appear only when set. The companion-flow showcase uses both on the screen-1 preview.

## [ui-v0.5.416] - 2026-10-29

- Additive companion-flow variants, no prop removed and every default unchanged: `Button shape="pill"`; `Input shape="pill"`, `Textarea shape="rounded"`, `SelectTrigger shape="pill"`; `ToggleGroup` variants `segmented` and `chip` plus `fill` and `wrap`; `DialogContent variant="flow"` (full screen on a phone, rounded card from sm), `DialogTitle size="xl"`, `DialogFooter align="between"`, new `DialogBody` and `DialogSection`; `Progress` (segments) `tone="solid"` and `size="md"`; `CharacterTile` variants `picture` and `animation` with `locked`, `checked`, `onCheckedChange`; `GenerationStage shape="panel"` and `caption`; `CompanionStage surface="panel"` and action `primary`. Audit: `docs/dev/companion-three-screens-kit-audit.md`.

## [ui-v0.5.415] - 2026-10-28

- `CompanionAvatar` with `size="fill"`: the wrapper now fills its space too, so the character shrinks to fit the area it is given instead of keeping its full picture height and being cut off behind the history log in `CompanionStage`. No prop changes.

## [ui-v0.5.414] - 2026-10-28

- `CompanionStage`: the character gets headroom (1.5rem above) so a tall picture is not cut off at the top, and the circle that was drawn over the character's face while listening is gone (the avatar ring and the audio wave already show listening). The history log now reaches up under the character and fades out at its top edge, so older messages scroll up under her. No prop changes.

## [ui-v0.5.413] - 2026-10-28

- `CompanionStage`: the thinking cloud sits in the top right corner of the character area so it no longer covers the character's face. No prop changes.

## [ui-v0.5.412] - 2026-10-28

- `CompanionStage` gains `history` (oldest first: `id`, `role` "user" or "companion", `content`, optional `time`) and `historyLabel`: a scrollable log of friendly bubbles under the character that opens at the newest message, replacing the floating bubble and "heard" line while set. The thinking cloud now holds three bouncing dots (still only with motion allowed) instead of being empty. Additive; no prop removed.

## [ui-v0.5.411] - 2026-10-28

- `ArticleView`: the pinned row swaps to the story title a little later (12px from the row, was 72px) and eases over 500ms; it goes back only after the headline is 64px clear, so it does not flicker at the line. No prop changes.

## [ui-v0.5.410] - 2026-10-28

- `CompanionAvatar` ring gains `idle` and four distinct looks: idle a thin dotted ring, listening a solid ring with an outward ripple, thinking a dashed ring that turns slowly, speaking a thick ring with a pulsing glow. `null` still draws no ring.

## [ui-v0.5.409] - 2026-10-28

- `ArticleView`: the pinned row swaps to the story title earlier (about 72px before the headline reaches the row) and eases (300ms padding and icon, 320ms label fade). More space between the article and the right rail. Key points that are not ready yet keep showing progress, and the ask repeats quietly (every 10 s, six times). No prop changes.

## [ui-v0.5.408] - 2026-10-28

- `ArticleView`: the pinned row swaps to the story title when the headline passes under the row itself (measured on scroll), not the window top, so it works in the shell's inner scroll pane. No prop changes.

## [ui-v0.5.407] - 2026-10-28

- `ArticleView`: the key points write themselves. A story with none yet fires `summarize` once on open and the rail shows "Writing the key points…" until they arrive; the "Key points" button is gone. Listen and Discuss share one row, and the right rail is 24rem wide (was 16rem).

## [ui-v0.5.406] - 2026-10-28

- Icon registry gains `umbrella`, `shirt`, `glasses`, `snowflake`, `wind`, `footprints`, `tree-pine` and `cloud-rain`, so weather advice chips can name an icon each. Additive.

## [ui-v0.5.405] - 2026-10-28

- `ArticleView`: on phones the pinned story title wraps to two lines at a smaller size instead of cutting to one word beside the toolbar buttons. CSS only.

## [ui-v0.5.404] - 2026-10-28

- `ArticleView`: Listen, Key points and Discuss move into a right-hand rail that stays pinned beside the article from `lg` up and ends where the article ends (below `lg` they stay under the headline). The source row now pins under the toolbar and swaps the publisher for the story title (with the source icon, easing in) once the headline scrolls under it. The "Written on this hub from the article." line is gone. No prop changes.

## [ui-v0.5.403] - 2026-10-28

- `WeatherForecastPage` takes an optional `summary` (one or two written sentences drawn under the hero). The advice chips row now opens with a "Recommended" lead label. `WeatherCard` draws no attribution text when `attribution` is empty. Fixed the pressure gauge: its value arc asked for a large arc it never spans, so it drew on the wrong circle for readings above the midpoint. Additive.

## [ui-v0.5.402] - 2026-10-28

- `CompanionAvatar` ring is easier to see: a 4px border in the primary colour (was 2px foreground at low opacity), a wider gap, and a glow while speaking. Props and states are unchanged.

## [ui-v0.5.401] - 2026-10-28

- RADIO-07: `Player` takes `live` (and `copy.live`, default "Live"). A live item, or any item whose media element reports an infinite duration, draws a kit `Badge` in place of the time range, the time and the seek buttons in the video, audio and mini layouts; arrow keys and Media Session seek actions do nothing for it. The schema `player` node reads `live: true` on its item row. The schema `form` node's text inputs now carry an `aria-label` (the field's placeholder or name), so a package page can use it as a labelled text field. Story: `PlayerLiveShowcase`. Additive; every existing item behaves as before.

## [ui-v0.5.400] - 2026-10-28

- WEATHER-PORT-07: `WeatherForecastPage` and `WeatherCard` take two optional props. `advice` (`{ id, label, icon?, tone? }[]`) draws a row of kit `Badge` chips under the current conditions; `alert` (`{ title, text?, severity? }`) draws a kit `Alert` banner above the forecast (`severe` uses the destructive variant, `warn` the warning variant). Both draw nothing when absent, and `advice` draws nothing when empty. Tokens and shipped kit variants only. Additive; needs `spec-v0.1.258` for the `weather_card` block to carry them.

## [ui-v0.5.398] - 2026-10-27

- `CompanionAvatar size="header"` (40 px, for a header row). `CompanionStage` takes `heard` (what the person just said, small, above the bubble) and `showHeader` (false hides the name and state word visually for a host that shows them in its own header).

## [ui-v0.5.397] - 2026-10-27

- `CompanionAvatar size="fill"` takes the space it is given. `CompanionStage` stacks the state word under the name, like the mockup.

## [ui-v0.5.396] - 2026-10-27

- `ArticleView` draws Listen, Key points and Discuss as buttons under the headline (they were under More), and takes a new `discuss` action; the page schema's `answer_blocks.actions.discuss` fires it.

## [ui-v0.5.395] - 2026-10-27

- An open article's page shades the story feed under it (More from) with the muted surface, like the source row.

## [ui-v0.5.394] - 2026-10-27

- `FocalImage` takes `focal` `{x, y, aspect}` (a subject point worked out on the hub): the picture shows at once, framed on that point at its `aspectRatio`, and the in-browser analysis is skipped. `StoryFeed` and `ArticleView` pass `image.focal`. New export `focalPointPosition`.

## [ui-v0.5.393] - 2026-10-27

- `ArticleView`: the article column starts with space (`pt-6`) below the source row.

## [ui-v0.5.392] - 2026-10-27

- `TalkPill`: the thread's composer in its pill variant on its own (microphone, input, send or stop), for a host with an assistant-ui runtime and no thread to draw (the companion stage).

## [ui-v0.5.391] - 2026-10-27

- `ArticleView`: the publisher row is shaded (`bg-muted`) and is the same height as the button row (`h-14`), so the source icon and the buttons share one vertical centre.

## [ui-v0.5.390] - 2026-10-27

- `CompanionAvatar` draws a state's still when it has no clip (`h264` is optional on a clip), so a companion made of pictures has a look for every state.

## [ui-v0.5.389] - 2026-10-27

- `ArticleView`: the publisher row is part of the article again (full width, scrolls with it); only the buttons stay pinned, laid over the start of the article so the article's top is the top of the page body.

## [ui-v0.5.388] - 2026-10-27

- AMBIENT-04: add a right header slot, fallback page title, `ChatHeader` end slot, transparent `CompanionStage`, and an assistant-ui compact talk pill variant.

## [ui-v0.5.387] - 2026-10-27

- `ArticleView`: the pinned header now holds the buttons and the publisher row together, on the page colour, so the article scrolls behind both. `SchemaPage`'s body marks itself `schema-page-body` and gives up its side and top padding while an article is open, so the header sits flush with the content edges and the top.

## [ui-v0.5.386] - 2026-10-27

- `ArticleView`: the pinned top row has no side padding and no background, and the publisher row sits under it at full width (it no longer slides up behind the row with a negative margin and extra top padding).

## [ui-v0.5.385] - 2026-10-27

- AMBIENT-04: `FullLayout` rail layout takes `topRightBand`: the slim title bar is drawn on every page without a header of its own and `topRight` sits at its end, so nothing goes under the ambient companion. `RightPane`'s header row is the same height as that bar and ends with pin, close, then the avatar, so the avatar stays in one spot with the pane open or closed.

## [ui-v0.5.384] - 2026-10-27

- A companion's picture or clip is transparent and gets no background: removed the `bg-muted` fill behind the media slot in `ChatHeader`, `CompanionCard`, `CompanionProfileHeader` and `CharacterHero`, and behind the reply face in `Thread`.

## [ui-v0.5.383] - 2026-10-27

- AMBIENT-03: the `rightPane` wrapper in `FullLayout` sits above the slim title bar (z-40), so a floating pane's header is not covered.

## [ui-v0.5.382] - 2026-10-27

- AMBIENT-03: `RightPane` no longer uses the sidebar provider (its wrapper is a full-width fixed layer, which put the pane at the left): a plain panel on desktop, pinned in flow or floating, and the kit sheet on a phone.

## [ui-v0.5.381] - 2026-10-27

- AMBIENT-03: `RightPane` has a real width (22rem, never wider than the screen) pinned and floating, so it no longer collapses beside the page.

## [ui-v0.5.380] - 2026-10-27

- AMBIENT-03: `FullLayout` rail layout takes `rightPane`, drawn beside the workspace. `RightPane` now takes its own width when pinned, floats over the page with an outside-click and Escape close when not, and uses the sidebar sheet on a phone.

## [ui-v0.5.379] - 2026-10-27

- AMBIENT-02: `ChatHeader` takes `reserveEnd`, which leaves room at its end for the control the shell draws at the top right. No change without the prop.

## [ui-v0.5.378] - 2026-10-27

- AMBIENT-02: `CompanionAvatar` takes `animated` (default true); false draws only the still image, with the ring, for a header where no clip may play.

## [ui-v0.5.377] - 2026-10-27

- AMBIENT-02: `FullLayout` rail layout takes an optional `topRight` slot, drawn once at the top right of the workspace and kept in view while the page scrolls; the slim title bar leaves room for it. No change without the prop.

## [ui-v0.5.376] - 2026-10-27

- AMBIENT-01: add CompanionAvatar rings, the CompanionPreview hover card, and the standard tabbed RightPane.
- Add the shadcn registry Hover Card primitive.

## [ui-v0.5.374] - 2026-10-27

- REVAMP-PRESENCE-01: `CompanionAvatar size="xl"` (about 208px), an optional `stage` slot on `VoiceConversation` that replaces the orb with the host's character, and the new `CompanionDock` Element (face, name, one line, an optional single Review button, minimize and close; no status, count or dot).

## [ui-v0.5.373] - 2026-10-27

- ChatHeader companion choices and Thread reply faces use the seeded illustrated face when no portrait is available or its image fails to load. Picker choices accept an optional seed and default to their value.

## [ui-v0.5.370] - 2026-10-27

- `StudioLayout` header stacks its actions under the title on phones, so a long actions row no longer overlaps the title.

## [ui-v0.5.367] - 2026-10-27

- REVAMP-DIRECTORY-01: add the `CompanionCard` and `CompanionProfileHeader` Elements for companion directories and profiles.

## [ui-v0.5.366] - 2026-10-26

- ChatHeader companion picker adds descriptions, hints, an intro, searchable choices, a live notice, and a footer slot. All additions are optional.

## [ui-v0.5.365] - 2026-10-26

- REVAMP-FACE-01: add the Thread `replyFace` slot for companion portraits and a single live player on the running reply, plus a 28px `CompanionAvatar` size.

## [ui-v0.5.364] - 2026-10-26

- MEDIA-APPLE-PASS-01: add selectable player detail parts and the collection variant of `CreationHeader` with artwork, metadata, actions, and footer lines.

## [ui-v0.5.363] - 2026-10-26

- Removed ApprovalCard `allowLabel` and `denyLabel` and the multi-line command wrapping added with them (the consent card they were for is dropped). Nothing uses them.

## [ui-v0.5.362] - 2026-10-26

- SECTION-SIDEBAR-FOCUS-02: in a compact `SectionSidebar`, Escape in the search field closes it and returns focus to the header icon that opened it. Additive.

## [ui-v0.5.361] - 2026-10-26

- SECTION-SIDEBAR-FOCUS-01: a compact `SectionSidebar` focuses its own search field when its header icon opens it, not the first search field on the page, so two columns on one page each focus their own. Additive.

## [ui-v0.5.360] - 2026-10-26

- SECTION-SIDEBAR-SEARCH-01: in a compact `SectionSidebar`, opening search from its header icon also expands a collapsed column (calls `onCollapsedChange(false)`), so the field and its results are on screen. Additive.

## [ui-v0.5.359] - 2026-10-26

- AIMODELS-2026-10-25: a settings card may carry `view`, `description` and `choices` (the spec 0.1.238 job cards); `visibleCards` keeps a view card that has no group, so the host can draw its own view for it.

## [ui-v0.5.358] - 2026-10-26

- `CreationHeader` draws its description as light markdown (bold, italic, `code`, bullet lists, paragraphs and line breaks) instead of raw asterisks; the music card subtitle drops the markdown marks. One renderer, so every host of the header (Videos, Music, Library) gets it.

## [ui-v0.5.357] - 2026-10-26

- `MusicTrack` has a `byline` slot: a row inside the card, under the actions, drawn only for a finished song. Home puts the creation header's `byline` variant there (creator, date, Private or Shared chip) in the chat song card.

## [ui-v0.5.356] - 2026-10-26

- ChatHeader takes `identityChoices`, `identityValue` and `onIdentityChange`: the companion picker lists each choice as a radio row with its face beside the name. Additive; `identityMenu` still works.

## [ui-v0.5.355] - 2026-10-26

- ChatHeader fills the width of its slot, so the picker centers and the actions sit at the right edge inside a flex parent.

## [ui-v0.5.354] - 2026-10-26

- Added ApprovalCard `allowLabel` and `denyLabel`; removed in ui-v0.5.363.

## [ui-v0.5.353] - 2026-10-26

- ChatHeader: the companion picker sits centered, the menu button stays left and the actions stay right (three-column grid); the picker menu opens centered under it.

## [ui-v0.5.352] - 2026-10-25

- Creation parts draw a person's generated face from `avatarSeed` (`avatar_seed` in the schema row) when there is no photo URL: the creation header's creator, the visibility chip and the share panel.
- `CreationHeader` has a `variant="byline"` form (creator, date and visibility chip only, no heading or description) for small cards such as the chat song card.

## [ui-v0.5.351] - 2026-10-25

- ChatHeader is a one-row bar with an optional companion picker and no gradient smear.
- CharacterHero name pill no longer overlaps the avatar.

## [ui-v0.5.350] - 2026-10-25

- MEDIA-DETAIL-02b: the player can ask the host for lyrics the first time Lyrics is opened on a song that has none (`on_lyrics_open`), shows a loading line, and refreshes when the call succeeds.

## [ui-v0.5.349] - 2026-10-25

- MEDIA-DETAIL-02: extract the shared lyrics list, add the audio lyrics view, schema driven edit sheet, and phone Up next drawer.

## [ui-v0.5.344] - 2026-10-25

- On a phone the open reader's Back and action pill stay put while the story scrolls (the sticky header keeps its resting offset).
- An app with the floating section bar (`PhoneNav` now carries `data-slot="phone-nav"`) drops the rule and the extra gap under the shell bar, so its page starts right below the menu button.
- Icons `disc-3`, `list-music` and `mic-vocal` added for audio sections.

## [ui-v0.5.343] - 2026-10-25

- An element marked `data-top-row-hide` inside the shell bar is hidden on a phone while chips or the reader take the bar row.

## [ui-v0.5.342] - 2026-10-25

- The phone chip strip in the shell bar row is a frosted band over the page color, so stories blur beneath it as they scroll.

## [ui-v0.5.341] - 2026-10-25

- On a phone a story feed with topic chips puts the strip in the shell bar row beside the menu button and hides its title block; `StoryFeed` header gains `data-slot="story-header"`.

## [ui-v0.5.340] - 2026-10-25

- `PhoneNav` takes `more`: entries that always sit under a last three-dot More button, after the trailing item. A root `data-app-reading` attribute folds the shell bar into the reader row on a phone.

## [ui-v0.5.339] - 2026-10-25

- `SchemaPage` starts a page from the top when a chip, tab or place is chosen, and takes `floatingBar` so the page scrolls to the screen edge and ends with room for a floating `PhoneNav`.

## [ui-v0.5.331] - 2026-10-25

- `SchemaPage` writes a package page's own choices (a topic chip, a tab, a picked place, a submitted search) into the address, replacing the entry in place, and reads them back on arrival, so every view reloads, shares and goes back the same. Text still being typed into a search box stays out of the address.
- `FocalImage` keeps a picture hidden (a 120 ms fade) until its focal crop is known, at most 2.5 s, so it no longer shows centered and then slides to its subject. Crops are also kept in the browser, so a reloaded page frames pictures right from the first paint.

## [ui-v0.5.330] - 2026-10-24

- Focal crops use the frame's rendered ratio, not the caller's hint. The 2:1 Brewers hero was cropped as 16:9 and clipped near the cap; `FocalImage` now measures the frame before it analyzes.

## [ui-v0.5.329] - 2026-10-24

- Add reusable `FocalImage` and `FocalImageProvider` for content-aware `object-position` crops. FocalNet runs locally on a lazily loaded model; without an analyzer, with a failed image, or when analysis fails, images stay centered. News story cards, article lead images and article figures use the shared image component.

## [ui-v0.5.326] - 2026-10-23

- Weather: the visual pass, now on main. Real clouds, sun with rays, moon and stars, rain, snow, fog and storm scenes that fill the hero as well as the cards; the hero's sky layers are no longer flattened by the text-lift rule; compact detail tiles with a compass, pressure gauge, sun path and bars; moon icons for night hours; a one-column detail grid on phones; location cards whose name, time and remove chip never collide.

## [ui-v0.5.323] - 2026-10-23

- Weather: one animated sky (WeatherSky) drives the chat card, the location cards and the detail hero, with visible clouds, rain, snow, stars and lightning; the forecast page is redesigned with same-size location cards, an add control, an Apple-style 10-day range bar and detail tiles.

## [ui-v0.5.322] - 2026-10-23

- Polish the article reader with a publisher header that scrolls with the story, pinned floating controls, wider image layout, stronger headline and favicon fallbacks.

# Changelog (`@maipai/ui`)

## [ui-v0.5.369] - 2026-10-27

- REVAMP-APPEARANCE-01: add the responsive `StudioLayout` Element for studio pages.

## [ui-v0.5.368] - 2026-10-27

- REVAMP-DIRECTORY-01 and REVAMP-TASKS-01: add `ActivityFeed` and `TaskBrowser` Elements for activity and task layouts.

## [ui-v0.5.347] - 2026-10-25

Same as 0.5.346, whose tag was cut before `ui/package.json` carried its version.

## [ui-v0.5.346] - 2026-10-25

- Thread optionally marks an assistant reply when `answered_by` names a new companion, including the one-question mention label.

## [ui-v0.5.345] - 2026-10-25

- MEDIA-DETAIL-01: player details support facts, a guarded expandable description and seekable chapters; phone video watch pages use a full-bleed player and floating shell header.

## [ui-v0.5.338] - 2026-10-25

- Float article reader controls and tune reader typography and lead image for phones.
## [ui-v0.5.333] - 2026-10-25

- PhoneNav adds an optional floating app sections bar, custom label, exact active matching and a trailing item such as Search. The default bottom bar keeps its existing behavior.

## [ui-v0.5.332] - 2026-10-25

- Add `CharacterTile`, `CharacterHero` and `ChatHeader` for companion screens, with round character media, name pills, optional actions and chat controls.

## [0.5.320] - ui-v0.5.320

- SECTION-SIDEBAR-TAP-01: the compact `SectionSidebar` column (Chat's density) is marked `data-touch-target-exempt`, as Chat's rail is, so its 24px controls and 36px rows are not flagged by the 48px tap-target audit. Comfortable columns are unchanged. Additive.

## [0.5.319] - ui-v0.5.319

- SECTION-SIDEBAR-ONE-01: `SectionSidebar` is the one app column for Chat, Library, News, Media and Settings. The compact column adds a collapse button with a tooltip and an optional `collapseShortcut` (announced with `aria-keyshortcuts`), a `primaryAction` row (Chat's New chat pill), and a header search icon that opens the field. Additive: comfortable columns are unchanged.

## [0.5.305] - ui-v0.5.305

- SPEC-SETTING-CONFIRM-01: show the setting's confirmation dialog before a boolean setting with `confirm_off` is turned off. Cancel leaves the setting unchanged. Additive.

## [0.5.304] - ui-v0.5.304

- UI-SETTINGS-OPTIONS-01: `SettingsRenderer` accepts runtime option lists for `options_from` selects and passes them to the row. Supplied labels are shown as given; an unavailable list disables the select with a note, and an unmatched current value remains visible. Ordinary selects keep their existing labels and behavior. Additive.

## [0.5.303] - ui-v0.5.303

- Add `SafeImage` as the shared picture renderer for missing and failed artwork. Audio, video, file, person and picture contexts use themed placeholders in the same box; avatar initials remain the person fallback. Migrate kit picture surfaces and schema list and shelf media, and add the content picture lint with tested exceptions for SVG logos and offscreen image decoding.

## [0.5.302] - ui-v0.5.302

- `DraftRestore` used in `ComposerInputOverride` now portals into a dedicated full-width row above the composer input. The draft preview truncates to one line, restore and dismiss targets are 48 px, and the input keeps its own row. Existing fragment slots continue to work without a host change; the phone-width composer showcase demonstrates the layout.

## [0.5.301] - ui-v0.5.301

- Remove the cinema page tone. The deprecated page `tone` value remains accepted and ignored, so every page follows the selected theme and mode; media picture scrims and overlays continue to use the shared look tokens.
- Remove the cinema page tone. The deprecated page `tone` value remains accepted and ignored, so every page follows the selected theme and mode; media picture scrims and overlays continue to use the shared look tokens.

## [0.5.300] - ui-v0.5.300

- IMGTOOLS-10: `ImageGallery` and message picture attachments accept `editAlwaysVisible` (default `false`) to keep their existing Edit action visible without hover. The action remains keyboard reachable and uses a 48 px target. Showcase: the first gallery row demonstrates the option.
- IMGTOOLS-11: `ErrorState` defaults to `layout="stacked"`: message content occupies its own full-width row and the left-aligned Retry button sits below, at 48 px with a no-wrap label. `layout="inline"` retains the compact host-laid-out presentation; `layout="card"` retains the padded, width-capped card. The running state follows the selected layout.
- WORKSPACE-FILL-02: a page marked `data-workspace-fill` is now bounded to the viewport (the rail workspace is one viewport tall, its body does not scroll), so the page's own content is the one scroller and the article toolbar, which is sticky, stays at the top of it. Before, the document scrolled and the toolbar left with the text. `SchemaPage` keeps its padding on an inner box instead of the scroller, so the toolbar no longer leaves a gap above it that text scrolls through. Additive: nothing is affected without the marker; a page's layout inside the scroller is unchanged.

## [0.5.298] - ui-v0.5.298

- MusicTrack adds `width` (`default`, unchanged, or `full` for the answer column), with a container-responsive Player (stacked in narrow details panels and on phones) and lyrics following the full-width player without a second lyric scroller. Adds a kit-owned, labelled `Edit` disclosure with a 48 px target and `editContent`, `editLabel` and `editPanelLabel` props. Escape closes it and returns focus to Edit. No legacy Make it full prop existed. MediaViewer showcase mounts the same full MusicTrack in the audio details panel, with cover, lyrics, versions and Edit actions. Tests cover width, disclosure behavior and viewer details.

## [0.5.297] - ui-v0.5.297

- WORKSPACE-FILL-01: a page that marks its root with `data-workspace-fill` fills the rail workspace: the rail body's centred width cap and padding give way, so a package app's own sidebar column sits against the icon rail and the page is one viewport tall. Before, the cap left a gap beside the rail and the padding made the page 32 px taller than the sticky column, which scrolled a little. Additive: nothing is affected without the marker.

## [0.5.296] - ui-v0.5.296

- IMGEDIT-ERASE-01: while an Erase preview waits for Apply or Undo, `ImageEditor` no longer draws the painted area over the result. The blue paint stayed on top of the finished preview, so the erased object looked as if it was still there; Undo brings the strokes back for another try. Additive.

## [0.5.295] - ui-v0.5.295

- NEWS-ARTICLE-PANE-01: the article's toolbar and source banner span the full pane; the toolbar stays at the top while the article scrolls and the banner scrolls away; the reading column holds the headline, picture and text. Additive.

## [0.5.294] - ui-v0.5.294

- NEWS-ARTICLE-PANE-01: the article reads like Apple News. `ArticleView` opens with a slim toolbar: Back (drawn when the page gives `onBack`; the schema page wires it to the browser history), Text size (one tap steps Default, Larger, Smaller; kept in this browser), Share (when the browser can share and the story has an outbound address), Save as a bookmark, and a More menu with Open original, Listen and Key points. The old row of labelled buttons is gone. The body reads in a serif column at the chosen size. A story card's menu says "Open original" where it said "Open on <site>". New icons registered: `arrow-left`, `share`, `a-large-small`. Additive: `onBack` is optional on `ArticleView` and `AnswerBlockView`.

## [0.5.293] - ui-v0.5.293

- NO-FIXED-COLORS-01: the kit follows the selected theme and draws no fixed color. About 70 Elements, primitives and dashboard parts that used Tailwind palette classes (`emerald`, `amber`, `red`, `blue`, `violet`, `gray`, `white`, `black`) or hex literals now read theme tokens, so every look (Neutral included) and both modes change them, and the `dark:` twin of each color class is gone. Mapping: success to `status-ok`, warning to `status-warning`, error to the look's `destructive`, live and info accents to the look's `primary`, quiet text to `muted-foreground`. New Tailwind colors in `@theme inline`: `status-ok`, `status-warning`, `status-error`, `status-unknown`, `hue-violet` (with `hue-violet-foreground`) and the text-safe `status-ok-ink`, `status-warning-ink` and `primary-ink` (the token mixed 60/40 with `--foreground`, 4.5:1 on page and card in the kit's light and dark, tested in `ink-contrast.test.ts`). Scrims and overlays (Dialog, Sheet, Drawer, AlertDialog, image zoom, attachment and gallery buttons) are the look's `--background` at 40 to 90 percent instead of black, with `--foreground` glyphs instead of white.
- Media: the `--art-*` tokens (Player, Billboard, tile overlays, MediaViewer buttons) are derived from `--background` and `--foreground` instead of black and white, so they follow the look and mode; the cinema page tone still forces them dark. The cinema block holds no literal at all now: page and rail scale the look's lightness (x0.8 and x0.57, close to the old 25 and 50 percent toward black), the elevation and hairline come from the look, and `--progress-accent` is the look's lifted destructive red instead of `#ff4b62`.
- Smaller: the active rail item gradient, ring and glow are mixes of `--sidebar-primary` (was violet hex); the sidebar group divider is a hairline of `--sidebar-foreground`; the template shadows read `--elevation-color`; weather sky particles read `--weather-ink` (new tokens `--weather-sun-glow`, `--weather-moon-glow`); the streaming-text tint is `primary-ink`; `VoiceOrb` reads its three shader colors from the look at draw time (muted, primary, `--hue-violet`, `--status-ok`) instead of fixed RGB triples; the image-generation placeholder is a mix of primary and chart tokens. Visible changes: the DataTable tag chips cycle primary, status and chart tints; Dialog scrims lighten the page in light mode instead of darkening it.
- Gate: `fixedColors.test.ts` (scanner in `fixedColors.ts`) fails on hex, `rgb()`, `hsl()`, `oklch()`, `oklab()`, `lab()`, `lch()` and `color()` literals, named colors, Tailwind palette classes and arbitrary color values anywhere in `ui/src`. Token definition files (`tokens.css`, `dashboard/css/globals.css`, `elements/globals.css`) may hold a literal only on the right of a `--name:` property, and the cinema and art blocks of `tokens.css` may hold none. A named allowlist (QR code, Recharts attribute selectors, the inpainting mask, showcase sample pictures) is keyed by file and matched text, each with a reason; a stale entry fails too. Tests: `fixedColors.test.ts`, `ink-contrast.test.ts`; `contrast.test.ts` and `cinema-tone.test.ts` follow the new tokens.

## [0.5.292] - ui-v0.5.292

- `ImageGallery` draws one row of square tiles by default, the way AI Elements does, instead of a two or three column grid that wrapped five pictures plus a +4 tile onto two rows. New prop `layout`: `row` (default) or `grid` (the old wrapping columns). In `row`, the gallery measures its own width (ResizeObserver) and fits as many tiles of at least 72 px (4.5rem, 8 px gap) as it can, up to `maxVisible`; the last visible tile carries `+N` for the rest. Empty slots keep the tile size, so two pictures are two small tiles, not two huge ones. A 360 px phone fits 4 tiles, a 390 px phone 4, the 448 px desktop cap 5; still one row, no horizontal scroll. DOM order, tab order, Edit buttons, and opening the viewer from any tile including the +N tile are unchanged. A single `size="large"` picture keeps its natural shape. Exports `tilesThatFit(containerWidth, tileMin, gap, maxVisible)` (pure, tested), `GALLERY_TILE_MIN` and `GALLERY_GAP`. Every caller that did not set `layout` (the AnswerBlock `image_gallery` and Home's chat picture card) gets the row with no change on their side; pass `layout="grid"` for the old look. Showcase: `ImageGalleryRowShowcase`. Tests: `image-gallery.test.tsx`.

## [0.5.291] - ui-v0.5.291

- CINEMA-NEUTRAL-01: the `cinema` page tone (Music, Podcasts, Videos, News) follows the active look instead of a fixed navy set. The page is the look's `--background` one step darker (25 percent toward black), the rail 50 percent, and cards, panes, borders and muted text are mixes of that page toward a bright copy of the look's foreground, so Neutral is a neutral dark grey (page #080808, rail #050505, card #181919, pane #222222, border #313131) and a tinted look keeps its tint. Primary, ring and destructive are the look's own, lifted to at least 0.7 lightness. Light themes still get a dark cinema screen. Kept: color-scheme dark, the red progress accent. The tokens are assigned on body's children from `--cinema-*` values derived on body, because a token cannot read itself. Tests: `cinema-tone.test.ts`.

## [0.5.290] - ui-v0.5.290

- The app sidebar behaves like Chat's column. `SectionSidebar` (`standalone`, `collapsedStyle="hidden"`, the default) now copies Chat's collapse and peek: the same 200 ms linear width slide on a box that keeps the panel at full width; a hover peek from the 6 px left-edge zone (rest 120 ms to open, 150 ms grace to close, none while a row menu is open, none for touch); the peek slides in (12 px translate and fade, 160 ms, motion-safe only) over the page; Escape closes it (but not while a menu is open or a typed search is being cleared) and hands focus back to the show button; a click on a link inside the peek closes it. The control inside the peek is a pin button (Chat's pin icon, "Keep sidebar open"). New props `pinned` and `onPinnedChange` (the Chat words for the same state as `collapsed` and `onCollapsedChange`; `pinned` wins when both are given; the kit holds no storage, the host persists it). Every 0.5.285 prop stays valid. `SectionSidebarShowButton` given `controls` (the column's id) also peeks the column on hover or keyboard focus, as Chat's header toggle does. Exports `SECTION_SIDEBAR_PEEK_OPEN_DELAY_MS` and `SECTION_SIDEBAR_PEEK_CLOSE_GRACE_MS`.
- Pinned to the viewport by default, for every `standalone` consumer, collapsible or not: an outer box stretches the whole row (whatever the host's alignment) and the column inside is `sticky top-0` one viewport tall with its own scroll, so the page scrolls beside the column, never with it. The edge zone and a peeking column sit above the page's own sticky bars (`z-20`, `z-30`). The outer element is now `lg:block` (was `lg:flex`) with a `section-sidebar-pin` layer inside it; below `lg` it still renders nothing for the host's drawer.
- Showcase updated: the hidden demo starts hidden so the peek and pin can be tried at once.

## [0.5.289] - ui-v0.5.289

- NEWS-SECTION-STYLES-01: `StoryFeed` draws a section page in the arrangement its `section_style` names, the way Apple News arranges each category. `top_stories`: three tall cards, three picture-right cards, then the rest as a list under "More stories". `special`: two large cards, two picture-right cards, then the list. `todays_news`: three tall cards under "Today's News", one wide split card under "More for you", then the list. Read only when `layout` is `channel`; no style, or any other layout, draws the page as before. A short list fills what is there and draws no empty heading. Built from the shipped `Card`, `AspectRatio`, `Item` and `StoryLead`; one new card tier (`side`), no override, no wrapper. Additive. Also refreshes the `AsyncState` loading snapshot that 0.5.287's skeleton delay had left stale.

## [0.5.288] - ui-v0.5.288

- Phone: the floating menu button (48 px, 8 px from the start edge) no longer covers the start of a page title ("Library" read "ibrary") or any page's own top row. `FullLayout` rail mode marks the workspace `data-phone-menu` only while the button is drawn (phone width, menu not hidden) and then always draws the page header band, even when the page sets no header content. `tokens.css` makes the band at least `--phone-menu-band` (64 px) tall with its content starting `--phone-menu-clear` (72 px) from the start edge, so every page's content begins below the button. Logical properties, so RTL works. Desktop, tablet and immersive pages are unchanged.

## [0.5.287] - ui-v0.5.287

- RouteSkeleton stays invisible for its first 200 ms (a CSS animation delay, `route-skeleton-in`), so a page or section that loads quickly no longer flashes a skeleton across the panel; a slow load still shows it. Affects every AsyncState loading state.

## [0.5.286] - ui-v0.5.286

- Fixed story and article pictures that had no height: a `style` passed to the kit AspectRatio replaces the one that sets `--ratio`, so the 0.5.278 height cap left a frame at zero height. Every card, lead and article picture frame now carries its own `--ratio`. Tests assert it.
- StoryFeed: a section page (`layout: "channel"`) draws one wide lead card with the picture beside the text and the other stories as a list, not Today's hero grid.
- ArticleView: the publisher banner is a slim muted bar, not a full primary-colour block.
- SectionSidebar `standalone`: the column is pinned to the top of the viewport at full height with its own scroll (`sticky top-0 h-svh`), so it no longer scrolls away with the page.
- Package page data (`useBinding`) keeps the previous answer while a changed request loads, so a page never blanks to a skeleton and back.

## [0.5.285] - ui-v0.5.285

- APP-SIDEBAR-01: `SectionSidebar` collapses and carries a footer, so Chat, Library, News and later apps share one column. Additive: every earlier prop and the settings shell's DOM are unchanged. New props: `collapsed` and `onCollapsedChange` (controlled; the kit holds no storage, the host remembers the state per person), `collapsedStyle` ("hidden", the Chat column: a thin hover edge that peeks the column over the page after 120 ms, Escape or a link closes it, "Keep sidebar open" docks it; or "rail": a 64 px icon-only strip, `--settings-rail-width`), `collapseLabels`, `footer` (rows pinned to the foot, for an app's Settings link), `footerSlot`, `headerActions` (icons after the title, as Chat has its settings and search icons), `body` (replaces `groups`, for Chat's conversation list) and `density` ("compact" is Chat's 36 px rows). A row gains `dot` (a small dot in the rail in place of its count). The collapse button is a native button with a 48 px target, a label, `aria-expanded` and `aria-controls`. Also exported: `SectionSidebarShowButton` (the host's page-header button while the column is hidden) and `SectionSidebarDrawerSections` (the same groups and footer as 48 px links for `FullLayout`'s `mobileSections`). Showcase: `SectionSidebarShowcase`.

## [0.5.284] - ui-v0.5.284

- LIBRARY-REVAMP-06 slice C: `DataTable`'s header row now uses the same column gap as its body rows (`gap-2.5`) and, for the model-usage table, reserves the width of the first column's initial badge, so column labels line up with their columns. The selection header box no longer carries its own right margin (the gap does the spacing). Tables that pass `columns` (the Library list) only gain the gap; a table with row actions still lines its last columns up only as far as the actions cell is the same width as the header's (zero), so a host that wants exact alignment there gives the actions cell a fixed width.

## [0.5.283] - ui-v0.5.283

- LIBRARY-REVAMP-06 slice B: `MediaViewer` (a full-screen viewer: zoomable picture stage, the kit `Player` for video and audio, previous and next by buttons, arrow keys and swipe, zoom by buttons, keys, wheel, double tap and pinch, a details slot that is a side panel on wide screens and a bottom sheet on phones, a toolbar slot with 48 px targets, a counter, loading and error states with retry, a close-to-URL `onClose`, focus trap and return, and a polite position announcement). `ShareDialog` generalises `ProjectShareDialog` (a `roles` option with `FILE_SHARE_ROLES`, an "Everyone in the home" row, visible `disabledReason`, `restrictions`, per-row and dialog `busy` and `error`, and a `confirm` warning step); `ProjectShareDialog` is its three-role preset with unchanged words and behaviour. `DataTable` gains opt-in selection (`selectedIds`, `onSelectionChange`, `selectionMode`, `getRowLabel`, `selectionLabels`): select-all with the mixed state, row boxes with 48 px hit areas, Shift-click range, `aria-selected` rows; without `onSelectionChange` it renders as before. `Checkbox` draws a minus for the indeterminate state. Showcases: `MediaViewerShowcase`, `ShareDialogShowcase`, `DataTableSelectionShowcase` (a thumbnail cell on the existing `cell` render). No existing default, prop or token changes.

## [0.5.282] - ui-v0.5.282

- LIBRARY-REVAMP-06 slice A: three additive parts for the Library. `StorageBar` is a proportional multi-segment bar with a legend and one spoken summary (zero total, tiny kinds and many kinds handled; hue tokens, not chart tokens). `FileTile` is a 4:3 lazy thumbnail with a kind-icon fallback, duration badge, shared avatars with a +N cap, a select box and an actions button (48 px targets). `FileGrid` adds one tab stop with arrow, Home and End movement, controlled selection (Shift range, Ctrl or Command toggle, Space, Ctrl or Command A, Escape), the empty slot and the density budget or the card-size slider. Showcases: `StorageBarShowcase`, `FileGridShowcase`. Forced-colours rule for the bar added to `tokens.css`. No existing part or token changes.

## [0.5.281] - ui-v0.5.281

- SchemaPage: a `sidebar` prop says the app draws its own sidebar column beside the page (NEWS-SIDEBAR-01). A plain `search` node (one with no `recents`) is then hidden from `lg` up, because the sidebar carries the same box, and a phone keeps it; a search that keeps recents stays. Additive: without the prop nothing changes.

## [0.5.280] - ui-v0.5.280

- SectionSidebar: `standalone` draws the column on its own beside page content (its own sidebar provider, hidden below `lg`, the settings column's width, border and surface), and the search can draw `recents` as chips with `onRecent`. A host passes data and handlers only, so no Home wrapper or class is needed. The settings shell is unchanged.

## [0.5.279] - ui-v0.5.279

- SectionSidebar: the settings shell's column (title, pill search, groups of icon rows) extracted into one kit part, `ui/src/primitives/SectionSidebar.tsx`, that `SettingsShell` and the News sidebar (NEWS-SIDEBAR-01) both draw with. A row may carry a picture the host serves in place of an icon, and the search reports Enter. `SettingsShell` draws the same DOM through it; its tests pass unchanged.

## [0.5.278] - ui-v0.5.278

- StoryFeed and ArticleView: a picture is pinned inside its frame (`absolute inset-0`, covering it), so a tall portrait is cropped instead of stretching the card (Safari drew it at its own height). The hero ratio default is 2 / 1 and its height stops at `--story-hero-max-h` (26rem); other card pictures stop at `--story-card-max-h` (18rem) and the article's lead picture at `--article-lead-max-h` (24rem).

## [0.5.277] - ui-v0.5.277

- ArticleView: the reader opens with a provider banner (the publisher's name in a centered primary-colored band) and the article column is centered, like Apple News.

## [0.5.276] - ui-v0.5.276

- MOBILE-RAIL-01: the phone drawer's menu button, Settings gear and entry rows are at least 48 px (the touch-target floor); 0.5.275 drew them at 44 px.

## [0.5.275] - ui-v0.5.275

- MOBILE-RAIL-01: phone layouts use a labelled navigation drawer with shared rail entries, app status marks, mobile sections, profile and optional Settings. Includes a safe-area menu button, immersive hiding, edge swipe, and viewport overflow containment. Exports useIsPhoneLayout for hosts.

## [0.5.274] - ui-v0.5.274

- StoryFeed: a story with no picture, or whose picture fails to load, shows a publisher-colored tile with the publisher's initial (no icon, no empty box); the hue is a stable pick from the named palette tokens and a failed picture address is remembered. Row thumbnails use the same tile. (ui-v0.5.273 carried this change but was cut without the package version bump; use 0.5.274.)

## [0.5.272] - ui-v0.5.272

- MusicTrack: cover art (`cover`, `coverAlt`, `coverActions`; the cover is the Player's poster and the media session artwork) and timed lyrics (`timedLyrics`: the sung line is highlighted with `aria-current`, a tap seeks to it, the list scrolls without smooth motion under reduced motion). Player: `posterAlt`. MUSIC-GEN-19 and -20.

## [0.5.271] - ui-v0.5.271

- List, shelf and grid nodes draw their empty_state action and action_label as the empty state's button (the button was dropped).

## [0.5.270] - ui-v0.5.270

- Schema `empty_state` draws the page's own `action_label` on its button (spec-v0.1.182); without one it keeps the plain derived label ("Go" for a navigate action).

## [0.5.269] - ui-v0.5.269

- NEWS-LOOK-02 (spec-v0.1.180). `StoryFeed`: `header.dateline` under the title; `filters` as one row of kit pill chips (`TabsList variant="pill"`, the selected one `aria-pressed`) that fire `filter` with `{filter_id}`, drawn only when the page mapped `filter`; consecutive `rows` with one `group` draw under one heading with a muted count; a story's `kicker` draws above the headline on cards and rows in the new `--kicker` token (the accent on dark, #0a6cb0 on light); an opened story keeps the card at full strength and mutes its headline and source line (`data-opened`) instead of `opacity-70` on the card; the hero picture ratio is the `--story-hero-ratio` token (default 16 / 9; was 3 / 2); thumbnail rows keep the picture beside the title at every width (Item `size="story"` is `flex-nowrap` with a shrinkable text column and a three-line title; ItemMedia `variant="thumbnail"` is 112 px wide, 16:9). `StoryAction` gains `"filter"`, `StoryActionIds` gains `filter_id`. Schema interpreter: `answer_blocks.filter_state` makes `newsActionsFor` offer `filter` and write `{[filter_state]: filter_id}` to page state (nothing else); new `search` node (kit Input labelled by `label`, written to page state after 250 ms, Enter fires `submit` with `{q}`, recents as chips while the field is empty, a Clear button for `clear_recents`, nothing drawn when the recents binding has no rows). Exports `SearchNode`, `SearchNodeSchema`; `search` joins `NODE_TYPES`.

## [0.5.266] - ui-v0.5.266

- HANDOFF-01c: continue on another screen. The schema `play` action reads `position_s` (a number >= 0, or a string with `{field}` placeholders, coerced to a number; dropped unless a finite number >= 0) and passes it as `MediaHost.onPlay(mediaId, item, options?: { position_s?: number })`; a host that takes two arguments is unchanged. `MediaHost` gains two optional members, `castTargets?(item): Promise<{ id, name, kind }[]>` and `castTo?(targetId, item, position_s): Promise<void>`. With both present the `player` node fills the Player's `castSlot` with the kit's own DropdownMenu ("Play on another screen", one item per target, "No other screens are on" disabled when empty; targets load each time it opens; choosing one calls `castTo` with the player's current time; a failure shows its message under the player). Without them nothing is drawn. Exports `MediaPlayOptions` and `CastTarget`. Tests in `schema/mediaHandoff.test.tsx`.

## [0.5.265] - ui-v0.5.265

- `ModelSelectorTrigger` hit area overhang raised one step (default and small 12 px, large 8 px) because the rendered small trigger is 30 px tall, so 8 px left it at 46 px in Home's gate. Look unchanged.

## [0.5.264] - ui-v0.5.264

- `ModelSelectorTrigger` meets the 48 px touch floor at every size: each size extends its hit area with a transparent pseudo-element (`hitArea`) and sets `overflow-visible` so the trigger no longer clips it. The painted box and look are unchanged. Fixes the chat composer's "Thinking mode" button measuring 83x30 px in Home's accessibility gate.

## [0.5.263] - ui-v0.5.263

- Media app variants, additive with existing defaults unchanged. `MediaShelf` gains `layout="grid"` (wrapping whole cards from the existing size budget, two columns on a phone; default `rail`), `artShape="circle"` (square art clipped to a circle; default `default`), `isHighlighted(item)` (current/next-up ring and `aria-current`), `renderIndex(item)` and `renderActions(item)` (vertical row slots outside the artwork button). Existing `density="compact"` now gives vertical rows 72 px artwork, two caption lines and trailing `renderMeta` running time. Vertical orientation takes precedence over grid layout; empty grids honour `hideWhenEmpty`.
- Schema `media_shelf` reads `layout`, `art_shape`, `density`, `item_highlight_field`, `item_index_field` and `row_actions` (at most two `{icon, label, label_field?, action}` controls). Play icons are named buttons; other row actions are labelled pills. A nonempty string at `label_field` overrides the fallback label template. Actions receive their row, support confirmation and refresh labels after calls; targets are 48 px. New tokens in `tokens.css`: `--media-current-ring` and `--media-compact-radius`.
- Schema `picker` gains `variant="pill"`, reusing the existing dashboard `TabsList variant="pill"` with fixed options and bound rows. Selection reads and writes page state; targets are 48 px. The default remains `select`. Music album and Shows detail fixtures exercise the new fields; focused primitive, renderer and schema tests cover them.

## [0.5.262] - ui-v0.5.262

- MEDIA-BOOKS-01: new `Reader` primitive with lazy epub.js (`epubjs` 0.3.93) and pdf.js (`pdfjs-dist` 4.10.38, bundled worker). Paginated EPUB with CFI resume and generated location percentages, PDF with 1-based page resume, both with TOC navigation, page buttons and arrow keys, token themes `paper`, `sepia`, `night`, EPUB font steps, a tap-hidden toolbar, and a full-screen phone layout. Progress settles for 250 ms and flushes on close, hide and unmount. Same-origin sources only. Schema `reader` binds one book, maps its format and locator fields, and dispatches `on_locator` quietly with typed JSON arguments; existing actions keep their interpolation behavior. Tiny EPUB/PDF fixtures and boundary-double tests, interpreter tests and API/setup notes in `docs/reader.md`. Licences: epubjs BSD-2-Clause, pdfjs-dist Apache-2.0. Not yet exercised against a real browser render of an EPUB or PDF.

## [0.5.261] - ui-v0.5.261

MEDIA-POLISH-01 (Home's approved media mockup, `docs/design/assets/media-apps-2026-10-17`, and the design note section 6). Shared pieces for every media app and News, all additive with defaults unchanged:

- Cinema page tone (`tokens.css`): a page that selects it (`Page` `tone="cinema"`, from the spec page's `tone`; `SchemaPage` passes it) marks its root `data-page-tone="cinema"`, and the whole screen (rail, title bar, page, menus) takes the dark reference set with the rail one step darker (`--cinema`, `--app-rail-bg`), in light and dark themes alike; `--progress-accent` is the video red. News reuses it.
- `MediaShelf`: `variant="plain"` (a frameless row: heading and a See all link on one line, then the tiles, about 3.2 tiles from 640 px and 4.3 from 1280 px), `orientation="vertical"` (rows with the caption beside the picture: Up next, History, Watch later), `hideWhenEmpty` (no heading and no empty state when there is nothing) and `seeAll` (`{ label, onSelect }`). News reuses the frameless rows.
- `SplitView`: a `main` and `aside` form (a wide column with a 360 px one beside it from 1024 px, stacked below that, `asideLabel` names the aside). The list and detail form is unchanged.
- `Player`: `media` adopts a host-owned media element (the Player keeps `src` and the poster in step, listens to its events, and returns it to the kit's hidden parking spot when it unmounts, never out of the document, so playback carries on from a watch page to the docked bar); `placement="dock"` pins the mini layout to the bottom of its scroll area with a top border and a blurred card fill. `parkMedia(el)` is exported.
- `Billboard` gains `size="banner"` (a 340 px band from 640 px; on a phone it grows with its words, the dots above them) and its eyebrow reads `--art-eyebrow` (default `--progress-accent`, unchanged; blue in the cinema tone).
- `TabsList` (dashboard `tabs.tsx`) gains `variant="pill"`: outlined chip tabs in a row that scrolls sideways, the selected one filled with the text colour (YouTube's section chips).
- Schema interpreter: `media_shelf` reads `variant`, `orientation`, `hide_when_empty` and `see_all`; `billboard` reads `hide_when_empty`; `player` reads `details` (the title block under the picture) and `actions` (a row of pill buttons; one with `field` is a toggle fired with `on`, and the item is read again after it); `split_view` draws its `main` and `aside` form. `MediaHost` gains optional `mediaFor(item)`: a host that returns an element owns playback beyond the page. Icon: `clock`.

## [0.5.260] - ui-v0.5.260

MUSIC-GEN-04: `MusicTrack` Element, the audio sibling of `VideoPlayer`: the generation card while a song is made, then the kit `Player` in its audio layout with Download, Share, Save to Music and Make another in its actions slot, a Lyrics disclosure and a version stepper on `stepVersion` with Use this version. Additive.

## [0.5.259] - ui-v0.5.259

A11Y-TARGET-01 follow-up. A closed `ComposerMenu` is `invisible` (visibility joins the 200 ms transition, so the close still fades): its rows sat at `scale-[0.97]` and measured 47 px, and, worse, stayed reachable by Tab and a screen reader while closed. Open menu unchanged.

## [0.5.258] - ui-v0.5.258

A11Y-TARGET-01 follow-up. `ComposerMenuItem` uses `min-h-[48px]` instead of `min-h-12`: Home measured the rem-based 48 px as 47 px in the shell, so the touch-target floor (docs/UI.md) failed by 1 px. No API change.

## [0.5.257] - ui-v0.5.257

MEDIA-PLAYER-01 (home `docs/design/media-apps-blend-2026-10-17.md` sections 6 and 10). Shared pieces any app with artwork can adopt (News included):

- `Player` (`src/primitives/Player.tsx`, new): the kit media player on Media Chrome 4.19.3 (`media-chrome/react`, MIT; the rule 9b pick: Kibo UI's video player failed the 90-day release test, Media Chrome passed). Layouts `video`, `audio` (Now playing) and `mini` (the docked bar); switching layout keeps the same media element, so docking never restarts playback. Chapters (segments on the time range and a chapter menu), Skip intro and Skip credits by chapter title, storyboard preview thumbnails (`thumbnails`, a WebVTT of sprite cues), a 0.5 to 2 rate menu, WebVTT captions, picture in picture, the browser's own cast and AirPlay buttons plus a `castSlot`, the resume line ("Resuming from 12:40" with Start over, two seconds), the Up next card with a cancellable countdown (`autoplayNext`, off by default and for kid mode), Media Session metadata and handlers, FileTube's touch gestures (double-tap a side for 15 s with an 800 ms chain, hold 500 ms for 2x, pull down to dock) and the keyboard (space, arrows 5 s, f, m, c). `onProgress` fires every 10 s while playing, on pause, seek, end and unload, and never before the person has played or sought (a stored position is not overwritten with 0). Buttons the browser cannot use are not drawn.
- `Billboard` (`src/primitives/Billboard.tsx`, new): a rotating hero on the kit `Carousel` (Embla autoplay): slides with backdrop art, eyebrow, title, subtitle, a primary and secondary actions, `size` `card` or `hero`, autoplay paused on hover, focus, a hidden tab and reduced motion, 48 px dots, and a dwell preview slot (`renderPreview`, never under reduced motion).
- `MediaShelf`: additive `getProgress` (a played-share bar), `renderBadge` (a top-corner badge such as Saved, On this phone, Not saved) and `renderMeta` (a running time). `MediaTileOverlay` is exported for any other tile.
- Tokens (`tokens.css`): `--art-surface`, `--art-foreground`, `--art-track`, `--art-scrim`, `--art-overlay`, `--art-radius` for anything drawn over a picture, `--progress-accent` for played bars, `--player-radius`.
- `Button` gains `variant="inverse"` (the text color as the fill: the Billboard's Play). `DropdownMenuContent` gains `container` (where it portals; the Player passes its root so menus show in fullscreen). Icons: airplay, captions, captions-off, cast, list-video, maximize, minimize, pause, picture-in-picture, rotate-cw, skip-back, skip-forward, smartphone, volume-1.
- Schema: `billboard` and `player` nodes, `media_shelf` gains `heading`, `item_subtitle_field`, `item_progress_field`, `item_badge_field`, `item_meta_field` and loads only same-origin pictures. The `play` action is implemented: it hands the filled `media_id` and the row to the host's `MediaHostContext.onPlay` (`src/schema/mediaHost.ts`); with no host it says "Playing is not set up on this screen. Open the item from its app." `useDispatchAction().dispatch` gains `options` (`quiet`: no refetch and no error line, `keepalive` for a call made as the page closes); the player node sends its progress that way.
- Tests: Media Chrome's elements cannot build under happy-dom, so `tests/preload.ts` swaps `media-chrome/react` for plain elements (`tests/mediaChromeStub.tsx`); Media Chrome's drawing was checked in a browser.

## [0.5.256] - ui-v0.5.256

A11Y-TARGET-01. `ComposerMenuItem` (and so `ComposerCommandItem`, `ComposerPersonItem` and the "+" menu rows) has a 48 px minimum height, the touch-target floor in docs/UI.md; the row is full width, so its real box grows (28 px to 48 px on a one-line row) instead of using a hit-area overhang. No prop, no API change.

## [0.5.255] - ui-v0.5.255

IMGGEN-QUALITY-01. `ImageGallery` gains `actions` (`{ id, label, hint?, disabled?, onSelect }[]`): outline buttons under the pictures, each with a short muted hint, so a picture card can offer "Make it Detailed" or "Make it Quick" without a Home wrapper. Additive: no `actions`, no change.

## [0.5.254] - ui-v0.5.254

`AppDirectory`: the Favorites heading reads "Favorites 3 of 6 in the left rail" to a screen reader (a space between the two parts).

## [0.5.253] - ui-v0.5.253

WEATHER-FIX-01. Place search reads on one line: `PopoverContent` gains `width="wide"` (26 rem, never wider than the screen) and `CommandItem` gains `density="roomy"` (a 44 px row with a filled `accent` highlight); the location field's Add a place list uses both, shows the name then the region muted and truncating on the same row, says Searching while it waits and "No places match" when nothing comes back. The single default-place field stacks its select, button and note so nothing runs behind a popover, and a blocked location names the browser's own steps (Safari: Safari > Settings > Websites > Location, set the site to Allow). Schema pages: `answer_blocks` gains `states` (`needs_place`, `down`, `timed_out`: an icon, title, sentence and up to three buttons that navigate inside the app, ask for the device location on that click, or retry) so a page says why it has nothing to draw instead of one generic error; the picker shows a pin and a narrower select; a package page may navigate to its own `/settings/<id>`. `AppRail`/`FullLayout` gain `allAppsHref` (the grid button becomes an All apps link). New `AppDirectory` primitive: every app on one page with a focused search box, Favorites first then categories, a star on each tile, arrow-key navigation and an empty state.

## [0.5.252] - ui-v0.5.252

NEWS-01 polish after the judged captures (1280 and 390, light and dark): the `StoryFeed` hero is 3:2 and the featured cards 16:9 so the two stacked cards match the hero's height; the card menu sits over the picture's corner instead of under the text; a card draws edge to edge with no strip above its picture; a story row's source line reads once (publisher, time, sources). Icons `flask-conical`, `film` and `trophy` for the News topics (a test keeps `spec/news/topics.json` and the registry in step).

## [0.5.250] - ui-v0.5.250

GENPREVIEW-01. `ImageGeneration` gains `previewSrc`, `previewStep`, `steps`, `etaLabel` and `aspectRatio`: the engine's latest preview cross-fades in over the dotted shimmer (blurred early, sharper with each step, none on the last; no transition under reduced motion), and the time left sits beside the clock. `VideoPlayer` loses its empty grey box while a clip is made: it draws the same shimmer with the prompt on it, takes `previewSrc` (the first frame, cross-faded in, replacing the prompt) and `etaLabel` ("about 1 minute left", after the clock and the percent), and shows the engine's stage line under the bar. New `GenerationStage` (the shared picture area) and `previewBlur`. Additive: without the new props the cards draw as before, except the video card's spinner is now the shimmer.

## [0.5.251] - ui-v0.5.251

NEWS-01 (Jesse approved both kit parts 2026-10-17). Two primitives in `src/primitives/`, registered in the answer-block dispatcher: `StoryFeed` draws the `story_feed` kind (one hero over two grid rows with two featured stories stacked beside it and the rest at half width, horizontal shelves, thumbnail rows, a channel header with Follow and a page menu with Reset My Mix; one column under 640 px) and `ArticleView` draws the `article` kind (kicker, headline, byline, action row, picture, Key points, the typed block list with the new `quote`, "Also covering" and a footer slot; a link is drawn only when the copy carries an outbound `href` or a book `target` the page can draw, so a child's copy is plain text). `AnswerBlockView` gains a `news` prop (`available` actions and one `onAction` handler); without it the blocks are read-only. Schema interpreter: the `tabs` node (active tab in the URL query), `list` `item_media_field` (an icon name or a same-origin path, never an address) and `row_toggle`, `answer_blocks` `actions` map (resolved to the page's declared actions, package prefixes enforced), and the `navigate` action's `state` (seeded into the target page's state by `SchemaPage`). Icons: `bookmark`, `headphones`, `newspaper`. Needs spec-v0.1.159.

## [0.5.249] - ui-v0.5.249

`ImageGeneration` gains `onStop` (a Stop button in place of the hidden regenerate button while generating), `progress` (0 to 100, a thin bar on the card), `statusLabel` (the caption while generating, default "Generating"), `elapsedLabel` (a clock beside it), `stopLabel`, `sizeLabel` (the corner mark, default "1024 × 1024") and `size` (`default` or `large`; `large` fills the width up to 28rem). Without them the Element draws exactly as before. Additive.

## [0.5.248] - ui-v0.5.248

`ImageGallery` `size="large"` with a single picture now shows it at its own proportions (full gallery width, height from the picture, capped at 32rem, `object-contain`) instead of cropping it to a square; a wide banner or a tall poster is whole. Several pictures and the default size keep the square grid. The lightbox is unchanged. Additive.

## [0.5.247] - ui-v0.5.247

`FullLayout` (rail) gains `railApps` and `onRailAppPinChange`; `AppRail` gains `apps` and `onTogglePin` (type `RailApp`). The pinned apps draw as named icon links below the built-in destinations (at most six, the open one marked), and a grid button at the foot of the rail opens a popover that lists every app with a Pin or Unpin button (disabled with a reason while six are pinned). Without `apps` the rail is unchanged. Additive.

## [0.5.246] - ui-v0.5.246

`ImageGallery` gains `size` (`default` or `large`). `large` shows one picture across the whole gallery width instead of one grid cell; several pictures keep the grid, and the default is unchanged. Additive.

## [0.5.245] - ui-v0.5.245

`ImageEditor` Comment can make a change. `onComment(request, ctl)` now receives the same `{ signal, onProgress }` control a tool run gets, shows the progress and a Cancel while it waits, and may return `pending` (the picture the comment produced, the shape Erase already returns). The editor then shows it as a preview with Apply and Discard and saves it as a new version, exactly as for Erase. A reply with only `message` behaves as before. Additive.

## [0.5.244] - ui-v0.5.244

New Element `VideoPlayer` (`src/elements/video-player.tsx`) for generated clips. `status` is `queued`, `generating`, `ready`, `failed` or `cancelled`. While live it shows a stage with the engine's step (`phaseLabel`) or the place in line (`queuePosition`), a Progress bar (the engine's `progress` when given, otherwise a slow estimate from the elapsed time that never passes 90), an elapsed clock that ticks from `startedAt`, an optional `hint` line and a Stop button (`onStop`). Ready is the browser's own `<video>` with poster, controls, loop (default on) and inline playback, `aria-label` and a two-line caption from the prompt, then Download (the file link, or `onDownload`), Share (when `onShare`), Make another (`onMakeAnother`) and an `actions` slot. Failed is a destructive Alert with the reason and Try again; cancelled says nothing was kept. `copy` overrides every string. No network access inside the Element: all I/O is props. Additive.

## [0.5.243] - ui-v0.5.243

New Element `ImageEditor` (`src/elements/image-editor.tsx`), a ChatGPT-style picture editor, with the pure logic in `image-editor-state.ts` (stroke undo/redo, zoom, brush and aspect-locked resize math, region and coordinate conversion, version cursor) and the one hand-drawn piece, the pointer-driven `<canvas>`, in `image-editor-surface.tsx`. A stage shows the current version on a token-coloured checkerboard with zoom (10 to 400 percent, Fit, `+ - 0`, Ctrl/Cmd+wheel); a `role="toolbar"` ("Picture editing tools") switches between Markup (pen, highlighter, arrow, rectangle, ellipse, text, eight token colours, stroke size, Save flattens to a PNG), Comment (point or box plus a note, answered in an Alert), Remove BG, Erase (brush 4 to 200 px, `[` and `]`, mask PNG at the picture's size) and Resize (px or percent, aspect lock, max 8000 per side, Upscale 2x and 4x). Each operation runs through `onRunOperation`, shows Progress with Cancel, and lands as a preview with Apply (a new version, through `onApplyPending`) or Undo; errors show in an Alert with Try again. Undo and Redo (buttons, Cmd/Ctrl+Z, Shift, Ctrl+Y) take strokes first, then step through `versions`; Esc peels the comment box, a preview, the tool, then calls `onClose`. A Versions popover, Download and an optional Share complete the header. `variant="screen"` (and any width under 640) puts the toolbar below the stage. No network access inside the Element: all I/O is props. Additive.

## [0.5.242] - ui-v0.5.242

Edit action on pictures (image editor, slice A). `attachment.aui.tsx` exports `ImageEditContext` (default null) with `{ canEdit?, onEdit, label? }`: when provided, an image that is a message attachment (not the composer) shows a small pencil button at its top-start corner, named "Edit picture" (or `label`). It appears on hover or keyboard focus, always on touch (`@media (hover: none)`), and clicking it calls `onEdit({ id, name, src })` without opening the preview dialog. `ImageGallery` gains `onEditImage({ id, src, alt, index })`, `canEditImage` and `editLabel` with the same corner button per tile (tile open is not triggered); `AnswerBlockView` passes `onImageEdit(blockId, imageId)` through next to `onImageOpen`. Shared reveal classes live in `surfaces.tsx` (`imageEditRevealClass`). Additive: without the context or the props the markup is unchanged.

## [0.5.241] - ui-v0.5.241

`PlaceAdapter` gains an optional `remove(id)`: `LocationField` calls it after the person confirms Remove on a list entry, so the host can delete the place record (a tombstone with its clock stamp) instead of only unlisting it. The confirm text now says the place is deleted. The schema `picker` node is `w-full max-w-3xl`, the same width as the wide `weather_card`, so the two line up on a package page at 1440. Additive: an adapter without `remove` behaves as before.

## [0.5.240] - ui-v0.5.240

`weather_card` gains a `wide` variant for package pages. `WeatherCard variant="wide"` has the same hero (taller), full width up to `max-w-3xl`, an hourly strip (the next 24 `hourly` entries: hour read from the ISO string with no zone conversion, temperature, rain chance with the droplet from the same threshold as the daily columns; a list, each item labelled for assistive tech) and then the daily strip. No `hourly`: no strip. `AnswerBlockHandlers` takes `wide` (render-only, not a spec field) and `AnswerBlocksNodeView` passes it for every block. `full` and `compact` are unchanged. Additive.

## [0.5.239] - ui-v0.5.239

APP-KIND-02. The schema interpreter runs a package's own pages. `SchemaPage` takes `packageId` (and `hideTitle`): it mounts `PackageScopeContext`, inside which a binding resolves only under `/api/plugins/<id>/`, a `call` only under that prefix and `navigate` only under `/apps/<id>/` (anything else is refused before a request, writes one `app.page_rejected` warning with no path, and a refused binding gets its own query key so it can never overwrite another page's cache entry). Binding source `package` posts `params` (`$state.<name>` filled from page state) to `/api/plugins/<id>/data/<path>`; a param that carries `lat` and `lon` rides the body only, never the query key. New nodes `answer_blocks` (draws returned blocks through `AnswerBlockView`, with `kinds` and the kit's loading, error-with-retry and empty states) and `picker` (kit `Select`; fixed `leading` options plus the rows of a package data call; a `geolocation` option asks the browser only on that choice and keeps `<state>_geo` in memory). `SchemaPage` owns the page state the picker writes. New icons `cloud-off`, `cloud-sun`, `locate-fixed`, `map-pin`. Additive: Memory's page and every existing node are unchanged.

## [0.5.238] - ui-v0.5.238

New `PasscodeInput` (`src/ui/passcode-input.tsx`): exactly `digits` separate boxes for a numeric passcode, like the iCloud code prompt. One real hidden input behind the boxes handles typing, paste, the phone's numeric keypad and screen readers (`inputMode` numeric, autocomplete off so no SMS or password-manager prompt). Boxes show filled dots (`masked`, default on), a blinking caret, and a red state with a short shake when `invalid` (the shake and caret blink are `motion-safe:` only). `onComplete` fires when the last box fills. The group is labelled "Enter your N-digit passcode" and each box is announced by position. New `passcode-shake` and `passcode-caret` keyframes in `tokens.css`. Additive.

## [0.5.239] - ui-v0.5.239

`weather_card` gains a compact variant and a text alternative (WEATHER-CARD-01). `AnswerBlockView` takes `compact` (render-only, passed to the `weather_card` Element as `variant="compact"`): the hero alone, shorter, for a dashboard Today card. The hero now shows today's high and low, and a visually hidden sentence gives the place, the current conditions, the high and the low while the drawn hero is hidden from assistive technology. The full variant is unchanged. Additive.

## [0.5.236] - ui-v0.5.236

`Input` gains an optional `valid` prop: the border and focus ring take the success hue (`--hue-teal`) and `data-valid="true"` is set. `aria-invalid` still wins. Colour is never the only signal, so callers pair it with visible text or an icon. Default look is unchanged. Additive.

## [0.5.235] - ui-v0.5.235

`DropdownMenuContent` gains an optional `density="compact"` prop: single-line 32px rows, text-sm, 192px minimum width, the same size as the thread list row menu, so one conversation menu looks the same in the sidebar and the chat header. Items and checkbox items inside follow it. The row menu's minimum width is now 192px (was 128px). Default density is unchanged. Additive.

## [0.5.234] - ui-v0.5.234

`ReasoningTrigger` gains three optional props. `label` replaces the word "Reasoning" with a live status and cross-fades when it changes (no fade under `prefers-reduced-motion`), keeping the shimmer. `doneLabel(seconds)` builds the finished label from `duration`; the new `thoughtForLabel` gives "Thought for Ns" (whole seconds, minimum 1) and is replaceable to localize. `announce` adds one visually hidden polite status region and hides the live word from assistive technology while active, so rotating words are not read out. Without the props the trigger is unchanged ("Reasoning (Ns)"). Additive.

## [0.5.233] - ui-v0.5.233

The settings renderer draws the `location` selector (PLACE-ELEMENT-01a). New `LocationField`, built from shipped parts only: a Command-in-Popover search to add, the `List` primitive for entries, a DropdownMenu per entry (rename in a Dialog, move up, move down, remove behind `DestructiveConfirm`), a Select for a single value with Current location first, and a "Use current location" Button that is the only thing that asks the browser for a position. The host passes a `PlaceAdapter` (`places` on `SettingsRenderer` and `SettingRow`) for search, save, rename, labels and the prompt; without one the row keeps the "not supported" line. Additive.

## [0.5.232] - ui-v0.5.232

New `WeatherCard` Element (WEATHER-CARD-01), wired into `AnswerBlockView` as the `weather_card` kind (spec-v0.1.152): a hero whose gradient and motion follow a WMO weather code and day or night, with a strip of up to 8 daily columns (weekday, high, rain percent from 20 up or the sky icon). One table maps the 28 Open-Meteo codes to 8 sky classes (`weather-condition.ts`). The hero gradients are new `--weather-*` tokens in `tokens.css` (light, system dark and `.dark`); the sky effects (rain, snow, drifting clouds, twinkling stars, fog bands, storm flash) are CSS that moves only `transform` and `opacity`, stands still under `prefers-reduced-motion` and the calm ease setting, and uses at most 32 small elements. `hourly` is carried on the block but not drawn yet. Pin this tag together with spec-v0.1.152.

## [0.5.231] - ui-v0.5.231

`Tour` now calls `onFinish` when the last card is finished. The shown-card flag was stale inside the event handler, so Finish was never saved and the tour could start again.

## [0.5.230] - ui-v0.5.230

`Tour` cards shift and flip with 16px of viewport padding, so a card next to a sidebar target no longer renders off the edge of the screen.

## [0.5.226] - ui-v0.5.226

The `Wizard` aside layout is top-aligned: the eyebrow and title start at the same height on every step instead of being centered on the content, and tall steps are never clipped at the top. In the centered layout the segmented progress bar is now the divider above Back and Continue, so there is no second faint line below it and the row sits at the bottom edge.

## [0.5.225] - ui-v0.5.225

The `Wizard` aside layout keeps the step's eyebrow, title and description pinned at the top of the scrolling area, so only the step's content scrolls beneath them.

## [0.5.224] - ui-v0.5.224

Fixes the `Wizard` aside layout so the left column is exactly one screen tall: the header stays at the top, Back and Continue stay at the bottom, and only the content between them scrolls. Before, a long step grew the page and pushed the footer off screen.

## [0.5.223] - ui-v0.5.223

Adds `FolderPicker`, an additive primitive for choosing a folder: a breadcrumb path, a list of subfolders, Up, Choose this folder and New folder with an inline name field. Rows that cannot be used show their reason. It owns no data: it takes a listing, handlers and copy, with loading and error states. `FolderPickerShowcase` demonstrates it. No existing part changes.

## [0.5.222] - ui-v0.5.222

Adds an opt-in `typography="body"` mode to `Accordion` with 16px phone and 18px desktop text, generous row spacing, and muted detail copy. Existing accordion styling remains the default. Fixes the dark centered Wizard primary button with a light background and dark text; light theme colors stay the same.

## [0.5.221] - ui-v0.5.221

Fixes centered intro titles and content with an aside so they stay within the left pane and wrap at desktop widths. Intros without an aside keep their existing inset.

## [0.5.220] - ui-v0.5.220

Adds an intro presentation to `Wizard` centered layout, with a full-width header and footer, vertically centered left-side copy, a large title and lead text, and theme-aware typography and action tokens. Question steps keep a centered 40rem column with 32px headings. `WizardCenteredShowcase` demonstrates the intro layout.

## [0.5.220] - ui-v0.5.220

Adds optional `notes` and `actions` to `JobProgress`. Notes render as muted paragraphs, with one line in compact mode. Actions render as accessible buttons beside the progress content and support disabled and primary emphasis. Existing callers render unchanged.

## [0.5.219] - ui-v0.5.219

Adds an optional `aside` picture to `Wizard`. At the `lg` breakpoint and wider, the wizard uses the left half and the picture fills a sticky right half. Below `lg`, the picture is not mounted, so its image is not requested on phone screens. Without `aside`, existing layouts stay the same.

## [0.5.218] - ui-v0.5.218

Adds `layout="centered"` to `Wizard`, keeping the default single-column flow in a centered column with a 40rem maximum width. The `default` and `split` layouts are unchanged. `WizardCenteredShowcase` demonstrates the centered layout.

## [0.5.217] - ui-v0.5.217

Adds an optional responsive layout to `Wizard`. New optional props: `layout` (`"default"` or `"split"`), `heading`, `description`, `hero`, `stickyFooter` and `progress`. With `layout="split"` the screen is one centered column on a phone and two panes from the kit's `lg` breakpoint up (hero, heading and description left; the body right), with a full-width fixed bottom bar that carries the segmented progress along its top edge, Back as a link button on the left and the primary on the right. Screens change with a short CSS slide-and-fade that is off under reduced motion. `heading` is the one `h1`; `progress` replaces the step strip. `Progress` gains an optional `segments` count (determinate mode) that draws N rounded segments inside one `progressbar`. New size tokens: `--wizard-column-max`, `--wizard-section-gap`, `--wizard-bar-height`, and `--field-choice-padding` (default 0.625rem, today's choice-card padding; 1.25rem inside the split Wizard). Callers that pass none of the new props render exactly as before.

## [0.5.216] - ui-v0.5.216

Adds an optional `banner` slot to `Wizard`, rendered between its step list and scroll region. The banner stays outside the scroll region and existing callers render unchanged.

## [0.5.215] - ui-v0.5.215

Extends `JobProgress` for downloads with byte totals, smoothed speed, a stable ETA, per-file details in the kit Sheet, pause/stall resume and failure retry. The existing props and default presentation remain unchanged; the bar now uses the kit Progress primitive. `variant="compact"` is available for persistent progress strips.

## [0.5.214] - ui-v0.5.214

Adds optional tour targets to the full layout rail and its entries, the Incognito control, chat history, citations, and avatar primitive. `RailProfileMenu` accepts Help entries with caller labels and selection callbacks. All changes are additive.

## [0.5.211] - ui-v0.5.211

Adds the `QrCode` part, which renders an accessible SVG from a URL locally. Its dark modules and light quiet zone use scan-safe contrast tokens in both light and dark themes.

## [0.5.210] - ui-v0.5.210

Carousel adds `autoplayDelay` (default 8000 ms), controlled `paused` and `onPausedChange`, and pause-on-hover/focus behavior enabled by default when autoplay is on. Reduced-motion users start paused; manual navigation remains available with Embla animation disabled.

| Addition | Type | Default |
| --- | --- | --- |
| `Carousel.autoplayDelay` | milliseconds | `8000` |
| `Carousel.paused` / `onPausedChange` | controlled pause state | uncontrolled; internally resumes |
| `Carousel.pauseOnHover` / `pauseOnFocus` | boolean | follows `autoplay` |

## [0.5.204] - ui-v0.5.204

Adds optional `tourId` targets to the shell rail, profile menu trigger and chat thread root. Existing chat composer and thread list roots already forward `data-*` props.

## [0.5.203] - ui-v0.5.203

Adds the `Tour` primitive on React Joyride 3.2.0. Tours use kit `Card`, `Button` and `Progress` parts, adapt placement for phones, honor reduced motion, announce step counts, and report missing targets.

## [0.5.202] - ui-v0.5.202

Adds the shadcn Carousel on Embla, with optional autoplay disabled when reduced motion is requested.

## [0.5.201] - ui-v0.5.201

Adds the shadcn Alert to the kit with its default and destructive variants, plus a warning variant using the existing orange status hue token.
## [0.5.200] - ui-v0.5.200

Repairs ui-v0.5.199, which was cut against a commit that held only the generator, its test and the rail test (its package.json read 0.5.198, and tokens.css and the rail were never staged). ui-v0.5.199 is left as is and must not be used. This tag carries what 0.5.199 described: the ease token block in `tokens.css` (run `bun run gen:ease`, parity test holds it) and the app rail reading `--rail-width` and `--rail-button`, so it widens and its buttons grow at large targets (icons only, still permanent). New: `SettingRow` takes optional `note` (a summary line), `lockedReason` (disables the control and says why, hides the row's own reset) and `action` (one extra link button, such as "Back to Large"); `SettingsRenderer` takes `rowExtras`, a map by key. All additive.

## [0.5.198] - ui-v0.5.198

`OptionMatrix` draws its boxes with the kit `Checkbox` (`ui/checkbox`), whose tap area
reaches the 48px floor, instead of the dashboard one (40x32). No prop changes.

## [0.5.197] - ui-v0.5.197

`OptionMatrix` (SETTINGS-LAYERS-01d): a row may carry a `note` (who set it) and a
`resetLabel`; with `onReset` the row shows a small link button that puts it back to
its default ("Back to Teen"). Additive; a grid that sets neither is unchanged.

## [0.5.196] - ui-v0.5.196

`OptionMatrix` and the `matrix` card: a row can be unavailable to one audience
(its policy row names `offered_for`); that box shows unchecked and disabled, with
the card's `unavailable_note` under the grid. The row heading comes from the card's
`rows_label`, and `locked_note` is now optional. `matrix.rows` may name
`news/feed-lists` (KS-05). Nothing changes for the Blocked sites card.

## [0.5.195] - ui-v0.5.195

`OptionMatrix`: the row label and its one-line description wrap instead of
staying on one line, so the audience columns stay on screen at phone width;
the locked-box reason is small text inside the card's padding (MINOR-SEARCH-01e-10).

## [0.5.194] - ui-v0.5.194

`OptionMatrix` (Table and Checkbox, no new primitive) and a `matrix` prop on
`SettingsRenderer`: a settings card can draw a row-by-audience grid of tick
boxes that writes the same multi-select keys it replaces (MINOR-SEARCH-01e-10).
Locked cells show checked and disabled with one plain reason under the grid.
`AreaCard.matrix` is typed in `settingsAudience.ts`, and `household.blocked_sites`
is titled "Blocked sites".

## [0.5.193] - ui-v0.5.193

`Citation` (the inline `[n]` chip) opens its excerpt on a tap when the source
has no `href` and the pointer is touch, and closes on a second tap or a tap
elsewhere. Before, the excerpt opened on hover and keyboard focus only, so on a
touch screen (where a tapped button does not always take focus) a child could
not read it. A chip with an `href` stays a link, and mouse and keyboard
behavior is unchanged. No prop changes.

## [0.5.192] - ui-v0.5.192

`SettingRow` (and so `SettingsRenderer`) draws a `select` selector whose
`range.multiple` is true as a chips Combobox (new `OptionMultiSelect`): the
value is an array, option names come from the spec's `copy.option_labels`
(falling back to the title-cased id). A `select` without `range.multiple` is
unchanged. No existing prop changes.

## [0.5.191] - ui-v0.5.191

`Sources` (and the inline `Citation` popup) gain an optional `detail` string on
each source (KS-02F-KIT), for a licence and snapshot line that does not fit
the truncated domain. The list layout renders it as its own wrapping second
line under the title row; the grid layout renders it under the title. When
absent the output is unchanged.

| Addition | Type | Default |
| --- | --- | --- |
| `Source.detail` (`sources.tsx`, `inline-citation.tsx`) | `string` | unset; nothing rendered |

## [0.5.190] - ui-v0.5.190

`Badge` gains an additive `placement` axis so a caller never needs a
`className` to pin a count or status dot to a corner (RULE9-COMMONS-VARIANTS-01,
Home rule 9). Both the dashboard and kit badges get it; the default adds no
classes. The parent must be `relative`. `BadgeVariantsShowcase` shows it.

| Addition | Type | Default |
| --- | --- | --- |
| `Badge.placement` | `"inline" \| "corner"` (absolute, top-end) | `"inline"` |

## [0.5.189] - ui-v0.5.189

`Badge` gains an additive `tone` axis so a caller never needs a `className`
to paint a status fill (RULE9-COMMONS-VARIANTS-01, Home rule 9). Both the
dashboard and kit badges get it; the default adds no classes. Covers Home's
`bg-[var(--hue-teal)]` and `bg-[var(--hue-orange)]` (ModelsSection fit badge),
with `text-foreground`. Use it with `variant="secondary"` or `"default"`; the
destructive variant keeps its own dark fill. `BadgeVariantsShowcase` shows it.

| Addition | Type | Default |
| --- | --- | --- |
| `Badge.tone` | `"default" \| "success" \| "warning"` (teal, orange) | `"default"` |

## [0.5.188] - ui-v0.5.188

`PopoverContent` gains two additive variants so a caller never needs a
`className` for padding or width (RULE9-COMMONS-VARIANTS-01, Home rule 9).
Both the dashboard and kit popovers get them; every default adds no classes.
Covers Home's `p-0 w-auto` on `PopoverContent` (StatusBoard date picker).
`PopoverVariantsShowcase` shows them.

| Addition | Type | Default |
| --- | --- | --- |
| `PopoverContent.padding` | `"default" \| "none"` | `"default"` |
| `PopoverContent.width` | `"default" \| "auto"` | `"default"` |

## [0.5.187] - ui-v0.5.187

`SelectTrigger` gains additive variants so a caller never needs a
`className` for touch height or width (RULE9-COMMONS-VARIANTS-01, Home rule 9).
Every default adds no classes. Covers Home's `min-h-12 w-full` on
`SelectTrigger` (StatusBoard). `SelectVariantsShowcase` shows them.

| Addition | Type | Default |
| --- | --- | --- |
| `SelectTrigger.size` (dashboard) | adds `"touch"` (auto height, 48px floor) to `"sm" \| "default" \| "row"` | `"default"` |
| `SelectTrigger.width` (dashboard and kit) | `"fit" \| "full"` | `"fit"` |

## [0.5.186] - ui-v0.5.186

`DialogContent` gains two additive variants so a caller never needs a
`className` for width or scrolling (RULE9-COMMONS-VARIANTS-01, Home rule 9).
Both families get them: `src/dashboard/components/ui/dialog.tsx` and
`src/ui/dialog.tsx`. Every default adds no classes. Covers Home's
`max-h-screen overflow-y-auto sm:max-w-lg` on `DialogContent`.
`DialogVariantsShowcase` shows them.

| Addition | Type | Default |
| --- | --- | --- |
| `DialogContent.size` (dashboard) | `"default" \| "lg" \| "xl"` (sm:max-w-sm, lg, 2xl) | `"default"` |
| `DialogContent.size` (kit, default variant) | adds `"sm"` and `"xl"` to `"default" \| "lg"` | `"default"` |
| `DialogContent.scroll` | `"none" \| "viewport"` (max-h-screen, overflow-y-auto) | `"none"` |

## [0.5.185] - ui-v0.5.185

`Button` (`src/ui/button.tsx`) gains four additive layout variants so a caller
never needs a `className` for layout (RULE9-COMMONS-VARIANTS-01, Home rule 9).
Every default adds no classes: a Button that sets none renders exactly as
before. `ButtonVariantsShowcase` shows them.

| Addition | Type | Default |
| --- | --- | --- |
| `Button.align` | `"center" \| "start"` | `"center"` |
| `Button.height` | `"fixed" \| "auto"` (auto keeps the 48px minimum) | `"fixed"` |
| `Button.width` | `"auto" \| "full"` | `"auto"` |
| `Button.wrap` | `"nowrap" \| "wrap"` | `"nowrap"` |

## [0.5.184] - ui-v0.5.184

NEXT-RETIRE-02D: the app menu stops emitting the preview-era `/next` urls.
`sidebaritems` now links Home, Chat, Library and Family to `/`, `/chat`,
`/files` and `/people`; the user menu and the header profile menu link
Settings to `/settings`. Those are the paths Home mounts its pages at, so no
click passes through a `/next` redirect. `railHref` and the `NavCollapse`
active check still strip a leading `/next` from a host-supplied menu, so a
custom menu written under `/next` keeps working. No API change.

## [0.5.183] - ui-v0.5.183

GENUI-13b: `AnswerBlockView` ignores placement. It passes only the block's
`props` to the Element and forwards no envelope field (`after_paragraph`
included) as a prop or an attribute; a kit test proves the markup is the same
with and without it. Where a block sits in a reply is message part order (a
text part, the block part, a text part), which assistant-ui already renders;
the kit adds no layout or text-splitting logic. `AnswerBlockInlineShowcase`
adds one story with a block between two paragraphs. No API change.

## [0.5.182] - ui-v0.5.182

`AnswerBlockView` (`src/elements/answer-block.tsx`) renders a spec
`AnswerBlock` (GENUI-01) with the kit Element of the same name:
`spec_sheet`, `data_table`, `chart`, `timeline`, `todo_list`,
`image_gallery`, `schedule_card`, `comparison`. It validates the block with
the spec's own model; an unknown `kind`, props that fail validation or an
Element that throws render the block's `alt` sentence (nothing when there is
none), never an error. No Home knowledge: the host passes handlers. Additive.
`AnswerBlockShowcase` renders every kind from the spec's valid fixtures plus
both fallback paths.

| Addition | Type | Default |
| --- | --- | --- |
| `AnswerBlockView.block` | `unknown` (an `AnswerBlock`) | required |
| `AnswerBlockView.resolveImageSrc` | `(src: string) => string` | unset; `src` as given |
| `AnswerBlockView.onImageOpen` | `(blockId: string, imageId: string) => void` | unset |
| `AnswerBlockView.onScheduleToggle` | `(blockId: string) => void` | unset; the toggle does nothing |

## [0.5.181] - ui-v0.5.181

### SEARCH-MODAL-SIZE-02 large header search dialog

Additive `size?: "default" | "lg"` on `HeaderSearch` and on the dashboard
`CommandDialog` (`dashboard/components/ui/command.tsx`, the one `HeaderSearch`
is built on; not `ui/src/ui/command.tsx`). `lg` matches the 0.5.179 palette:
48rem wide, 36rem tall, centered, both capped to the viewport (`100dvh - 4rem`),
full width minus 2rem gutters on phones, the result list scrolling inside.
`HeaderSearch` defaults to `lg` (its only consumers, `Header` and `AppRail`,
open the same dialog); pass `size="default"` for the earlier small dialog.
`CommandDialog` itself is unchanged unless `size="lg"` is passed.

## [0.5.180] - ui-v0.5.180

Additive only. `ComposerMenuLabel` is a group heading for use inside
`ComposerMenu`. `ToolError` accepts optional `details` (a collapsed disclosure
under the message, summary text from `detailsLabel`, default "Details") and
`actions` (controls drawn at the start of the action row). Omitted, the
output is unchanged.

## [0.5.179] - ui-v0.5.179

### SEARCH-MODAL-SIZE-01 large command palette dialog

Additive `size?: "default" | "lg"` on `CommandPaletteDialog`, `CommandPalette`
and `DialogContent` (command variant). `lg` is a 48rem-wide dialog with a
fixed height of 36rem capped to the viewport (`100dvh - 4rem`), the list
scrolling inside. Without it nothing changes.

## [0.5.178] - ui-v0.5.178

### CHAT-COMPOSER-SLOT-01 reserved composer notice line

Additive `Thread.components.composerNoticeReserve` (default off): the
composer notice slot is always one fixed 24px line (the height of an xs
button), empty or filled, with single-line truncation, so the composer's
bottom spacing no longer changes when a notice appears. Without it nothing
changes.

## [0.5.177] - ui-v0.5.177

### STATUS-COLORS-01 menu count badge

The notification count badge in the profile menu was unreadable on hover or
focus in dark mode: the kit menu item recolors every descendant to
`accent-foreground` on focus, which is light on the badge's light
`bg-foreground`. The badge now sets its own text color as important.

## [0.5.176] - ui-v0.5.176

### STATUS-COLORS-01 one status palette

Four additive tokens, `--status-ok`, `--status-warning`, `--status-error`
and `--status-unknown`, one literal value per theme (contrast-checked 3:1
on page and card). The rail app LED (state-aware through the new optional
`level` on the `itemStatus` result; absent keeps the old warning color),
the profile LED, `Status`/`StatusIndicator` and `UptimeStrip` all draw from
them through `ui/status-colors.ts`, so the same state is the same color on
every surface. No prop was removed; `--hue-*`, `--destructive` and
`--tint-attention*` are unchanged for non-status uses.

## [0.5.175] - ui-v0.5.175

### SETTINGS-APPEARANCE-01 tokens and profile accent variants

The named looks use distinct, contrast-checked primary tokens. Card and
Avatar accept an additive profile accent variant that reads the shared
profile accent tokens; Avatar also exposes the existing profile size as a
kit variant.

## [0.5.174] - ui-v0.5.174

### SETTINGS-SAVE-01 saved status

SettingsRenderer shows a short saved status after a setting write or reset
succeeds, and clears it when another write begins.

## [0.5.173] - ui-v0.5.173

### ELT-T1-22 TraceWaterfall contrast

`TraceWaterfall` span names use `text-muted-foreground`; duration values
already use the token. Both clear WCAG AA contrast on light and dark kit
surfaces. Layout and typography are unchanged. Added a render regression
test and showcase.

## [0.5.172] - ui-v0.5.172

### ELT-T1-20 compact ThreadSearch radius

The compact input-only `ThreadSearch` uses an 8px radius in the kit, matching
the ED-031 field geometry. The default field is unchanged.

## [0.5.171] - ui-v0.5.171

### ELT-T1-20 compact row surface sizing

Keep compact thread rows at 36px on fine-pointer surfaces while coarse-pointer
surfaces retain the 48px row height and target. The `--aui-thread-list-item-min-height`
token remains 48px by default.

## [0.5.170] - ui-v0.5.170

### ELT-T1-20 compact thread rows (additive)

The thread item root and trigger read `--aui-thread-list-item-min-height`,
which defaults to 48px. On fine-pointer surfaces, `ThreadListSidebar` with
`variant="compact"` sets the token to 36px; the compact row's 48px pointer
target remains. Coarse-pointer surfaces and default thread lists keep their
48px minimum.

## [0.5.169] - ui-v0.5.169

### ELT-T1-20 ThreadSearch density (additive)

`ThreadSearch` accepts `density="compact"` for an input-only search field. It
uses a 36px height, 14px text, 8px radius and 16px icon. The default density,
matching order and Enter, arrow and Escape behavior are unchanged.

## [0.5.168] - ui-v0.5.168

- Add a compact thread-list sidebar with empty-by-default header and footer slots, project and pin support, temporary-chat suppression, and host-controlled hover peek.
- Preserve the existing thread-list defaults while adding compact row, search, project, and group spacing.

## [0.5.167] - ui-v0.5.167

### ELT-T1-K06 activity card props (additive)

`TaskCard` and `BackgroundInbox` accept `calm` to stop their running
spinner and `size="comfortable"` to raise kit-owned text to the 16px base
token. Both props are optional: omitted props preserve the existing
animation and text sizing, including the existing reduced-motion behavior.

### ELT-T1-K07 Thread quote slots (additive)

`ThreadComponents.SelectionToolbar` mounts inside each user message's
content wrapper, and `ThreadComponents.ComposerQuotePreview` mounts in the
composer shell after attachments and before the input. Both slots are empty
when unset, preserving the default Thread layout.

## [0.5.166] - ui-v0.5.166

### ELT-T1-K02b additive Element props

The generic `DataTable` supports upstream per-column format descriptors and
format defaults keyed by column id. `ImageGeneration` accepts `onRegenerate`;
`AgentPlan` accepts `title`; `Chart` accepts `trend` and `upIsGood`;
`JobProgress` accepts `outcome` and `elapsedMs`; `TerminalBlock` accepts
`exitCode`, `stderr`, `cwd`, `durationMs`, `truncated`, and
`maxCollapsedLines`; `TodoList` accepts `title`, `description`, `maxVisible`,
and item descriptions. `MobileComposerRuntime` adds a composer-primitives
connected form while the presentational `MobileComposer` remains available.
Existing component shapes and defaults remain supported.

## [0.5.165] - ui-v0.5.165

### ELT-T1-13b table widths (additive)

`DataTableColumn` accepts `minWidth` in pixels. The kit applies it as an inline
minimum width to desktop column headers and cells; card mode ignores it. The
default columns and their sizing are unchanged.

## [0.5.164] - ui-v0.5.164

### ELT-T1-K02 data-table (additive)

`elements/data-table` is now a generic table: `DataTable<Row>` takes `columns`
(`DataTableColumn<Row>`), `getRowId`, `emptyLabel`, and two kit slots,
`toolbar` (above the header, for a filter box) and `rowActions(row)` (at the
end of every row). With no `columns` it renders the ModelUsage demo shape
exactly as before, and `cycle` is now optional. Not done: a refresh against the
upstream registry source, which was not reachable from this session.

## [0.5.163] - ui-v0.5.163

### ELT-T1-K05 (additive)

`RecommendationCard`: `confidenceLabel` and `acceptedLabel` are now optional,
and the confidence bars, the Accept button and the Alternatives button render
only when `confidenceLabel`, `onAccept` and `onAlternatives` are given. A caller
with no real confidence figure no longer shows an invented one. Callers that
pass all three props render as before; a caller that omitted a handler used to
get an inert button and now gets none.

## [0.5.162] - ui-v0.5.162

### ELT-T1-K04 tooltip half (additive)

`assistant-ui/tooltip-icon-button` gains a `hitArea48` prop, default `true`, so
the default markup is unchanged. `hitArea48={false}` drops the 48px
pseudo-element hit area; callers opt out through the prop, never className.

## [0.5.161] - ui-v0.5.161

### ELT-T1-16 (additive)

`StoppedRun` renders its Discard button only when an `onDiscard` handler is
provided. Existing callers that provide the handler keep the same behavior.

## [0.5.159] - ui-v0.5.159

### ELT-T1-07 (additive)

`QuotaBanner` accepts `formatAmount` to display readable values with their
unit while keeping the numeric values for its meter. Without the prop, the
existing raw value and unit text is unchanged.

## [0.5.157] - ui-v0.5.157

### PROJECTS-UI-04 (additive)

Adds the `ProjectHomeHeader` and `ProjectHomeTabs` kit compositions for a
project home page, including access-aware actions, the Chats page-row list,
and Sources/Artifacts empty states. Thread page slots accept direct Element
content so hosts do not need wrapper components.

## [0.5.156] - ui-v0.5.156

### PROJECTS-KIT-02 (additive)

`ThreadListProjects` accepts `rowVariant="page"` and page-row data keyed by
thread id. Page rows show the thread title, an optional one-line preview, an
optional relative date, and an optional `ProjectMark`; without the new props,
the existing compact thread row is unchanged. `ThreadListPageRowsShowcase`
demonstrates the page-row variant.

## [0.5.155] - ui-v0.5.155

### ELT-T1-05 (additive)

`TraceWaterfall` accepts the `skipped` span status and labels it truthfully.

## [0.5.154] - ui-v0.5.154

### A11Y-STATUS-RED (additive)

`Timeline` accepts `animate={false}` to render event rows immediately without
entrance motion. The default retains the existing animation.

## [0.5.153] - ui-v0.5.153

### COLUMN-NUMBERS-01

Day group headers render only their label; the array position is no longer
passed as optional content after the heading.

## [0.5.152] - ui-v0.5.152

### SETTINGS-NAV-01 (additive)

`SettingsShell` accepts a persistent `labels.columnTitle`, and the app rail
accepts `activeAppHref` so a host can keep the app that opened Settings
selected. Omitted props preserve existing behavior.

## [0.5.148] - ui-v0.5.148

### PI-RENDER-01 (safe by default)

Markdown reply images load only through the hub answer-image proxy. Unlisted
links render as plain text with their destination visible; exact trusted links
remain links.

## [0.5.145] - ui-v0.5.145

### A11Y-COLUMN-01 follow-up (additive)

Thread history row title controls keep their compact appearance while receiving
48px hit areas.

## [0.5.140] - ui-v0.5.140

### SETTINGS-DOCK-01 follow-up

The docked SettingsShell renders through a kit-owned portal so its viewport
layout is independent of the centered page container it replaces.

## [0.5.139] - ui-v0.5.139

### SETTINGS-DOCK-01 follow-up

The fixed docked shell uses intrinsic width resolution with its viewport edge
anchors, preventing the workspace's containing width from causing horizontal
overflow.

## [0.5.138] - ui-v0.5.138

### SETTINGS-DOCK-01 (additive)

`SettingsShell` accepts `backLink`, `layout="docked"` and a controlled
`collapsible` column contract. Docked mode fills the viewport beside the
permanent 56 px app rail while retaining the centered content width. The
controlled column supports an in-column toggle, a header toggle while hidden,
and a hover peek; omitting all new props preserves the existing shell.

## [0.5.137] - ui-v0.5.137

### A11Y-COLUMN-01 (additive)

Thread list New Chat and More options controls keep their compact visual sizes
while receiving 48px hit areas.

## [0.5.136] - ui-v0.5.136

### PROJECTS-KIT-01b (additive)

New `ProjectSettingsDialog` (ChatGPT's Project settings: name with the icon
button, description and instructions with counters at 500 and 1500, memory
select, Delete project behind a confirm; saves only the changed fields; a
`readOnly` mode and `memoryModes` to hide the memory control) and
`ProjectShareDialog` (each listed person with No access, Can use or Can edit).
Both take the record, the copy and the handlers; nothing is fetched here.

## [0.5.135] - ui-v0.5.135

### PROJECTS-KIT-01 (additive)

New `ProjectMark` (a project's icon in its colour; one drawing for the column,
listing, page header and dialog), `ProjectIconPicker` (the icon button beside the
name field with the colour and icon grids), `PROJECT_HUES` and
`PROJECT_ICON_NAMES` (equal to spec `vocab/project-icons.json`, tested).
`ThreadListProjects.folders` items take optional `icon`, `color`, `pinned`;
new optional callbacks `onOpen` (name opens the page, chevron still folds),
`onEdit`, `onPin`, `onSeeAll` with labels; pinned projects list under Pinned.
`Thread` components take `composerPlaceholder`, `BelowComposer` and
`emptyLayout: "top"` (a page layout). `Textarea` takes `showCount`. Sixteen
project icons join the registry. Teal and orange are now themed like green and
yellow (deeper in the light root, so they clear the 3:1 floor); contrast tests
cover them in both themes. Everything is absent-safe: without the new props
nothing changes.

## [0.5.134] - ui-v0.5.134

(ui-v0.5.133 was tagged with a stale package.json version and is not used.)

### FEEDBACK-CANCEL-01 (additive)

`FeedbackDialog` takes an optional `onCancel`. When given, the dialog shows a
Cancel button beside Send feedback and also calls it on Escape and on a press
outside the dialog; it never calls `onSubmit`, and the thanks line (sent) has
no Cancel. Without it nothing changes. Keeping or clearing the rating is the
host's call.

## [0.5.132] - ui-v0.5.132

### KIT-SET-05 (additive, three pure bug fixes)

Accessibility and look fixes found by Home's APP-SET-02 gate.
New and additive: `SettingsShell` takes `contentAs` ("main" default, or
"section" for a host that already has a main landmark); `SettingsRenderer`
takes `headingLevel` (2 or 3) and inside a `SettingsShell` card titles are h2
(alone they stay h3); tokens `--settings-column-row-gap` (18px) and
`--settings-shell-min-height` (100svh); light-mode settings tokens (off-white
card with a hairline on the page, helper text 62 percent).
Pure bug fixes that change a default: an `ItemGroup variant="card"` no longer
carries `role="list"` (it held separators and a fold, which are not list items;
the plain stack keeps it); the `size="row"` 48 px hit area (`HIT_AREA_ROW`) is
always on instead of coarse-pointer only, 10 px above and below and 4 px each
side, as is the `Switch size="md"` and the settings `SidebarMenuButton`
(9 px above and below, so the column's row gap went from 1px to 18px so
neighbouring targets tile); the settings search and every row text field sit in a
`HitField` label that supplies the 48 px target; a non-switch control drops under
its helper text below `sm`; the shell fills the viewport and stretches column and
pane; the row title is `text-foreground`.

## [0.5.131] - ui-v0.5.131

### ENGINE-DOWN-UI-01 (additive)

`Thread` takes `components.engineDown`, a short reason string (for example
"Chat is paused"). While it is set every part that needs the engine uses its
own disabled state and names the reason in its accessible name: the welcome
and follow-up suggestions, Refresh, the user Retry and Edit buttons, the edit
composer's Update, and Send (it implies `sendHeld`). Copy, Read aloud, feedback,
the More menu, the branch picker and typing are untouched. Unset, nothing
changes. Also additive: `EmptyStateSuggestion` has a disabled look,
`ErrorState` takes `retryDisabled` (a reason), `RegenerateMenu` takes
`disabled` (a reason).

## [0.5.130] - ui-v0.5.130

### KIT-SET-02 (additive)

`SettingsShell`, the one settings shell (RULES S4): a 288 px column (area
title, pill search, grouped section rows, arrow rows that leave for another
page and describe themselves as "Opens another page") beside a centred 728 px
content pane with its page title. Built from the dashboard Sidebar and Item
parts and the `--settings-*` tokens. The host passes the area (spec
`SettingsArea`), the viewer, the open section, `onNavigate`, the search query
and the content. Below `lg` it drills in (column alone, then the open section
under a back row); from `lg` up both panes sit side by side. Its own
`SidebarProvider` takes no Cmd+B.

Pure helpers: `searchSettings(area, registry, values, viewer, query)` (one area,
only keys the viewer may see: hidden sections, cards, expert keys, other
products' keys and keys with no loaded value never appear; a direct key match
wins, a section label or keyword answers only when no key matches), and
`visibleGroups`, `visibleCards`, `firstVisibleSection`, `roleAllows`,
`audienceAllows`, `resolveHref` for the role, band and capability rules.

Also: tokens `--settings-page`, `--settings-column`, `--settings-column-divider`
(Home's shell tones when present, the same mixes otherwise); icons
`arrow-up-right`, `hard-drive`, `house`, `keyboard`, `laptop`, `palette`,
`terminal`, `user-round`; `SettingsShellShowcase`.

## [0.5.129] - ui-v0.5.129

### KIT-SET-03 (settings renderer refreshed onto the dashboard parts)

`SettingsRenderer` and a new `SettingRow` draw each registry group as one
card of `Item size="setting"` rows (inset dividers, a "Show N advanced
settings" fold row, an inline Alert for a failed write, `Empty` for no
match), built from the shipped dashboard parts only. They replace Home's
`NextSettingField`, `NextSettingsRenderer` and `PersonMultiSelect`, whose
behaviour moved in: switch, select (locale shown as a language name), number
and time inputs, text and URL as a muted value plus Change with an inline
editor, secret as Set or Not set plus a write-only password editor (a secret
is never drawn, and `voice.hf_token` keeps its dedicated-flow exception),
person multi-select, reset, and the draft, revert and re-sync rules.

New optional `SettingsRenderer` props: `only`, `includeKeys`,
`includeKeysByGroup`, `expandAdvanced`, `titleOverrides`, `plainRows`,
`mergeGroups`, `people`, `focusKey` (scroll to and focus a `#<key>` row), and
`beforeChange(key, value)` (return `true` to write, or a sentence to refuse;
Home uses it for the browser alert permission). `SettingField.tsx` stays as a
shim re-exporting `titleCaseOption`, `localeDisplayName` and the row until
Home stops importing it (APP-SET-05). The old `@/kit/ui/*` based
implementations are gone. `middleEllipsis` joins the label helpers.

## [0.5.128] - ui-v0.5.128

### KIT-SET-04 (additive)

`RailProfileMenu` takes an optional `homeSettings: { href, label }` and draws
that row right after Settings, for the household's owner and admins (the
host decides who). Without the prop the menu is unchanged. The label is the
host's copy; the Incognito row is not touched.

## [0.5.127] - ui-v0.5.127

### KIT-SET-01 (additive; defaults unchanged)

The look of the one settings shell (ChatGPT settings reference, design note
APP-SETTINGS-DESIGN.md section 4), as additive variants and tokens. Every
part renders byte-identical markup when the new prop is unset
(`settings-default-markup.json` holds the markup from before the change).

- Tokens in `tokens.css`: `--settings-*` colours as mixes of the active
  `--background` toward `--foreground` (light mirrors dark; every look follows
  because they sit on `body` too), sizes (288 px column, 728 px content, 12 px
  card and 8 px control radii), `--switch-checked` (defaults to `--primary`),
  and the matching Tailwind colours (`bg-settings-card` and siblings).
- `ItemGroup variant="card"`, `Item size="setting"`, `ItemSeparator
  variant="inset"`, `ItemDescription clamp={false}`.
- `Switch size="md"` (32 x 20, 16 px knob).
- `size="row"` (28 px, 8 px radius, 48 px touch overhang on coarse pointers)
  on `Button`, `SelectTrigger` and `Input`.
- `SidebarInput variant="pill"`, `SidebarMenuButton size="settings"`,
  `SidebarProvider keyboardShortcut` (`false` keeps a second provider off
  Cmd+B).
- `SettingsShowcase` entry for Home's UI showcase.

## [0.5.126] - ui-v0.5.126

### SAFETY-NOTICE-01

`GuardrailNotice` gains optional, additive props for a notice that must
read as support, not refusal: `tone: "support"` draws a helping-hands glyph
on the neutral field instead of the amber shield; `policy` may be left out
(no mono tag then); `explanation` may be left out (the title is then the
notice's one sentence and wraps instead of truncating); `actions` draws
links the person can follow (`tel:`, `sms:`, `https:` in a new tab with no
referrer). With none of them set the notice is unchanged. Tests cover the
unset case and each prop.

## [0.5.125] - ui-v0.5.125

### ELT-PALETTE-01 (additive)

Adds `CommandPaletteDialog`, a controlled, accessible Dialog composition for
the command-palette Element. The kit's DialogContent owns the compact command
frame through its `command` variant, so consumers pass command data and
handlers without reshaping kit parts.

## [0.5.123] - ui-v0.5.123

### PROJECTS-01b (touch floor)

The thread list's projects "+" and each project row's menu button keep
their 24px look and gain a transparent 12px overhang, so both meet the
48px touch-target floor (Home's a11y pass caught the "+").

## [0.5.122] - ui-v0.5.122

### K06 (contrast sweep, whole kit)

Every remaining low-opacity text colour in the Elements, the dashboard tabs and
the assistant-ui parts now uses `text-muted-foreground` (6.1:1 on the light
page, 9.9:1 on the dark page): `text-foreground/20` to `/60` on timeline
timestamps and detail text, labels, captions, row metadata and placeholders,
plus `text-muted-foreground/60` to `/80` on text. Icons, the disabled send
button and disabled option rows keep their treatment; TerminalBlock ink text
uses `text-background/60` (6.5:1). Class names only, no props or markup
changes. New `src/text-opacity-contrast.test.ts` fails any text opacity
utility below 4.5:1 on the kit surfaces in both themes, with a reasoned
allowlist.

## [0.5.121] - ui-v0.5.121

### CHAT-PROJECT-01 (PROJECTS-01b): projects in the thread list

`ThreadListItems` gains an opt-in `projects` prop (`ThreadListProjects`). A
host that passes none renders exactly as before.

- A chat whose custom metadata carries `folder_id` naming a listed project
  leaves the day groups and lists under a Projects section, after Pinned and
  before Today. A pinned chat stays under Pinned only, and a search lists
  matches flat, so a chat is never shown twice.
- Each project is a row with a folder glyph that opens and closes (click,
  Enter or Space, ArrowRight and ArrowLeft) with the collapsible animation
  (none under reduced motion), its chats indented, "Show more" after six.
- The chat row menu gains "Move to project" (the menu turns into the list of
  projects, with Back) and "Remove from project"; a chat row can be dragged
  onto a project row (native drag and drop, no new dependency). Moving calls
  the thread list's own `updateCustom` with the new `folder_id`, the same
  channel pinning uses.
- With `canManage`, the section label's "+" makes a project from an inline
  field, and a project's menu renames it inline and deletes it after an
  inline confirmation (never a floating dialog). `onNewChat` adds "New chat
  in project". `canMove: false` turns moving off. Every word is a label prop.
- New data-slots for host styling: `aui_thread-list-projects`,
  `aui_thread-list-project`, `-project-trigger`, `-project-icon`,
  `-project-title`, `-project-chevron`, `-project-more`, `-project-items`,
  `-project-empty`, `-project-show-more`, `-project-confirm`,
  `-project-name`, `aui_thread-list-section-action`.

Reuse check: assistant-ui 0.15.21 has no thread grouping API (its thread
list scopes expose ids, items and `updateCustom` only, and
ThreadListItemMore has no submenu part), and `threadlist-sidebar` is a
no-fit, so the grouping extends the vendored thread list the way pinning
did (ui-v0.5.95). The project menu is Radix DropdownMenu from `radix-ui`,
the open and close is the elements' own Collapsible. Tests:
`thread-list.projects.aui.test.tsx`.
### K05 (contrast)

NumberTicker labels and readable secondary text across the Elements use the
contrast-safe `text-muted-foreground` token instead of low-opacity foreground
text. Icon-only, disabled, and placeholder treatments keep their existing
styles.

## [0.5.120] - ui-v0.5.120

### K05 (contrast)

NumberTicker labels and readable secondary text across the Elements use the
contrast-safe `text-muted-foreground` token instead of low-opacity foreground
text. Icon-only, disabled, and placeholder treatments keep their existing
styles.

## [0.5.119] - ui-v0.5.119

### ELT-COMPOSER-KIT-01 (additive, compact density)

The label-only model state (a `ModelSelectorValue` with no trigger, shown when
a hub has one model) gets the same quiet label look and a 10rem truncation
contract in the compact composer, and the phone rule that puts the text on its
own row now reacts to the trigger or the label-only value, so the label no
longer overlaps the placeholder at 390px.

## [0.5.117] - ui-v0.5.117

### ELT-T1-K01a (additive)

Vendored from assistant-ui's Elements, nothing wired into Home: `OptionList`,
`QuestionFlow`, `quote.aui` (`SelectionToolbar`, `QuoteBlock`,
`ComposerQuotePreview`), `heat-graph` (parts on kit tokens), and the runtime
forms of the composer family: `composer-trigger-popover.aui`,
`composer-mentions.aui`, `composer-slash-commands.aui`,
`composer-attachments.aui`, `composer-context.aui`,
`composer-model-picker.aui` and `composer-voice.aui` (including
`ComposerVoiceLevels`, a waveform that draws levels it is given). No external
URL default ships in any of them (`vendored-no-remote.test.ts`). `ActivityGraph`
now composes the `heat-graph` parts; its props and markup are unchanged
(snapshot test). `quote-reply.tsx` is superseded by `quote.aui.tsx` and stays
until its last caller moves. `composer.tsx`, `thread.aui.tsx` and
`thread-composer.css` are untouched.

## [0.5.116] - ui-v0.5.116

### ELT-T1-K03 (additive)

Optional props the Home Elements slices wait on. A render that sets none of the
new props is the markup it was before, with three exceptions that follow the
slice text and are named in the notes below. No prop is removed, renamed or
repurposed; props that were required are now optional.

| Element | Prop | Type | When unset |
| --- | --- | --- | --- |
| `ComparisonCard` | `recommendedId`, `reason` | `string` (both were required) | no pick marker, no closing line |
| `ModelPicker` | `price` (was required) | `string` | price line hidden |
| `ModelPicker` | `status` | `{ label: string; tone?: "neutral" \| "good" \| "warn" \| "bad" }` | no chip |
| `ModelPicker` | `reason` | `string` | no line |
| `QuotaBanner` | `resetsIn`, `upgradeLabel` | `string` (both were required) | reset line hidden |
| `ToolError` | `attempt`, `maxAttempts`, `retrying` | `number`, `number`, `boolean` (all were required) | counter hidden; `retrying` is `false` |
| `ToolError` | `retryLabel`, `retryingLabel`, `skipLabel` | `string` | "Retry", "Retrying", "Skip" |
| `ErrorState` | `layout` | `"card" \| "inline"` | `card`; `inline` drops `max-w-sm` and the card padding |
| `ErrorState` | `onRetry`, `detail` | optional (were required) | no Retry button; title only |
| `ErrorState` | `retryLabel`, `retryingLabel` | `string` | "Retry", "Retrying" |
| `CanvasSplit` | `variant` | `"card" \| "pane"` | `card`; `pane` is full height, flat, with a start-side hairline |
| `VoiceConversation` | `extra` | `ReactNode` | nothing drawn |
| `TypingIndicator` | `label` | `string` | "Assistant is typing" |
| `ArtifactCard` | `actions` | `ReactNode` | nothing drawn |
| `JobProgress` | `eta` (was required), `doneLabel`, `cancelLabel` | `string` | ETA hidden; "done"; "Cancel the job" |
| `TooltipIconButton` (`elements/`) | `hitArea48` | `boolean` | `false`; `true` extends the tap area to 48px, visible `size-6` unchanged |
| `thread-list.aui` | exports `dateGroupLabel`, `startOfLocalDay` | functions | `useThreadListGroups` now uses the same exports |

Notes on the three intended differences:

- `QuotaBanner` draws its action only when `onUpgrade` is given (it used to draw
  a dead button when the handler was missing).
- `ToolError` draws Retry only when `onRetry` is given (or while retrying) and
  Skip only when `onSkip` is given (it used to draw a disabled Skip).
- `AsyncState`'s error branch now renders `ErrorState` (layout `inline`). It
  shows the same text as before, `errorMessage` and "Try again", and adds no
  error detail; its API is unchanged. The text is muted instead of red.

`assistant-ui/tooltip-icon-button` already carries the 48px floor by default, so
only the `elements/` copy gains `hitArea48`.

## [0.5.115] - ui-v0.5.115

### ELEMENTS-ADOPT-01 (additive)

`EmptyStateSuggestion` keeps a 48px touch target around its 36px chip with a
`before:-inset-y-1.5` pseudo-element, so a host renders the chip as shipped and
passes no size class; the chip rows are 12px apart so touch targets do not overlap.
`EmptyState` centres itself (`mx-auto`) in a column wider than its `max-w-md`.

## [0.5.114] - ui-v0.5.114

### ELT-COMPOSER-KIT-01 (additive)

Thread takes `components.composerDensity: "compact"`, the slim ChatGPT-shaped
composer Home had been building with its own CSS. The layout now lives in the
kit once (`elements/thread-composer.css`): an empty or one-line composer is a
single 56px row (Add 32px, text, trailing group, Send 36px), wrapped text takes
its own row with the controls anchored below, the field caps at 160px and
scrolls inside, the model label is 13px and truncates before the mic, and every
control keeps a 48px hit area. The kit sets `data-multiline` on the shell itself.
A caller tunes it through the `--composer-compact-*` custom properties (row
height, control size, send size, insets, radius, max height, text size, label
size, colors) and writes no selector against the kit's markup. New export
`ComposerInputField`, the kit's own text field, for a `ComposerInputOverride`
that must render the real input. The default density is unchanged.

## [0.5.113] - ui-v0.5.113

### APPROVE-CARD-02

`ApprovalCard` gains optional, additive props so an ask that is not a
terminal command can use it as it ships: `icon` replaces the terminal glyph,
`command` may be left out (the monospace box is then not drawn),
`statusLabels` words the running, done and denied rows, and `allowHint`
renders inside Allow once (a keyboard hint). A request with no handlers no
longer draws an empty button row. With none of them set the card is
unchanged. Tests cover the unset case and each prop.

## [0.5.112] - ui-v0.5.112

### STREAMING-TEXT-01 fix

0.5.111's keyframe never showed in a browser: on every render Streamdown
restamps each word it already showed with `--sd-duration: 0ms`, so a
keyframe longer than the gap between two deltas was cut short (the tint
lasted under 20 ms, measured in Chromium). `markdown-text.css` now draws the
Element's look with transitions on the same word spans: a word Streamdown
stamps as new (`--sd-duration` not `0ms`) starts transparent through
`@starting-style` and fades in over 500 ms, is tinted while it is among the
newest words of the block still being written, and settles to ink over
700 ms on the same element once the next words restamp it. A word remounted
as already shown matches nothing new, so it appears at once (no re-fade).
`STREAMING_TEXT_ANIMATION.duration` is 500. Measured in Chromium and WebKit,
light and dark: the first word's opacity rises once over about 500 ms, never
drops, the paragraph never moves, and no word stays tinted after the reply
ends.

## [0.5.111] - ui-v0.5.111

### STREAMING-TEXT-01

The streamed reply takes the look of the shipped streaming-text Element:
each new word fades in over half a second tinted blue (blue-500, blue-400
in dark) and settles back to ink over 700 ms, and a thin pulsing blue caret
follows the last word while the reply streams. That Element renders one
plain `<p>` with no markdown, so `MarkdownText` gets its look through
Streamdown's own hooks: `animated={{ animation: "streamingText", duration: 1200 }}`
(exported as `STREAMING_TEXT_ANIMATION`) names a keyframe in
`markdown-text.css`, and Streamdown's `caret` prop is on while an assistant
text part runs. The old 150 ms `fadeIn` is gone. Reduced motion keeps no word
animation and a still caret; Streamdown hides the caret inside an open code
fence or a table. One difference from the Element: it tints the newest two
words by position, Streamdown's hook tints each word for its first half
second.

Reuse check: no new part. `streaming-text.tsx` is untouched.

## [0.5.110] - ui-v0.5.110

### ELEMENTS-ADOPT-01 and CHAT-ACTION-ROW-01

Two optional `Thread` options and one export, all additive; a host that sets
none of them renders exactly as before.

- `components.MessageBefore` renders just before every message in the list,
  inside that message's own context. Home uses it for the date line where a
  new day starts in a conversation.
- `components.assistantActionBarAutohide` sets the assistant action bar's
  `autohide`. The default stays `"not-last"`; `"never"` keeps Copy, Read
  aloud, the thumbs, Refresh and More under every reply.
- `day-separator.tsx` exports its divider row as `DayDivider({ label })`, a
  named `separator`. `DaySeparator` draws its day lines with it, so the look
  is unchanged.

Reuse check: no new part. `DayDivider` is the row `DaySeparator` already
drew; the two Thread options pass through to the shipped
`ActionBarPrimitive.Root` and the message list it already renders.

## [0.5.109] - ui-v0.5.109

### RAIL-02

Owner feedback on the rail (2026-10-06). The brand mark is now the Home
destination: the app entry whose path is the root takes the rail's top slot
(named "Home", selected on Home, with its status marker) and is not repeated
below Search. Rail links go to the bare path (`railHref`), not the
preview-era `/next/...` url in `sidebaritems`: a host that redirects `/next`
(Home does) unmounted and remounted its whole shell on every rail click.
The rail's surface is the new `--app-rail-bg` token (falling back to
`--sidebar`), which also colours the ring that cuts the badges out of it.
`RailProfileMenu` moves system status to its own presence dot at the
avatar's lower right (amber degraded, red down, none when all is well or
under maintenance), apart from the notification count at the upper right,
and names the state in the avatar's tooltip and accessible name ("System:
all good", "degraded", "down").

Reuse check: no new part. The changes are inside the kit's own `AppRail`
and `RailProfileMenu`, composed from the shipped Tooltip, Avatar and
DropdownMenu as before.

## [0.5.108] - ui-v0.5.108

### RAIL-01

The rail layout's page scrolls as a document again, with the rail sticky at
full viewport height, so a page body is never a scroll region of its own
(axe's scrollable-region-focusable). The rail's logo, app entries and
profile button keep their 40px look and get the kit's 48px touch floor
through `hitArea(1)`.

## [0.5.107] - ui-v0.5.107

### RAIL-01

Add the rail layout, opt-in through `FullLayout`'s `rail` prop (owner's
chat shell layout, 2026-10-06): a permanent 56px `AppRail` (brand, global
Search through the shipped `HeaderSearch`, the app entries from
`sidebaritems`, and a `railProfile` slot pinned at its foot) in place of the
expanding sidebar, and a slim 52px page title bar drawn only when a page
places content in the header slot. Add `RailProfileMenu`: the avatar with a
count badge or attention dot, opening the shipped DropdownMenu with the
person's identity and rows for Notifications, System status, Incognito,
Settings, Help and Log out, each fed by the host. `HeaderSearch` gains an
additive `triggerClassName`. Without `rail`, `FullLayout` renders exactly as
before.

Reuse check: nothing shipped fits. The shipped Sidebar's icon mode expands
and turns into a sheet on a phone, and no shipped profile menu carries
status, notification or Incognito rows, so both parts are composed here
from the shipped Tooltip, DropdownMenu, Avatar and HeaderSearch.

## [0.5.106] - ui-v0.5.106

### ACTIVITY-01d

Add the `RunningNow` primitive (`src/primitives/RunningNow.tsx`): a header
icon button with a calm count that opens a panel of what is running, what
waits on the viewer (on the attention tint) and a folded "done" list, with
per-row actions, an optional progress bar, raw details behind "Details" and a
polite live region. A popover on desktop and tablet, a bottom sheet on a
phone. No looping animation in any state. Data and copy come from the host.

### APPROVE-CALM-01

The `tool-fallback-approval` slot becomes a calm card: padding, the kit
radius, a soft `--tint-attention-hairline` border (new token, light and dark),
and prompt line breaks kept. A host that writes a short question as the first
line opts in with `data-titled-prompt`: that line is bold, the rest muted. The forced
dark frame on its buttons is gone; they keep the kit's own variants.
`ToolFallback.Approval` gains an additive `primaryHint` prop, rendered inside
the primary (allow) button only.

## [0.5.105] - ui-v0.5.105

### CHAT-CALM-ERRORS-01d

Add `FullLayout`/`Header` `notifications`: a host's own notifications control
replaces the template's sample dropdown, whose red dot always pings over
sample data. Unset, the dropdown renders as before.

## [0.5.104] - ui-v0.5.104

### CHAT-CALM-ERRORS-01d

Add `Thread.components.sendHeld`: while true the composer's text field stays
usable, its Send button renders disabled and Enter does not send, so a host
can hold a message while its model is paused without losing the draft.

## [0.5.103] - ui-v0.5.103

### CHAT-CALM-ERRORS-01a

Give `ErrorState` a muted, unfilled failure presentation; let `StatusIndicator`
disable its ping and use the attention tint for degraded status; add the
`Thread.components.ComposerNotice` slot below the composer shell.

### CHAT-SIDEBAR-FINISH-01

Style the shipped thread-list row with the 48px minimum target and the
sidebar accent fill for its active state, using its rendered data slots.

## [0.5.102] - ui-v0.5.102

### CALM-TOKENS-02

Add contrast-checked attention, info, and problem tint tokens. Style the
Element `tool-fallback-approval` slot and its action button boundaries
through kit data-slot rules; success has no tint.

### CALM-TOKENS-01

Add the calm elevation scale and contrast-safe `--page` surfaces. The kit
layout paints `--page`; Card and popover slots read elevation tokens. The
approved radius tokens produce 16px `rounded-xl` cards and 10px controls.

### CALM-TOKENS-00

Document the calm elevation, page, and status tint token contract,
including contrast floors, superseded section 1 values, and the known
avatar progress arc gap.

`ThreadComponents` gains an optional `ComposerQueue` slot (KIT-COMPOSER-QUEUE-SLOT),
rendered in the viewport footer directly above the composer shell, so an app
can mount its queued-messages element (Home's CHAT-QUEUE-01) there. Additive;
unset, nothing renders and the footer is unchanged.

| Addition | Type | Default |
| --- | --- | --- |
| `ThreadComponents.ComposerQueue` | `ComponentType` | unset (renders nothing) |

Vendor assistant-ui's `ImageGallery` Element. It shows up to `maxVisible`
images (default `6`), with an overflow tile, and opens a lightbox with
previous and next controls. `onOpen` is called with the opened image id.

| Export | Type |
| --- | --- |
| `ImageGallery` | `(props: ImageGalleryProps) => JSX.Element | null` |
| `GalleryImage` | `{ id, src, alt, caption?, source? }` |
| `ImageGalleryProps` | `div` props, `images`, `maxVisible?`, `onOpen?` |

Source behavior audit:

| Behavior | Present |
| --- | --- |
| Swipe | No |
| Thumbnail rail | No |
| Focus restore on close | Yes |
| Reduced motion | Yes |
| Paint-time removal of a tile that fails to load | No; it shows an image-failure placeholder |
| `referrerPolicy` on the source link | No |

## [0.5.98] - ui-v0.5.98

Conversation map visibility now selects the message crossing the viewport's
top reading line, and selects the last visible message within 2px of the
viewport's maximum scroll position. `Thread` also accepts
`scrollToBottomOffset` (pixels, default `0`) to move its scroll-to-bottom
control clear of host extras. The kit reserves footer height plus a 16px gap
below the final message using a ResizeObserver-backed viewport CSS variable.
Markdown tables keep their intrinsic width inside a horizontally scrollable
wrapper on narrow screens.

| Addition | Type | Default |
| --- | --- | --- |
| `Thread.scrollToBottomOffset` | `number` (pixels) | `0` |
| `--thread-footer-scroll-space` | measured footer height + 16px | dynamically set by the thread |

## [0.5.97] - ui-v0.5.97

`MarkdownText` passes the current assistant message's running state to an
optional streaming-aware preprocess callback. The default Markdown pipeline
and one-argument callbacks remain unchanged.

PROPOSAL (additive; default unchanged):

| Prop | Type | Default |
| --- | --- | --- |
| `ThreadComponents.markdown.preprocess` | `(text: string, context: { streaming: boolean }) => string` | unset; kit math preprocessing only |

The callback receives `streaming: true` while that message is running and
`false` after it completes. Hosts can repair a transient rendered copy while
leaving the stored message part untouched.

## [0.5.96] - ui-v0.5.96

`elements/thread-list.aui.tsx` gains an opt-in Pin / Unpin action, a
pinned indicator and a "Pinned" group, restoring what Home's chat list
lost when it moved to the kit's thread list. Everything is off unless the
host passes `pinnable`; with it absent the list is unchanged.

The row menu item calls the runtime's `threadListItem.updateCustom` with
the thread's current custom metadata plus `pinned: true | false` (the
runtime replaces the object, so other keys are kept; for a thread with no
other metadata the payload is exactly `{ pinned: boolean }`). A row reads
`custom.pinned === true` as pinned. The kit assumes no host API; the host
adapter persists the change in its own `updateCustom`.

PROPOSAL, new props (all optional):

| Prop | On | Type | Default | Effect |
| --- | --- | --- | --- | --- |
| `pinnable` | `ThreadList`, `ThreadListItems` | `boolean` | `false` | Shows Pin / Unpin in each row menu, the pinned indicator, and the Pinned group |
| `labels.pin` | `ThreadList`, `ThreadListItems` (`labels`) | `string` | `"Pin"` | Menu item on an unpinned row |
| `labels.unpin` | same | `string` | `"Unpin"` | Menu item on a pinned row |
| `labels.pinned` | same | `string` | `"Pinned"` | Group header above the day groups |
| `options.pinnable`, `options.pinnedLabel` | `useThreadListGroups(searchQuery, options)` | `boolean`, `string` | `false`, `"Pinned"` | Puts pinned rows in a leading group; for hosts that render their own groups |

Also new: the `isThreadPinned(custom)` helper. The Pinned group appears
only when the list already groups by day (some thread has a date) and at
least one pinned row exists; pinned rows leave their day group. The
indicator is a muted pin icon in the row title line (`data-slot`
`aui_thread-list-item-pinned`), shown only for pinned rows.

## [0.5.95] - ui-v0.5.95

PROPOSAL (additive; every default unchanged):

| Export / prop | Type | Default |
|---|---|---|
| `ThreadComponents.ThreadViewportExtra` | `ComponentType \| undefined` | unset, renders nothing |
| `useVisibleMessageIds()` | `() => readonly string[]`, ids of messages intersecting the viewport, document order, updated at most every 100ms | `[]` outside a thread or without `IntersectionObserver` |
| `useScrollToMessage()` | `() => (messageId: string) => void`, scrolls that message to the top of the viewport | no-op for an unknown id or outside a thread |
| `messagesForSearch(messages)` | `(readonly ThreadMessage[]) => SearchableMessage[]` | exported helper |
| `SearchableMessage` | `{ id: string; role: "user" \| "assistant"; text: string }` | exported type |

All five are exported from `elements/thread.aui.tsx`, so Home's chat can mount
`ConversationMap`, `ConversationSearch` and `CommandPalette` without forking the
Thread.

- `ThreadViewportExtra` renders inside the thread root as a sibling of the
  viewport (`data-slot="aui_thread-viewport-extra"`), absolutely positioned on
  the right edge and full height, for a rail such as `ConversationMap`. The root
  gains `relative` only when the slot is set, so an unset slot changes no layout.
  The slot sits inside the thread, so the two hooks below work in it.
- The hooks read the viewport element from a kit context, not from
  assistant-ui's viewport state: `ThreadPrimitive.Viewport` provides that store to
  its own subtree only, so a sibling slot would see an empty one. Messages are
  found by the `data-message-id` attribute that `MessagePrimitive.Root` renders.
- `messagesForSearch` joins each message's text parts with newlines and drops
  system messages. Feed it `useAuiState((s) => s.thread.messages)`.

Host wiring, all with props the Elements already have (none were added):

- `ConversationMap`: `entries` from `messagesForSearch` (`id`, a `title` from
  `text`), `visibleIds={useVisibleMessageIds()}`, `onSelect={useScrollToMessage()}`.
  `activeId` is the host's choice, for example the first visible id.
- `ConversationSearch`: the host builds `hits` (`{ id, before, match, after,
  position }`) from the `messagesForSearch` list; `onStep` moves `activeIndex` and
  the host calls `useScrollToMessage()` with the active hit's `id`.
- `CommandPalette`: the host owns the command list, the kit invents none.
  `commands: readonly PaletteCommand[]` where `PaletteCommand` is `{ id: string;
  label: string; group: string; keys: readonly string[] }` (`label` is the name,
  `keys` the shortcut), plus `query`, `activeId`, `onQueryChange`,
  `onActiveChange` and `onRun(id)`. The host maps `id` to its action in `onRun`
  and binds Cmd+K itself.

## [0.5.94] - ui-v0.5.94

PROPOSAL (new `ThreadSearch` props, all optional, defaults unchanged):

| Prop / export | Type | Default |
|---|---|---|
| `inputOnly` | `boolean` | `false` |
| `onMatchesChange` | `(ids: string[]) => void` | unset |
| `SearchableThread.preview` | `string \| undefined` (was required `string`) | unset |
| `matchThreads(threads, query)` | `SearchableThread[]`, pinned first then day groups in first-seen order | exported helper |
| `groupThreads(matches)` | `{ pinned, groups: { group, threads }[] }` | exported helper |

A host that keeps its own list renders `<ThreadSearch inputOnly ... />` for the
search box and filters its list with `matchThreads(threads, query)` (or takes the
ids from `onMatchesChange`), so both use the same matching, ordering and grouping
as the Element. `inputOnly` drops the card chrome, rows, group headings and the
empty state; `threads`, `query` and `activeId` are still required because arrows
and Enter work off the same matches.

- `elements/thread-search.tsx` gains `inputOnly`, `onMatchesChange`, and the
  exported `matchThreads` and `groupThreads` helpers. `onMatchesChange` fires on
  mount and whenever the ordered ids change, never on an unrelated re-render.
- `preview` is now optional. A thread without one matches on its title alone and
  renders no preview line (before, a missing preview would have matched the text
  "undefined").
- Keyboard: Enter calls `onSelect` with the first result, Escape clears a
  non-empty query through `onQueryChange("")`. Arrow keys are unchanged. Enter
  and Escape previously did nothing in the Element, so the full render gains them
  too; with no `onSelect` or `onQueryChange` they stay no-ops.
- New `thread-search.test.tsx` covers each behaviour.

## [0.5.93] - ui-v0.5.93

- Add optional MarkdownText preprocessing and a Thread markdown components/preprocess slot.
- Export Citation with optional outbound href and optional snippet.

## [0.5.92] - ui-v0.5.92

`ThreadComponents` gains an optional `viewport` configuration for assistant-ui's
`turnAnchor`, `autoScroll`, and initialize, thread-switch, and run-start scroll
options. The default remains `turnAnchor="top"`; existing callers are unchanged.

All notable changes to the `ui` workspace. Format follows
[Keep a Changelog](https://keepachangelog.com); versions follow semver,
tagged `ui-vX.Y.Z`. Everything stays `0.x` until Home's adoption proves it.

## [0.5.91] - ui-v0.5.91

`elements/thread.aui.tsx`'s `ThreadComponents` gains an optional
`MessageError` slot. When set, it replaces the default error block
wholesale and the caller owns its `MessagePrimitive.Error` wrapper.
Unset, the existing red error block is unchanged.

## [0.5.80] - ui-v0.5.80

`tokens.css` gains `--hue-green` and `--hue-yellow`, the two hues the
palette lacked (FACE-02L: Home's face-enrollment capture ring must be
truly green and truly yellow). Themed, unlike the six fixed hues: a
bright value in `@theme`, the dark root and the dark fallback
(`#22c55e`, `#facc15`), a deeper one in the light root (`#1a9c48`,
`#b58700`) so each clears the 3:1 non-text floor on the light page.
`contrast.test.ts` covers them (3:1 on page, panel and a black preview
in both themes, and the shared 4.5:1 hue-text-mix and pill checks).
`status.ts` is unchanged: `ready` stays teal and `warning` orange, so no
existing pill or dot moves. Additive; no existing token or component
changes.

## [0.5.69] - ui-v0.5.69

`elements/thread.aui.tsx`'s `ThreadComponents` gains an optional
`onEditSend(messageId, turnId)` callback. The edit composer calls it
with the message being edited and, when available, the following
assistant message's `metadata.custom.turnId` when its Update action is
clicked. A caller can associate the replacement turn with the original
turn. Unset, every existing caller's render is unchanged.

## [0.5.35] - ui-v0.5.35

`dashboard/layouts/full/`'s `Header.tsx` and `FullLayout.tsx` gain a
header-extra slot: a new `HeaderExtraContext.tsx` (`HeaderExtraProvider`,
mounted once in `FullLayout`; `useHeaderExtra(Component)`, called by a
page deep inside the Outlet) lets a page put its own content on the
header bar's left side, in place of the default Search field, without
forking either component. The slot's value is a component type, not a
rendered element (the same shape `elements/thread.aui.tsx`'s own
`ComposerExtra` slot already uses) - a rendered element is a fresh
object identity every render, which would have re-set the slot on every
render and re-rendered `FullLayout`'s whole subtree in a loop, caught
designing this rather than found live. Default unset; no existing
caller's render changes. Upstream (shadcndashboard) has no such slot
either, checked against its own main branch first - see
`docs/dashboard-upstream.md`'s own draft issue for that project, not
yet filed (the owner's call, not this session's).

## [0.5.34] - ui-v0.5.34

`elements/thread.aui.tsx`'s `ThreadComponents` gains an optional
`ComposerAddAttachmentOverride?: ComponentType` slot - when set, it
replaces the built-in `ComposerAddAttachment` button outright instead of
rendering beside it (the way `ComposerExtra` does). A caller whose own
attach affordance is a grouped menu, not a single-click file picker,
needs the one "+" in that spot to be its own control, not a second bare
button next to it. Unset, every existing caller's render is unchanged.

## [0.5.31] - ui-v0.5.31

`elements/thread.aui.tsx`'s `ThreadComponents` gains an optional
`ComposerExtra?: ComponentType` slot - when set, it renders in the
composer's own action row, beside the attach button. Matches the shape
`AssistantMoreItems`/`AssistantActionBarExtra`/`AssistantMessageFooterExtra`/
`Indicator` already established: an append point for a product-specific
control (a response-mode toggle, e.g.) that belongs in the shipped
composer's own row rather than forked into it by hand. Unset, every
existing caller's render is unchanged.

## [0.5.30] - ui-v0.5.30

`elements/sources.tsx`'s list layout: both the title and domain spans
now get `min-w-0` (a flex child's default min-width is `auto`, not `0`,
so `truncate` silently did nothing on either span before this) - an
unusually long title or domain no longer widens the row past its
container. The domain also drops `shrink-0` for `max-w-[40%] shrink`,
so it still yields most of the row's width to the title even when it's
long. Found by an automated review on the upstream PR for this Element's
own `layout` prop (`ui-v0.5.26`), ported back here to keep the two
copies identical in behavior.

## [0.5.29] - ui-v0.5.29

`elements/thread.aui.tsx`'s `ThreadComponents` gains an optional
`Indicator?: ComponentType` slot - when set, it replaces the pending
affordance shown for a running assistant message with no content yet
(previously a hardcoded, hand-drawn `<span>●</span>`). Unset, the
default now renders the shipped `ThinkingIndicator` Element (a
shimmering label plus an optional elapsed-time stamp) instead of that
bare span - a real Element in place of hand-drawn prose, matching this
kit's own "no hand-built UI" rule; existing callers see the same
generic "Thinking…" text, just through the real Element.

## [0.5.28] - ui-v0.5.28

`elements/tool-timeline.tsx`'s `ToolTimeline` now keys each rendered step
by array index instead of `step.chip` - a review (landing TOOL-EVENTS-01's
frontend half, home) found two calls to the same package in one turn
produce two steps with the identical chip text, colliding on an
identical React key. Same class of bug and same fix `elements/sources.tsx`
already got for `source.domain` (`ui-v0.5.26`).

## [0.5.27] - ui-v0.5.27

CHAT-UI-03 (Jesse's own ChatGPT comparison, 2026-09-22). Four fixes to
`elements/thread.aui.tsx`: the sidebar footer's icon-collapsed mode
(`tokens.css`) now keeps Settings/Help visible as icons instead of
disappearing (`Sidebar.tsx`'s own `hide-menu` wrapper hid the whole
block, icons included, not just the label); `UserMessage`'s own action-
bar wrapper gets the same `min-h-7.5` reserved height
`AssistantMessage`'s footer already had, so hovering a previous message
no longer shifts the layout below it when the row unmounts
(`ActionBarPrimitive.Root`'s own `autohide` truly unmounts, not just
hides).

Two new `ThreadComponents` slots, both optional and default-unset (no
existing caller's render changes): `AssistantActionBarExtra` renders as
the last item in the assistant message's own action bar, after "More";
`AssistantMessageFooterExtra` renders as a block-level sibling after the
whole footer row, for content a bar-row trigger expands that doesn't
belong inside the bar's own single icon row.

`elements/sources.tsx`'s `Sources` gains an optional `hideTrigger?:
boolean` prop (default `false`, unchanged for every existing caller) -
a caller can render only the `Collapsible`'s content, driving
`open`/`onOpenChange` from a trigger it places elsewhere (the two new
slots above, e.g.). `SourceGlyph`, the row's own favicon-style glyph,
is now exported so that caller's own trigger can reuse it instead of a
second hand-rolled copy.

## [0.5.26] - ui-v0.5.26

`elements/sources.tsx`'s `Sources` gains an optional `layout?: "grid" |
"list"` prop (default `"grid"`, every existing caller unchanged) - a
one-line-per-source list (a favicon glyph, title, then domain), the
shape shadcn.io's own AI Sources uses for a caller whose reply text
already carries the source detail the grid's own cards exist to show.
No new component: the same `Collapsible` trigger and collapsed-by-
default behavior, a second render branch inside the existing
`CollapsibleContent`. Also fixes a real bug found live wiring this:
both layouts keyed each row by `source.domain`, so two different pages
on the same site in one reply produced two rows with the identical
React key - keyed by array index instead.

## [0.5.25] - ui-v0.5.25

`dashboard/components/ui/hover-card.tsx`'s `HoverCardContent` gains a
`container` prop, threaded straight through to the underlying
`PreviewCardPrimitive.Portal`'s own `container` (Base UI already exposes
it there; nothing here adds new positioning logic, just makes an
existing knob reachable). Found needed live: CHAT-UI-02's own peek
overlay defaulted to portalling into `document.body`, anchored to the
small trigger button's own rect - close in size and look, but not
pixel-equal to the real thread-list column's box the peek is meant to
stand in for. Portalling into the SAME container the real column is a
flex sibling of (rather than `document.body`) is what lets a consumer's
own `side`/`align`/offset math resolve against that column's own local
origin instead of the viewport's.

## [0.5.24] - ui-v0.5.24

`elements/thread.aui.tsx`'s two real action bars, extended, not forked:

- `AssistantActionBar` gains a read-aloud toggle (`ActionBarPrimitive.Speak`/
  `.StopSpeaking`, gated on `s.thread.capabilities.speech`, the same pattern
  the existing feedback buttons already use for their own capability), and a
  new `ThreadComponents.AssistantMoreItems` slot rendered after the built-in
  Export as Markdown item in the "More" menu - the append point a consuming
  app needs for a product-specific menu entry (an admin diagnostic, a stats
  reveal) that has no place in the kit itself. Both are additive and
  `undefined` by default; nothing changes for a consumer that doesn't pass
  them.
- `UserActionBar` moves from a hover-reveal column floating to the left of
  the bubble to a static row under it, right-aligned: a relative timestamp
  (the kit's own `formatRelative`), then retry, edit, copy. Retry has no
  shipped primitive of its own - `ActionBarPrimitive.Reload`'s underlying
  `MessageRuntime.reload()` throws outright on a non-assistant message
  (`@assistant-ui/core`, "Can only reload assistant messages") - so it
  drives the identical sequence `ActionBarPrimitive.Edit` +
  `ComposerPrimitive.Send` already do (`aui.composer.beginEdit()` then
  `.send()` in the same tick, both real, tested assistant-ui behavior:
  `beginEdit()` prefills the composer from the message's own text, and
  `send()` with nothing changed resubmits it as-is), from one button
  instead of two, rather than forking anything.

## [0.5.23] - ui-v0.5.23

`Footer.tsx` (`layouts/full/shared/footer/Footer.tsx`) now returns
`null`: demo content, the template vendor's own copyright line and
"Support"/"License" links pointing at their site - the same
strip-not-fork treatment as ui-v0.5.22's `V.1.0` `Badge`. Also: a
README note on why a tag bump is two edits (the tag name and
`package.json`'s own version, together), after ui-v0.5.21 was cut
with only the first and had to be replaced.

BRAND-01 follow-ups, found live on 8787: (1) `darklogo.svg`/
`whitelogo.svg` (the wordmark pair, ui-v0.5.21) looked undersized -
their own `<image>` used `preserveAspectRatio="xMidYMid meet"` inside
a `viewBox="0 0 100 32"` that doesn't match either source PNG's real
ratio (3:1 and 2.667:1), so the art letterboxed inside its own slot
before `FullLogo.tsx`'s fixed `width={100} height={32}` ever got a
say. `FullLogo.tsx`'s own attributes stay untouched (byte-for-byte),
so the rendered box is always exactly 100x32 regardless of the SVG's
content - `max-w-[120px]` on the `<img>` never actually engages
(100 &lt; 120 already, nothing for it to cap). Both files now use
`preserveAspectRatio="none"`, stretching the art to fill that fixed
100x32 box edge to edge (a small, imperceptible non-uniform scale at
this render size) instead of leaving visible padding around it - the
achievable version of "fill the slot," given the box itself can't
grow past what `FullLogo.tsx` already fixes. (2) The rail's own
header row sat 1px lower than the top header's, because `tokens.css`'s
own `[data-slot="sidebar-inner"]` deviation rule made the sidebar
panel's 1px border transparent but left its width alone - a border
occupies its own layout space whether or not it's visible, unlike
`outline`, which never does. Now `border-width: 0` there instead of a
transparent color; the matching `[data-slot="sidebar-inset"]` outline
rule needed no change (confirmed, not assumed).

Rail restructuring, owner-ruled: `sidebaritems.ts` drops the System
group (Settings alone) and the whole Manage group (Engines, Updates,
Repairs, Backups) - those four routes stay real, reachable from the
dashboard's own stat cards and from a new "Manage" section on
Settings' own Household tab (`home`'s own change), not permanent rail
weight. `NavUser.tsx` (the rail's bottom slot, the same vendor-time
data class as `sidebaritems.ts`) drops the template's own "Help
Center"/"Documentation" demo links for Settings (moved down from the
retired System group) and Help (Home's own user guide).

## [0.5.22] - ui-v0.5.22

CHAT-UI-01, owner-ruled: the section-heading renderer in the vertical
sidebar's `nav-collapse` draws a literal `"..."` in icon-collapsed
mode and reveals the full heading text on hover - ruled out on sight
("I should not see ... for sections or be able to hover and see the
label"), the same class of owner call as the "fewer lines" kit rules.
`tokens.css` hides the heading `<span>` entirely in collapsed mode
(scoped by its own exact utility-class combination, the only hook
available without touching the vendored component itself); nothing
about the component's own markup changed.

## [0.5.21] - ui-v0.5.21

BRAND-01: `FullLogo`'s and `Logo`'s own asset imports (`darklogo.svg`,
`whitelogo.svg`, `logoicon.svg`, `logoicon-dark.svg`) now carry MaiPai
Home's real logo and icon mark instead of the template's own "Shadcn
Dashboard" wordmark - branding data, not component logic, the same
class as `sidebaritems.ts`; the components themselves are unchanged.
The sidebar header's hardcoded `V.1.0` `Badge` (demo content) is
stripped - a version number belongs to the product showing it.

## [0.5.20] - ui-v0.5.20

Settings: the person.storage section title (SET-TITLES-01, the
registry-wide test's one find)

## [0.5.19] - ui-v0.5.19

SET-TITLES-01: add friendly section titles for household storage and
person allowance settings.

## [0.5.18] - ui-v0.5.18

LOOK-01's own follow-up: ui-v0.5.17 retired `.style-studio`/`.style-
calm` (the /next body-class mechanism) but missed the OLD SHELL's own,
separate `data-look="studio"` mechanism - a real, live styling system
(the main nav rail's pill margin/height/padding/gap/radius/icon-size/
font-weight in `blocks/dashboard/components/nav-main.tsx`, plus
`tokens.css`'s own tile-radius/canvas-background/group-label/divider/
active-gradient rules), not vendored, not the /next template's own
convention. Since `data-look` can now never be "studio" again, every
one of those rules had gone permanently dead the moment ui-v0.5.17
landed, silently reverting the old shell to whatever Calm's own
plainer fallback was - and since Studio was the registry default
every fresh person already saw, that's a real, if belated, regression
for most people, not a cosmetic one. Fixed the same way as
ui-v0.5.17: Studio's own values promoted to the unconditional
selector, Calm's own fallback (where one existed) retired alongside
it, verified against each rule's own built CSS before promoting it -
so what's on screen doesn't move for anyone already on the default.

## [0.5.17] - ui-v0.5.17

LOOK-01 (owner ruling: "I like the black as the default, same as the
shadcn dashboard example, but we should be using themes and have a
black theme as our default" - the default is a named shadcn theme,
not a Home name that hides what it is). `.style-studio`/`.style-calm`
(and their `.dark` pairs) retire from `dashboard/css/globals.css`:
both were geometry-only presets over the exact palette the file's own
bare `:root`/`.dark` already carries - `neutral` is that identical
palette, byte-for-byte, so `ui.look`'s new default renders it with no
preset needed, and the template's own default tile geometry already
matches what `studio` set. Their now-dead `@custom-variant style-
studio`/`style-calm` declarations retire alongside them (checked
live: neither was ever used as a `studio:`/`calm:`-style Tailwind
prefix in this kit's own source). `ui.look`'s own enum change (spec-
v0.1.15) and Home's own data migration for stored `studio`/`calm`
values land in the matching Home-side item, not here.

## [0.5.16] - ui-v0.5.16

HOME-UI-04f widened: the owner's ruling with a reference picture -
shadcn's own dashboard-01 block (dark) is the density he wants, the
same inset-sidebar layout as ours with exactly three lines fewer. Two
more fills go transparent (`tokens.css`, on top of ui-v0.5.15's
hairline-grid fill): the sidebar panel's own box border
(`[data-slot="sidebar-inner"]`'s border-color) and the main content
panel's own outline (`[data-slot="sidebar-inset"]`'s outline-color).
Widths are untouched (no layout shift); every card keeps its own
`ring-1 ring-foreground/10` and the header keeps its `border-b`. No
vendored file edited.

## [0.5.15] - ui-v0.5.15

The owner's ruling, 2026-09-21 ("still too many lines, tone it down,"
said twice, HOME-UI-04f): the template's own hairline-grid pattern
(`p-px gap-px bg-border` on a wrapper `grid`, used across the modern
dashboard, tables, form-layouts and user-profile views) wraps rounded
`.cn-card` children that already carry their own `ring-1
ring-foreground/10` - measured live on 8787, every card was lined
twice (its own ring plus the wrapper's fill bleeding through the
hairline gap), and the square wrapper fill peeked past each card's
rounded corners. `tokens.css` gains one rule, scoped to that exact
class combination via `~=` attribute selectors (never a vendored file
edited): the wrapper's fill goes transparent, leaving each card's own
ring as the only line.

## [0.5.14] - ui-v0.5.14 (CHAT-SDK-01, the coordinated bump ui-v0.5.4 named as a gap)

`@assistant-ui/react`: `0.15.18` to `0.15.21`, the only explicit range
this package's own `package.json` changes - `src/elements/
thread.aui.tsx`'s `ThreadMessage.metadata.modality` read needs
`@assistant-ui/core@0.3.20`, and `0.15.21` is the lowest
`@assistant-ui/react` whose own dependency range reaches it (`0.15.18`
depended on `@assistant-ui/core@^0.3.17`; `0.15.21` on `^0.3.20`).
Two more versions move as a direct consequence, inside `bun.lock`,
with no `package.json` range of their own to change: `zod`, moved by
`@assistant-ui/react`'s own dependency range from `^4.5.4` to
`^4.6.5` (this package's own `zod: "^4.0.0"` already allowed either);
and `@assistant-ui/react-markdown`, still pinned here at `^0.14.14`,
resolving to `0.14.16` under that same range once its own peer
(`^0.15.0`, satisfied by `0.15.21` same as `0.15.18`) let the
lockfile pick the newer patch.

This time the coordinated half of ui-v0.5.4's own gap note actually
happened: Home's `frontend/package.json` bumps to the identical
`0.15.21` in the same item (never a kit-only patch - that was exactly
what broke `0.5.1`-`0.5.3`, two different module instances of
`@assistant-ui/react` because only one of the two consumers moved).
This package's own `src/assistant-ui/` wrappers (Home's existing,
shipped chat) needed no changes at all: typecheck, lint and the full
`bun test` (382 pass) are clean at `0.15.21` with zero source edits -
unlike `0.5.1`'s attempt, nothing in the wrapper layer or the Elements
touched an API surface that actually moved between `0.3.17` and
`0.3.20`. Home's own frontend suite and backend (the `zod` ripple
`0.5.3` also found, 13 unrelated backend failures) are re-verified in
the matching Home-side item, not here - this package's own gate only
proves its own two consumers of `@assistant-ui/react`, not a
downstream workspace's.

## [0.5.13] - ui-v0.5.13

Found live re-verifying ui-v0.5.12 in a real browser, not just by scripted
diff: `/next` still rendered Home's old navy hex, not the source's own
palette ui-v0.5.12 just swapped in. `.style-calm`/`.style-studio` carried
no color of their own (only `--tile-radius`), so they'd always inherited
from the bare `:root`/`.dark` above - correct back when this file's bare
default WAS Home's navy, wrong the moment ui-v0.5.12 made that bare
default the source's palette instead, because `@maipai/ui`'s own
`tokens.css` (deliberately still navy on its own bare `:root`/`.dark`,
"so the old shell does not shift") ties with this file's bare selectors
at equal specificity once a real consumer imports both under one root,
and whichever file is imported second wins - Home's own `shell/
tokens.css` imports `tokens.css` second, so its navy silently beat this
file's palette on every page, /next included. Both classes get full
palette blocks now (light and dark), matching the seven shadcn presets'
own shape, so /next's `useNextLook.ts` - which always puts one
`.style-<look>` class on `<body>`, never none - never depends on winning
that tie again. Verified live this time: a real Playwright session
against a running build, `getComputedStyle` on body/card, not a values
diff against source text alone.

## [0.5.12] - ui-v0.5.12

HOME-UI-04e ("one Tailwind root, the source's own default palette"):
two fixes in one item, tokens only, no structural change beyond the
CSS entry points themselves.

Root cause of a real, wide bug found comparing `/next/people` to the
shadcndashboard demo's own user-profile side by side at 1440px (ours
rendered the phone layout - hero stacked, cards full-width - while
upstream rendered a row and two columns): `tokens.css` and `dashboard/
css/globals.css` were each their own `@import "tailwindcss"` root in
the same Vite build. Two roots generate each unique utility class name
independently, and Tailwind's cross-root dedup places every colliding
class wherever load order puts it - here, `globals.css`'s lazy /next
chunk re-emitted every base utility (`.flex-col`, every `sm:`/`md:`/
`lg:`/`xl:` responsive variant among them) after `tokens.css`'s own
entry-loaded copy, winning every tie site-wide. `tokens.css` stops
being a root (its `@import "tailwindcss"`/`tw-animate-css`/`shadcn/
tailwind.css`/`tw-shimmer` move to `globals.css`, the one root left);
a consumer imports both under one entry now, `globals.css` first so
its `@import "tailwindcss"` leads, then `tokens.css` (Home's own
`shell/tokens.css` does exactly this). The narrower HOME-UI-04b
sidebar symptom rule this bug used to hide behind is retired, the
general fix covering it.

Second, Jesse's own side-by-side also found the wrong colors: the
vendored snapshot's default `:root`/`.dark` in `globals.css` had been
replaced with Home's own navy hex palette rather than the template's
own shipped one (its translucent `--border`/`--sidebar-border`/
`--input` among the casualties - the HOME-UI-04b border fix patched
one symptom of this, scoped to the sidebar only). Owner ruling
("identical to the source", the same standing ruling as HOME-UI-04b's
single border): the default palette is now the source's own, byte-
for-byte from its pinned commit, oklch throughout; Home's former
default survives as its own preset, `navy` (spec-v0.1.14 adds it to
`ui.look`'s enum), on the same mechanism as the seven shadcn base-
color presets already there.

## [0.5.11] - ui-v0.5.11

HOME-UI-04d ("one theme writer on /next"): tokens.css's two `@media
(prefers-color-scheme: dark)` blocks (the theme tokens, and the
old shell's `brand-logo-*` swap) now guard with `:not(.dark)`
alongside the existing `:not(.light)` - every real writer of the
class (`useAppearance.ts` for the old shell, the vendored
`ThemeProvider` for /next, mounted this same item) now always sets
an explicit `.dark` or `.light` on mount, `"system"` included, so
the media query is only ever the fallback before that first effect
runs. Without the guard, a person whose setting disagreed with the
OS (light chosen, OS dark, or the reverse) got this block's values
from the OS query while the `.dark`-scoped block stayed off - the
kit's own variables and the template's class-driven `dark:*`
utilities (the /next header's logo swap among them) split into two
different modes on the same page.

## [0.5.10] - ui-v0.5.10

HOME-UI-04b's theme-preset item, two parts:

- Seven new style-variant presets (`.style-neutral`/`stone`/`zinc`/
  `mauve`/`olive`/`mist`/`taupe`, light and dark each) join Studio and
  Calm, transcribed from ui.shadcn.com/create's own generated output
  for each base color (a real browser session, not reconstructed) -
  ui.shadcn.com/docs/theming's own current base-color list, not the
  five-color set this item started from.
- The inset sidebar's own double-border (owner finding, "single
  border, it is supposed to be identical to the source"): cloned
  shadcndashboard at its pinned commit and ran its own dev server to
  compare directly. Structure is byte-identical to ours (Sidebar.tsx's
  `**:data-[slot=sidebar-inner]:border-border`, FullLayout's
  `SidebarInset` outline - checked both). The difference is upstream's
  own dark theme's `--border: oklch(1 0 0 / 10%)`, a translucent
  overlay nearly invisible against its near-black background; Home's
  dark palette uses an opaque `#294563`, which reads as a real visible
  line against Home's navy. Matched with a scoped override
  (`.dark .sidebar-box [data-slot="sidebar-inner"] { --border: oklch(1
  0 0 / 10%) }`) rather than touching the global `--border` every
  bordered element in both shells reads.

Also folds in a code-review finding from the ui-v0.5.9 Elements
install: `ui/src/elements/*` uses `@/elements/...` self-imports, which
Home's `vite.config.ts` doesn't special-case the way it does `@/kit/*`
- recorded as a named gap in dashboard-upstream.md for CHAT-SDK-01,
not fixed here (nothing outside `ui/src/elements` imports it yet).

## [0.5.9] - ui-v0.5.9

The remaining 99 assistant-ui Elements (131 files total under
`ui/src/elements/`), installed from the default registry flavor
(dashboard-upstream.md has the full list) - Codex's work
(`codex/241-all-elements`), taken in as a patch since its own sandbox
couldn't complete the commons gate (can't copy `file:` deps). `tsc`
clean, `eslint src` 0 errors (6 pre-existing warnings, all
`react-hooks/exhaustive-deps` or unused-disable, none new), `bun test`
382/382, independently re-verified here rather than taken on Codex's
report alone. One fix on the way in: `ui/src/elements/ui/tooltip.tsx`
lost its `"use client"` directive somewhere in the install - restored
for consistency with its sibling Radix-based files (inert in this
Vite build either way, never a runtime difference, but the vendored
files should read the same as everywhere else that carries the
directive).

## [0.5.8] - ui-v0.5.8

`0.5.7`'s fix only covered the sidebar footer (Help Center,
Documentation - real `SidebarMenuButton` rows). The main nav
(`dashboard/layouts/full/vertical/sidebar/nav-items/index.tsx`) is a
different, hand-rolled row that never uses `SidebarMenuButton` at all:
its label, badge and chevron carry the template's own `hide-menu`
class, and every rule that would hide `.hide-menu` in `globals.css`
lives inside a `[data-sidebar-type="true"]` gate nothing in the
template or this repo ever sets - dead CSS in the vendored file
itself. Adds the missing base rule on the real, working gate
(`[data-collapsible="icon"] .hide-menu { display: none; }`) instead of
the phantom attribute. Icon-only, matching the template's own intended
collapsed state; does not add the hover-to-expand mini-sidebar the
same gated block also describes, since nothing asked for that.

## [0.5.7] - ui-v0.5.7

Fixes HOME-UI-04b's collapsed-rail finding: the dashboard template's
collapsed sidebar rendered as a full sidebar cropped to ~60px with
clipped labels ("Ho", "Cha", "Peo") instead of icon-only. Root cause
was not missing Tailwind scanning (`home`'s built CSS already carried
every `group-data-[collapsible=icon]:*` utility `dashboard/components/
ui/sidebar.tsx` needs) - it was `tokens.css`'s own `[data-slot=
"sidebar-menu-button"] { overflow: visible; }`, written for this
file's pre-shadcndashboard `ui/sidebar.tsx` (its `hitArea(1)` overhang)
but matching the template's identically-`data-slot`'d
`SidebarMenuButton` too, since this file is imported globally. An
unlayered plain-CSS rule beats any Tailwind-layered utility regardless
of source order, so it silently defeated the template's own
`overflow-hidden`. Scoped with `:not(.sidebar-box ...)` - `.sidebar-box`
exists only on the template's own sidebar root
(`dashboard/layouts/full/vertical/sidebar/Sidebar.tsx`), so the
exclusion targets exactly the component the original rule was written
for and leaves it untouched.

## [0.5.6] - ui-v0.5.6

The "Buy Now" upsell shipped in two places, not one - `0.5.0`'s own
strip only caught the promo footer inside the header's profile sheet.
Found live judging this stand-up's own acceptance screenshots (the
sidebar footer's own "Basic Plan / 70% / 68/100 monthly limit used /
Upgrade" card, linking to the template's own pricing page): exactly
the same class of content principle 6 already names, missed the first
time because it wasn't named `buy-now` like the other one.

### Removed
- `layouts/full/vertical/sidebar/NavSecondary.tsx` (the sidebar
  footer's fake usage meter and upgrade link) and its one call site in
  `Sidebar.tsx`. The sidebar footer now holds only `NavUser`.

## [0.5.5] - ui-v0.5.5

A real bug, found live capturing the stand-up's own acceptance
screenshots (docs/plans/shell-on-shadcndashboard-2026-09-21.md, step
1): the desktop sidebar rail never showed - the dashboard's KPI
content rendered fine, but `FullLayout`'s own `Sidebar` was invisible
at every desktop capture. Root cause: two separate `@import
"tailwindcss"` roots in one Vite build (this file's `globals.css`, and
the kit's own `tokens.css`) generate each unique utility class name
once, wherever Tailwind's cross-root deduplication happens to place
it - `.hidden`/`.md:flex` (`sidebar.tsx`'s own `data-slot="sidebar"`/
`"sidebar-container"` classes) landed in the kit's entry stylesheet,
loaded once at boot; this file's own lazy chunk (loaded later, when
`/next` is first visited) still generates its own `.hidden{display:
none}` for the same class name (used elsewhere in its own component
tree too), which - loaded after the entry stylesheet - wins the tie
for every `.hidden` element site-wide, overriding the entry's
`@media (width>=768px) { .md\:flex }` rule that was supposed to bring
the sidebar back on desktop.

### Fixed
- `css/globals.css` gains a small, plain (unlayered) CSS override
  restating `sidebar.tsx`'s own documented default (hidden below
  768px, visible at and above it) as CSS the cross-root collision
  can't shadow - Tailwind wraps its own generated utilities in
  `@layer`, and unlayered CSS always wins over layered CSS regardless
  of source order, so this doesn't depend on which root "wins" the
  dedup. Scoped to `[data-slot="sidebar"][data-variant]:not([data-
  mobile="true"])` and `[data-slot="sidebar-container"]` - a first,
  bare `[data-slot="sidebar"]` version (caught by review before this
  landed) also force-hid `sidebar.tsx`'s mobile `Sheet` branch (shown
  by its own open state, never by `hidden`/`md:block`) and its
  `collapsible="none"` branch (a plain, always-visible div with no
  responsive classes at all); `[data-variant]` is the one attribute
  only the desktop-fixed branch this fix targets ever sets.

## [0.5.4] - ui-v0.5.4 (reverts 0.5.1 and 0.5.3; the actual conclusion)

`0.5.3`'s bump broke something `0.5.1` didn't even reach: this package
already ships its own hand-built assistant-ui wrapper components
(`src/assistant-ui/`, predating the shadcndashboard/Elements program),
already in production use by Home's real chat page. Every one of them
shares this package's own single nested `@assistant-ui/react`
resolution - so bumping it for the *new* Elements moved the *existing*
wrapper components' internal React context to a different module
instance than the one Home's own `ChatPage.tsx` imports directly
(bare `@assistant-ui/react`, left at `0.15.18` throughout `0.5.1`-
`0.5.3` since nothing asked it to move). One React tree, two different
`AssistantRuntimeProvider`/`useAuiState` instances: found live as 18
frontend test failures ("You are using a component or hook that
requires an AuiProvider") the moment a consumer's full test suite ran
end to end, not just its typecheck.

There is no version of `@assistant-ui/react` this package can pin
today that serves both consumers at once: the existing wrapper
components need to stay exactly wherever Home's already-shipped chat
page's own direct import is, and the new Elements need whatever
version actually has `ThreadMessage.metadata.modality`. Reconciling
that needs a real, coordinated SDK upgrade (this package's wrappers,
Home's own `ChatPage.tsx` import, and Home's full test suite bumped
and re-verified together), not a kit-vendoring patch - named as a gap
for that upgrade rather than solved here.

### Changed
- `@assistant-ui/react`: back to `0.15.18` (as it was before `0.5.1`,
  and as `src/assistant-ui/`'s existing wrappers and Home's real chat
  page already depend on it being).

### Known gap
- `src/elements/thread.aui.tsx` (and anything else in `src/elements/`
  that reads a `@assistant-ui/core` field added after `0.3.17`) cannot
  be exercised by a consumer yet - not a rendering bug, a real,
  unresolved SDK-version floor. `home`'s `/next/chat` row (docs/plans/
  shell-on-shadcndashboard-2026-09-21.md's wiring table) is blocked on
  this, not on anything in that repo.

## [0.5.3] - ui-v0.5.3 (supersedes 0.5.2 as well)

`0.5.2`'s fix (adding `@assistant-ui/core` as a sibling dependency,
leaving `react` at `0.15.18`) only worked in *this* package's own
install: bun's isolated linker (the default for a workspace, which
`ui` on its own isn't but every real consumer of it is) gives
`@assistant-ui/react` its own private, hash-pinned copy of its
declared `@assistant-ui/core` dependency regardless of what a sibling
package.json entry says - the same isolation the linker is *for*, just
working against this particular fix. A sibling declaration can only
ever affect what a bare `import "@assistant-ui/core"` elsewhere
resolves to, never what `@assistant-ui/react`'s own internals resolve
to. There is no way to reach that without `react` itself declaring the
newer `core` - so `0.5.1`'s original diagnosis (bump `react`) was
right after all; what was missing was isolating the one *real*
consumer that couldn't tolerate the side effect (see
`home`'s own commit pinning `backend`'s `zod` to an exact version for
its own, matching fix on that side).

### Changed
- `@assistant-ui/react`: `0.15.18` -> `0.15.21` again (as `0.5.1` did).
  `@assistant-ui/core` is no longer a direct dependency of this
  package - `react`'s own `^0.3.20` range covers it without one.

## [0.5.2] - ui-v0.5.2 (superseded by 0.5.3, do not use)

Corrects `0.5.1`: bumping `@assistant-ui/react` to `0.15.21` (to reach a
newer `@assistant-ui/core`) also bumped that release's own `zod`
dependency to `^4.6.5`, and because Home's frontend and backend share
one bun workspace lockfile, that forced backend's own `zod` usage
(schemas passed into `@modelcontextprotocol/sdk` and `@hono/zod-
openapi`, both pinned to older zod majors' own nested copies) to split
across incompatible module instances - found live as 13 backend test
failures across the turn engine, safety boundaries, widgets and the
Deno sandbox, none of them related to this kit. `@assistant-ui/core`
alone, not `@assistant-ui/react`, is what `0.5.1`'s actual fix needed
(see below); pinning it directly leaves `react` and its `zod` range
untouched.

### Changed
- `@assistant-ui/react`: back to `0.15.18` (as it was before `0.5.1`).
- `@assistant-ui/core`: added directly at `0.3.20` (previously only a
  transitive dependency of `react`, resolved to `0.3.20` in this
  package's own, smaller dependency graph but to the older `0.3.17` in
  at least one real consumer's larger one - both satisfy `react@0.15.18`'s
  own `^0.3.17`, so declaring the version this kit's Elements actually
  need directly, rather than leaving it to whichever the graph happens
  to solve to, is the fix).

## [0.5.1] - ui-v0.5.1 (superseded by 0.5.2, do not use)

Attempted to fix the same version-skew bug `0.5.2` above actually fixes:
the vendored Elements (`src/elements/thread.aui.tsx`) read
`ThreadMessage.metadata.modality`, a field added to `@assistant-ui/core`
after the version `@assistant-ui/react@0.15.18` was built against.
Because `@maipai/ui` is subpath-imported directly with no dist build, a
consumer's own bundler resolves bare-package imports inside `src/`
(including `src/elements/`) from *this* package's own `node_modules` -
a consumer bumping its own pin never reaches it, only this package's
own pin does. Right diagnosis, wrong fix: bumping the whole `react`
package pulled in an unwanted `zod` bump along with it. See `0.5.2`.

## [0.5.0] - ui-v0.5.0

Step 1 of the shell-on-shadcndashboard program (`home/docs/plans/
shell-on-shadcndashboard-2026-09-21.md`): the vendored snapshots the
program's visual stand-up builds on, not yet wired into any product.

### Added
- `src/dashboard/`: shadcndashboard (MIT, commit `6f99c0b0`), the shell,
  layouts, pages and 55 shadcn/Base UI primitives the stand-up's `/next`
  routes mount - demo apps, MSW, Tiptap, the "Buy Now" upsell and
  `isPro` badge, and one of its two icon systems stripped at vendoring.
  See `docs/dashboard-upstream.md`.
- `src/elements/`: assistant-ui's Elements registry (MIT), the chat
  building blocks (thread, thread-list-sidebar, composer, reasoning,
  tool-call, sources, artifact-card, canvas-split, the voice orb,
  read-aloud) for the stand-up's `/next/chat` route.
- `globals.css`'s (in `src/dashboard/css/`) two style presets, `.style-
  calm`/`.style-studio`, on the template's own body-class mechanism -
  the palette from `home/docs/design/home-pages-2026-09-20.md`, shared
  by both looks; only `--tile-radius` differs so far.
- `NOTICE` and `docs/dashboard-upstream.md` carry both snapshots'
  attributions and what was stripped or fixed at vendoring.

## [0.4.9] - ui-v0.4.9

The phone header fold (owner reference, "The phone composition,"
2026-09-20): on phone, search, theme and notifications move under the
avatar's own menu and into the command palette instead of sitting as
three separate header icons, and the bell's unread count becomes a dot
on the avatar rather than its own badge.

### Added
- `Shell.tsx` gains two new optional props: `phoneHeaderTitle` (a
  phone-only replacement for `headerTitle` - a product's own compact
  wordmark) and `phoneHeaderActions` (a phone-only replacement for
  `headerActions` and the visible search field - a render prop, since
  the product's own phone menu needs a way to open the kit's command
  palette without its open state becoming a controlled prop). Both
  omitted: the header renders exactly as before this version, so
  Stack and Catalog see no change until they adopt the fold.
- `primitives/Avatar.tsx` gains an optional `dot` prop, reusing the
  vendored shadcn `AvatarBadge` rather than a hand-rolled badge.

### Fixed (found across two review rounds on this same branch)
- The phone fold's own dev warning (misconfigured `phoneHeaderActions`
  with no `search`) fired even when `phoneHeaderActions` was given
  alone - a documented-inert combination where it's never invoked at
  all - and re-fired on every render for a render prop or search
  config passed as a fresh inline value, instead of once per real
  presence change. Fixed by gating on `phoneHeaderTitle` too and
  keying the effect on booleans, not references.
- `SidebarTrigger` disappeared entirely for a 640-719px viewport once
  a consumer adopted the fold: the fold's own gate is the JS phone
  breakpoint (under 720px), but the trigger's own visibility was the
  Tailwind `sm:` breakpoint (640px) - a pre-existing, previously
  inert mismatch this diff was the first to make an element vanish
  over. Fixed by rendering the trigger in both header branches; its
  own CSS class handles visibility correctly either way.
- A stray future-dated comment (2026-09-21, everything else in the
  same diff 2026-09-20) normalized for consistency.

## [0.4.8] - ui-v0.4.8

Follow-up to `ui-v0.4.7`, fixing a kit-internal import path that broke
every downstream consumer the moment the tag was actually pinned.

### Fixed
- `thread-list.aui.tsx` imported the new `thread-list-groups` module via
  a bare `@/assistant-ui/thread-list-groups` alias. Every other
  cross-file import inside this kit uses the `@/kit/...` prefix - bare
  `@/` resolves to the CONSUMING project's own src root once this
  package is installed as a `file:` dependency, not this kit's own src
  root. The mismatch type-checked cleanly inside this workspace's own dev
  environment and only surfaced as `Cannot find module` when Home's own
  `tsc --noEmit` processed the pinned `ui-v0.4.7`. Fixed in both the
  import and the re-export in `thread-list.aui.tsx`, and in
  `thread-list-groups.test.ts`'s own import.

### Added
- A lint guardrail against a third occurrence of this exact bug class
  (a code review: nothing caught it the first two times). `eslint.config.js`
  now bans any bare `@/...` import that isn't `@/kit/...` inside the
  kit's own `src/`, including in `src/ui/**` and `src/assistant-ui/**`
  where the lucide/radix path restrictions are otherwise off. The
  pattern is one shared constant (`NO_BARE_KIT_IMPORT`) with
  `caseSensitive: true` reused across all three rule blocks, not
  copy-pasted three times - a fix-hunk re-review caught both that the
  first draft omitted `caseSensitive` (ESLint matches a bare regex
  case-insensitively, so `@/Kit/...` would have slipped past the same
  guardrail meant to catch it) and that the duplication itself risked a
  future edit landing in only one of the three copies. Verified by
  temporarily reintroducing both the lowercase and the cased-typo forms
  of the broken import and confirming `eslint` flags each, then
  restoring the fix.

## [0.4.7] - ui-v0.4.7

Follow-up to `ui-v0.4.6`'s own thread-list restoration, after a review
of Home's own consumer traced real runtime behavior end to end.

### Fixed
- `useThreadListGroups` sorted pinned threads into their own group but
  never actually applied it - pinning round-tripped through
  `updateCustom()` but had no visible effect on ordering. Fixed, then
  fixed again: the first attempt dropped every unpinned, dateless
  thread from the list the moment anything was pinned (an early-return
  branch that only ever carried the Pinned group forward); rewritten as
  a single pass that partitions pinned/unpinned and always groups both.
- The pinned partition now respects the `pinnable` prop, matching every
  other pin affordance in this file - previously it read `custom.pinned`
  unconditionally, so a `pinnable=false` caller with stale or shared
  pinned data would get an unexplained "Pinned" section with no control
  anywhere to undo it.
- `ThreadListNew` ("+ New chat") had no gate for a caller viewing
  someone else's list - a new `newChatEnabled` prop (default `true`)
  hides it, closing the same cross-person-splice gap `pinnable`/
  `actions` already closed for the other controls.
- The grouping logic's own sort comparator re-fetched each thread's
  data on every comparison instead of reusing what the single scan
  already computed.

### Added
- The pure grouping logic moved to its own dependency-free module
  (`thread-list-groups.ts`, no React or `@assistant-ui/react` imports)
  specifically so it's unit-testable without a real assistant-ui
  runtime - importing it from `thread-list.aui.tsx` directly dragged in
  that file's own heavy transitive imports and broke under `bun:test`.
  A new test file covers the pin-ordering, the drop-bug scenario, the
  `pinnable=false` gate, the null-groups case, title search, and
  `skipFilter` - the first regression coverage this grouping logic has
  ever had.

## [0.4.6] - ui-v0.4.6

Restores ConversationsPage's own real functions into the thread list
(`ThreadList`, `ThreadListItem`), for Home's HOME-UI-02e: multi-select
with batch delete and a "clear all," pin/unpin on the row and its More
menu, and a caller-driven server-search mode so a caller whose own
adapter already searches message bodies isn't re-filtered client-side
by title on top of that.

### Added
- `ThreadListActions` (`batchDelete`, optional `clearAll`) and a new
  `actions` prop on `ThreadList` - opt-in, so a caller that doesn't
  supply it (Stack, Catalog) keeps today's single-thread-only rows.
  Multi-select state (a select-mode toggle, per-row checkboxes, a batch
  bar) is internal to this file.
- Pin/unpin, on the row (a small toggle, always visible when pinned)
  and in `ThreadListItemMore`'s own menu - piggybacks on
  `RemoteThreadListAdapter`'s own `custom`/`updateCustom` extension
  point (`@assistant-ui/core`'s own sanctioned shape for exactly this),
  not a new adapter method. Gated behind a new `pinnable` prop on
  `ThreadList`, since `updateCustom` is optional on the adapter type -
  a caller that doesn't implement it doesn't get a pin control that
  always fails.
- `onSearchQueryChange` prop, debounced 300ms - a caller with its own
  server-side search passes this and the list is trusted to already be
  filtered (title and anything else the caller's own adapter matches),
  skipping this component's client-side title-only re-filter.
  `useThreadListGroups` gained a `skipFilter` argument for this.

### Fixed (found across two rounds of code review before landing)
- The leading-slot reserved space (the checkbox or pin button) was
  36px against a real ~42px invisible hit-area reach - widened to 44px
  (`ps-11`), mirroring the End side's own existing `pe-9`→`pe-11` fix.
- That same reservation, and the pin button itself, weren't guarded
  against a not-yet-initialized thread (no remote id yet) or against a
  caller with `pinnable=false` - both now check `remoteId !== undefined`
  and `pinnable` before rendering or reserving anything.
- A destructive action's own success and the list-refresh that follows
  it shared one try/catch, so a reload failure after a successful
  batch-delete or clear-all was reported as the delete having failed.
  Split, with its own less alarming message.
- The debounce restarted on every parent re-render of an unmemoized
  `onSearchQueryChange` callback (a typical inline arrow function), not
  just on real search-text changes - now reads the latest callback via
  a ref instead of depending on its identity, and skips the one
  redundant call that used to fire on mount.
- The pin button's own touch target used a hand-rolled inset instead of
  the file's own established `hitArea(3)` helper, landing 8px under the
  48px floor.
- The `Dialog`/confirm/busy wrapper around `DestructiveConfirm` was
  re-duplicated three times in this file - the exact shape
  `DestructiveConfirm` was extracted to kill. Pulled into one
  `ThreadListConfirmDialog`.

## [0.4.5] - ui-v0.4.5

`ThingsTable`'s `rowActions`/`groupActions` prop had never had a real
consumer until home-b's Settings > Updates page (HOME-STACK-05), which
is how its a11y check caught two latent bugs no earlier page had
exercised: the "More actions" kebab button was a bare `size-8` (32px)
box with no touch-target extension (under docs/UI.md's 48px floor,
same class of gap the sortable header button had before `ui-v0.4.0`'s
own fix), and the Actions column header carried only an
`aria-label="Actions"` with no visible or assistive-tech-visible text
at all - `DataTable.tsx`'s own "Actions" header (an `sr-only` span, no
aria-label) already had the right pattern, so this now matches it
instead of inventing a second convention.

### Fixed
- The row and group "More actions" buttons both gain `hitArea(3)`,
  matching the sortable header button's own established fix.
- The Actions column header drops the bare `aria-label` for a visible
  (`sr-only`) "Actions" span.
- Two new regression tests in `ThingsTable.test.tsx` assert both fixes
  directly, since no test exercised `rowActions` at all before this.

## [0.4.4] - ui-v0.4.4

`ui-v0.4.3`'s own fix restated the brand row's 16px left inset as
`pl-4!`, but a live pixel measurement of the built capture still found
the tile clipped at x 0: `data-[slot=sidebar-menu-button]:p-1!`, a
leftover all-sides padding override on the same button, compiles to a
higher-specificity compound selector than the plain `pl-4!` (0,2,0 vs
0,1,0), so it deterministically won regardless of either rule's
position in the class list or the stylesheet - not the source-order tie
an earlier version of this fix's own comment first assumed.

### Fixed
- The brand button's padding is now three non-overlapping longhand
  sides (`py-1! pr-1! pl-4!`) plus an explicit collapsed-row override
  (`group-data-[collapsible=icon]:p-2!`, restating the primitive's own
  identical rule) - nothing here shares a side with anything else, so
  there is no specificity contest left to win or lose.
- A new regression test (`app-sidebar.test.tsx`) asserts the button's
  own `!important` padding tokens are exactly these four; verified live
  to fail against the original bug pattern and pass against the fix.

## [0.4.3] - ui-v0.4.3

`ui-v0.4.2`'s own committed capture still didn't match the reference:
COORDINATOR's own pixel measurement (2026-09-20) found the active pill
running the rail's full width (not inset), the brand tile clipped at
x 0 (not positioned in), and the group label sitting directly under
the tagline (no gap before it) - a visual scan of the capture had
missed all three. This release restates the owner's own literal
numbers for each, rather than the prior reconciliation to a single
"13px everywhere" figure that shipped in `0.4.2` without producing
them.

### Fixed
- Brand row: 16px left inset (own literal number, not the pills' own
  12px) and 20px top, both looks, unconditional - `app-sidebar.tsx`'s
  `SidebarHeader` and its brand `SidebarMenuButton`.
- 24px from the brand row to the first group label, one unconditional
  number (`SidebarHeader`'s own `pb-6`) instead of a look-split pair
  that could stack with the first group's own top margin.
- Group label and divider inset restated at 7px, both looks - the
  owner's own literal number for "the rail geometry, exactly," not the
  13px this shipped with after reconciling it to the pills' own inset.
- The page header (`Shell.tsx`): 16px top padding and 16px below the
  subtitle before the header's own bottom border (a fixed `h-16`
  centered the title block instead, so the subtitle touched the
  border directly); the content column now starts 24px under that
  border.

## [0.4.2] - ui-v0.4.2

A code review of `ui-v0.4.1` caught four real box-model bugs in the
same day's rail geometry before this shipped further.

### Fixed
- The nav pill's own `w-full` (the primitive's own base class) plus a
  non-auto margin on both sides (`mx-3`) is CSS's classic over-
  constrained block box - the spec drops `margin-right` to make it
  fit, so the pill's right edge overflowed the rail's own right edge
  by exactly its own right margin. `w-auto` overrides the base
  `w-full`, letting the browser compute the true width from the
  margins instead.
- The brand tile sat 8px further right than the nav pills below it:
  `SidebarHeader`'s own base `p-2` was stacking with the brand
  button's own left padding, while the pills had no container padding
  above them at all. Zeroed on the header so the brand button's own
  padding is the only source of inset, same as the pills.
- The Studio divider's own inset (`margin-inline: 13px`) was applied
  to the whole group container, shifting that group's own child pills
  and labels an extra 13px past what the first group had. Redrawn as
  a `::before` pseudo-element carrying its own independent inset,
  leaving the group's own box at zero margin.
- A stale comment still named the collapsed rail's own width as "the
  owner's own 64px," contradicting `0.4.1`'s own 72px - the "fixed
  shell" dimensions (rail 252/72, header 96, footer 40) are explicitly
  look-independent per the owner's own framing, unlike the rest of
  that finding's numbers; the changelog's own "all `studio:`-scoped"
  claim was corrected to match.

## [0.4.1] - ui-v0.4.1

Home's own HOME-UI-02d (phone dashboard, Conversations folds into
Chat, the rail's navigation correction): three real, previously-
unshipped kit gaps the phone tab bar and the rail's own reference-exact
geometry found.

### Added
- `PhoneNav`'s `max` prop (default 5, the existing behavior): a product
  can pin a smaller primary set before folding the rest under "More" -
  Home's own three-destination phone tab bar (Home, Chat, Apps) needed
  four slots total, not five. `Shell`'s own `phoneNavMax` threads it
  through.
- The rail's exact Studio geometry (owner findings, "The Studio look,
  the numbers," 2026-09-20 18:15 - a page built to reproduce the
  reference's own geometry, superseding an earlier, rougher "The rail
  geometry, exactly" pass the same day): item padding/radius/gaps, the
  active item's exact gradient stops plus a 1px inset ring and a soft
  glow, the divider and group-label colors, all `studio:`-scoped so
  Calm is unaffected. The collapsed rail's own width (72px, was 64px)
  is unscoped - that same finding names the fixed shell's own
  dimensions as look-independent, unlike the rest of its numbers, so
  both looks get the wider column.

### Fixed
- The active nav item's inset pills ran edge to edge, cut off at the
  rail's own right edge - `NavMain`'s items now carry a real margin
  against a flush rail (`app-sidebar.tsx`'s own side padding removed
  in favor of each item carrying its own inset), both looks.
- `NotificationPopover`'s unread-count badge anchored to the header
  button's own 32px box, not the 16px bell icon centered inside it -
  8px off on each axis, easily read as "floating above the bell" or
  overlapping a neighboring header control. Anchored to the icon's own
  wrapper instead; counts above 9 now show "9+".

## [0.4.0] - ui-v0.4.0

"Two looks, one setting" (owner ruling, 2026-09-20): Home shipped one
look, judged "nice, not a match" against the reference; this adds a
second, Studio, that matches it, and fixes the collapsed rail in both
(owner finding, same day).

### Added
- `[data-look]` on `<html>` as a second theme dimension alongside
  light/dark: a `studio:` Tailwind variant (`tokens.css`'s
  `@custom-variant studio`), a `--tile-radius` token (999px/circle at
  the zero-attribute default, 12px rounded square under
  `[data-look="studio"]`), a `--canvas-background` token, and plain
  attribute-selector CSS (against the kit's own stable `data-slot`/
  `data-collapsible`/`data-active` attributes) for the rail's own
  look-conditional group-label size, group divider and active-item
  radius/gradient-vs-flat - not Tailwind utility classes for those
  three, after `studio:`/`group-data-` stacked with certain bracketed
  arbitrary values turned out to depend on a fully fresh `bun install
  --force` of this package in every consumer to compile at all; see
  `tokens.css`'s own comment.
- `IconTile` and Home's own product-mark tile draw their radius through
  `--tile-radius` instead of a fixed `rounded-xl`.
- `ActionTile` and `MetricCard`'s label no longer truncate (owner
  finding: "nothing inside a card ever truncates" - found live as
  "Add a pers…"/"Open Repa…" on the dashboard's own quick actions).

### Fixed
- The collapsed rail (owner finding, "The collapsed rail," both looks):
  removed the second in-rail expand/collapse toggle (`rail-toggle.tsx`,
  deleted - the header's own `SidebarTrigger` is the only one now);
  `SIDEBAR_WIDTH_ICON` 72px → 64px; every collapsed nav row a real
  40x40 centered target (was 48px, off-center, `[&>svg]` bumped to
  20px) with its real touch target still floored at 48px via an
  unconditional `hitArea(1)`-style pseudo-element on the shared
  `sidebarMenuButtonVariants`, not a collapsed-only one (which silently
  failed to compile the same way the other stacked-variant attempts
  did); the active item's collapsed fill exactly 40x40, gradient in
  Studio and flat violet in Calm (a `background-image` layered over a
  `background-color`, so Studio's gradient always paints over Calm's
  flat color with nothing to override); `HubCard`'s collapsed state a
  40px tile with the hub icon and the status dot at its corner plus a
  real tooltip, not a lone dot in a circle.

## [0.3.3] - ui-v0.3.3

Four more real bugs, found by `home`'s screenshot-pipeline a11y gate on
the Apps page's first real run against `ThingsTable`/`FilterColumn`/
`ListRow`/`ChipRow` - none of these four files had ever been exercised
by a running page, or had a single test, before this.

### Fixed
- `ListRow`'s status text and dot (`blocks/phone/ListRow.tsx`) used
  raw, non-theme-aware Tailwind classes (`text-emerald-600`,
  `bg-emerald-500`, etc.) instead of the kit's own hue system - axe
  caught `emerald-600` failing WCAG AA on the phone list's light-theme
  background. Each `tone` now maps to a `--hue-*` var through the
  already-tested `hueTextColor()`.
- `ChipRow`'s chips (`blocks/phone/ChipRow.tsx`) were `min-h-11` (44px),
  4px under docs/UI.md's 48px touch-target floor. `min-h-12` (48px) - a
  visible-box fix, not `hitArea()`, since the chip's own box is meant to
  be the full target.
- `ThingsTable`'s sortable column header button (`blocks/things-table/
  ThingsTable.tsx`) had no touch-target treatment at all (as small as
  51x16px). A first fix attempt applied `hitArea(3)` alone - a review
  caught the math: `hitArea(3)` is a fixed +24px, so a 16px box only
  reaches 40px, still short of 48. `py-1` (+8px) brings the box to the
  24px `hitArea(3)`'s own doc comment assumes (16+8+24=48).
- `FilterColumn`'s group collapse/expand toggle (206x20px) and "Clear
  filters" link (84x36px) (`blocks/filter-column/FilterColumn.tsx`) had
  no touch-target treatment either - the same review caught the same
  math gap on both: the toggle needed `py-1` alongside `hitArea(3)`
  (20+8+24=52), and "Clear filters" needed `hitArea(2)`, not `(1)`
  (36+16=52, where 36+8=44 still missed the floor). Fixing the toggle's
  own box also surfaced a second bug the same review caught: an
  expanded group's toggle overhangs 12px below its own edge, and the
  8px `mt-2` gap before the first filter option left 4px of that
  overhang landing on the option's own clickable row (a tap there
  toggled the group instead of selecting the option) - `mt-3` (12px)
  exactly cancels it.

## [0.3.2] - ui-v0.3.2

Wiring the Apps page (HOME-UI-02, a things-table page) into real kit
components found three things the kit had never actually been exercised
against: two real bugs and one real gap.

### Added
- `TypeBadge` (`src/blocks/cards/TypeBadge.tsx`): spec section 1's "same
  shape as a status pill, without the dot" badge (App, Plugin, Person,
  Memory, Engine in Home) - `{label, hue}`, shares `StatusPill`'s
  15%-tint-plus-`hueTextColor` styling.
- `HUE_PILL_TINT`/`hueTintBackground()` (`src/utils.ts`): the shared 15%
  hue-tint-over-panel background `StatusPill` and `TypeBadge` both
  render, one definition after a review found each writing its own
  literal `15%` (plus a third copy in `contrast.test.ts`).
- `DetailsPaneAction.confirmLabel`: an optional confirm/cancel step for
  a destructive pane action (`onClick` widened to `() => void |
  Promise<void>` so the pane can actually await it). The pane fired
  every destructive action immediately with no confirmation at all,
  unlike `ThingsTable`'s own row actions - found wiring a real Remove.
  Async-safe by construction (a review pointed at the exact bug the
  schema renderer's own `ConfirmDialog` was built to avoid, 2026-09-05:
  Radix's default confirm closes on click before an async action
  settles): a `busy` state disables Cancel/Confirm/every action button
  and the pane's own Close/Escape until the confirmed `onClick` settles,
  and a `useEffect` keyed on `identifier`/`open` clears a pending
  confirm the instant the pane is re-rendered for a different item or
  closes, so a stale confirm can never fire against the wrong one.

### Fixed
- `StatusPill` rendered with no background tint or text color at all - a
  plain bordered span, missing spec section 1's "tinted with the status
  color at 15 percent and text in the color" entirely. It had zero real
  consumers until `DetailsPane`'s pane header got one (this same
  release), so nothing had ever caught it live. Its "muted" statuses
  (stopped/loading/disabled/unavailable, no real hue token) use the
  kit's own muted surface pair instead.
- The same contrast bug `ui-v0.3.1` fixed on `MetricCard`'s state link
  also existed, unshipped, on `StatusPill`'s and `TypeBadge`'s own pill
  background: a raw hue text color on a 15%-tinted pill fails 4.5:1 for
  every named hue in light theme (as low as 1.51:1 for teal), several in
  dark - worse than a plain panel, since the tint pulls the background
  toward the hue itself. `HUE_TEXT_MIX`/`hueTextColor()` (was
  `MetricCard`'s own local `STATE_LINK_HUE_MIX`, promoted here to
  `src/utils.ts` as the one shared ratio) fixes it; `contrast.test.ts`
  gained a block checking every hue, both themes, against this exact
  15%-tinted background.
- `PhoneModeContext` existed with no product ever providing it, so a
  page's `usePhoneMode()` call (`ThingsTable`/`ThingsPage`'s own phone
  layout switch) read `false` unconditionally, forever, regardless of
  actual viewport width. `Shell` now provides it, tracked with the same
  `useBreakpoint().tier === "phone"` (720px) `SidebarProvider` already
  uses for the rail's own mobile switch - a first version tracked its
  own separate 640px constant instead, caught by review as a second
  breakpoint that would have disagreed with the rail between 640 and
  719px.

## [0.3.1] - ui-v0.3.1

Two real bugs `ui-v0.3.0`'s own live verification hadn't caught, found by
`home`'s screenshot-pipeline a11y gate on its first post-merge run.

### Fixed
- `MetricCard`'s state link (`stateHref`, e.g. "View repairs") measured
  as low as 2.35:1 color contrast on the light theme (a raw hue color
  on white) and a 79x17px touch target, both under the kit's own
  floors. Fixed: the link's color mixes the hue 50/50 with the theme's
  own `--foreground` (`STATE_LINK_HUE_MIX`, exported so the new
  `contrast.test.ts` check tests the exact number the component uses,
  not a second copy); `hitArea(3)` plus real padding for the touch
  target. A first attempt at 60/40 still left teal under 4.5:1 (3.93:1)
  - `contrast.test.ts` now checks every named hue, both themes, against
    the panel surface, so the next ratio change is caught here instead
    of live.
- `PanelHeader`'s title rendered as an `<h3>` directly under a page's
  own fixed `<h1>`, an axe heading-order violation (no h2 in between).
  Fixed to `<h2>` - the panel header is the next real heading down from
  a destination's own title, not a third level.

## [0.3.0] - ui-v0.3.0

Home's shell and dashboard, to the owner's ruling on "Home's pages under
the kit" (home/docs/design/home-pages-2026-09-20.md, HOME-UI-01).

### Added
- `IconTile` (`src/primitives/IconTile.tsx`): the one icon tile every
  card, row, nav group heading and panel header draws through (spec
  section 1: 18% fill, 35% border, a soft glow, `md`/`sm` sizes).
- `PanelHeader` (`src/blocks/cards/PanelHeader.tsx`): a panel's header
  row - the icon tile, the title, a right-aligned "View all"/"Browse
  all" link with an arrow, a hairline underneath. `linkAriaLabel` lets
  two panels on one page share the same visible label with distinct
  accessible names.
- `HubCard` (`src/blocks/dashboard/components/HubCard.tsx`): the rail's
  bottom hub card (name, OS/version, a status dot and label), collapsing
  to its status dot alone when the rail is collapsed.
- `FooterBar` (`src/blocks/dashboard/components/FooterBar.tsx`): the
  fixed 40px status bar (version, linked operational counts, aggregate
  health) - rendered by a product into `Shell`'s new `footer` slot.
- `HeaderSearchField` (`src/blocks/dashboard/components/HeaderSearchField.tsx`):
  the header's real search field (a raised-panel input, the search icon,
  the ⌘K pill), icon-only under `sm`. `Shell`'s header now renders this
  in place of the old bare icon button when `search` is given.
- `arrow-right` and `calendar` added to `icons.ts`.
- `--hue-violet-deep` token (`tokens.css`): the active nav item's
  gradient stop (spec: "the gradient from section 1's violet to its
  deeper stop").

### Changed
- `Shell`: new `footer?: ReactNode` prop, rendered as a fixed row
  between the scrollable content and the phone tab bar (hidden on the
  phone). The header's three regions (title, search, actions) are now
  real flex siblings so the search field centers between the title and
  the header actions, instead of sitting flush right beside them.
- `MetricCard`, `CategoryTile`, `ActionTile`: restyled onto `IconTile`
  (18%/35%/glow, replacing each one's own inline hand-rolled tile).
  `CategoryTile` gained an optional `state` string (a caller's own state
  text, not just an installed count). `ActionTile` gained an optional
  `hue` (default blue, matching the reference's uniform Quick Actions
  tiles).
- `nav-main.tsx`: the active item's fill is now the violet-to-`--hue-
  violet-deep` gradient, not a flat color.

## [0.2.4] - ui-v0.2.4

### Fixed
- `ui-v0.2.3`'s own fix (below) shipped a regression: hiding a
  collapsed nav item's label span left the link with no accessible
  name at all (the icon carries no text, and `SidebarMenuButton`'s
  `tooltip` is hover/focus-only, never wired to `aria-label`) - a
  tablet-width a11y sweep caught every nav link failing axe's
  `link-name` check the moment the rail's own default-collapsed
  breakpoint (`defaultRailOpen()`, <1280px) applied. Fixed by adding
  `aria-label={item.title}` to the link itself, independent of the
  label span's own visibility.

## [0.2.3] - ui-v0.2.3

### Fixed
- `nav-main.tsx`'s nav item label had no `group-data-[collapsible=icon]:hidden`
  (`SidebarGroupLabel`, two lines above it in the same file, already
  had the right class) - sidebar.tsx's own `[&>span:last-child]:truncate`
  clipped the label to whatever sliver fit the collapsed 48px button
  instead of hiding it, so every row in a collapsed rail showed one
  stray letter next to its icon. Found live, step 5b's Home restart
  verification, against a real household's own report of the left rail
  looking broken. `app-sidebar.test.tsx` gained a regression test.

## [0.2.2] - ui-v0.2.2

### Fixed
- `thread-list.aui.tsx`'s own call-site overrides silently defeated
  every primitive's touch-target/type floor - invisible until Home's
  step 5b made the thread list a persistent, always-visible desktop
  column instead of a toggled drawer, when the full a11y sweep finally
  measured it for the first time. `ThreadListSearch` (`h-8`/`text-sm`
  on `Input`), `ThreadListNew` (`h-8`/`text-sm` on `Button`),
  `ThreadListItem`'s own row and rename `Input` (`h-8`/`h-7`,
  `text-sm`), and the "More options" trigger (`icon` + a `size-6`
  override, with no touch-target extension) all bumped to their
  primitive's own real default (or `icon-xs`, which keeps the same
  24px visual size but carries its own `hitArea()` extension). The
  loading skeleton row and the "More options" menu's own Rename/Delete
  items and the "No chats found" empty state got the same floor for
  consistency, found live in the same file. A review before landing
  caught two more: the trigger's own larger invisible hit area needed
  the row's reserved end-padding bumped from `pe-9` to `pe-11` (a real
  click near the row's end could otherwise land on the invisible
  more-button instead of the title or the rename field), and the
  Delete item's hand-copied destructive hover was missing the kit's own
  `DropdownMenuItem` dark-mode contrast bump.

## [0.2.1] - ui-v0.2.1

### Added
- `MemoryChip` gains a third kind, `"failed"`: a save that never
  completed has nothing to keep, edit, or forget, so it renders as a
  plain destructive-tinted button straight to `onOpenMemory`, no
  popover - spec section 4's state table ("a red label plus a recovery
  action"), not a second, mismatched shape forced into the success
  chip's own popover pattern. `onKeep`/`onEdit`/`onForget` are now
  optional (unused by this kind); `onOpenMemory` is new.

### Fixed
- `SourcesCard`'s row links were missing `rel="noopener"` and an
  explicit `referrerPolicy` (only `rel="noreferrer"`) - found live
  adopting this component in Home, whose own pre-adoption `SourcesCard`
  carried both (the org privacy architecture's own promise: a cited
  site learns nothing from the click but the click). `noreferrer` alone
  already strips the request's own Referer header in every real
  browser; the explicit pair matches Home's own already-audited,
  belt-and-suspenders form instead of a narrower one.

## [0.2.0] - ui-v0.2.0

### Added
- The kit's chat pattern (`docs/spec.md`'s new "Chat" section, section
  7's own new "One product on every screen" opening paragraph): layout,
  turn anatomy, sources card, memory chip, document pane, actions, turn
  stats at Developer disclosure, reasoning, the senses dock, the model
  picker in the header picker slot, the child band, the three states,
  the phone, and the acceptance screenshot set.
- Four new components in `src/blocks/chat/`, shaped by the spec's own
  paragraphs, data through props: `SensesDock`, `ChildBand`,
  `SourcesCard`, `MemoryChip`.
- `src/assistant-ui/`: the `@assistant-ui/react` wrappers, moved here
  from Home's own `frontend/src/kit/assistant-ui` unchanged except
  imports (self-references repointed from the external `@maipai/ui/
  src/*` package path to the internal `@/kit/*` alias). `src/ui/
  textarea.tsx` moved alongside it (its only local dependency, never
  migrated at `ui-v0.1.0`). New dependencies: `@assistant-ui/react`,
  `@assistant-ui/react-markdown`, `remark-gfm`.

### Changed
- `eslint.config.js` gained a `src/assistant-ui/**/*.tsx` override
  (vendored registry code, not hand-authored kit primitives): the same
  exemption class Home's own pre-adoption config gave this exact
  directory (`no-restricted-imports`, the `aui-*`/`shimmer` CSS-module
  class names `better-tailwindcss/no-unknown-classes` can't resolve,
  and the handful of a11y-nuance rules markdown-text's passthrough
  renderers and thread-list's rename-input autofocus need off).

## [0.1.6] - ui-v0.1.6

### Fixed
- `ui-v0.1.5`'s `"./eslint-config"` alias came bundled with a
  `package.json` `"exports"` field - which, once present at all, blocks
  every subpath Node/bun module resolution doesn't explicitly list,
  breaking every `@maipai/ui/src/*` import across Home (and any future
  `bot`/`go` consumer) the moment it installed. Found live re-pinning
  Home to `ui-v0.1.5` (`bun test` failing on "Cannot find module
  '@maipai/ui/src/primitives/Page'" everywhere). Fixed by dropping
  `"exports"` entirely - the ESLint config is importable at its real
  file path, `@maipai/ui/eslint.config.js`, matching this package's own
  no-barrel convention (`README.md`) instead of adding a second,
  competing subpath convention. `ui-v0.1.5` itself is not retagged
  (never move a pushed tag); Home pins `ui-v0.1.6`.

## [0.1.5] - ui-v0.1.5

### Added
- `ui/eslint.config.js`, exported as `@maipai/ui/eslint-config`: the
  kit's own a11y/style gate (`jsx-a11y`, `better-tailwindcss` on
  `src/tokens.css`, lucide-only-via-`icons.ts`, radix-only-under-`src/
  ui`, no other component library, no raw color in a `style` attribute).
  `"lint"` is now `tsc --noEmit && eslint src`, not typecheck alone.
  **Broken for any external consumer - see `ui-v0.1.6` above.**

### Changed
- `utils.ts` gained `hitArea(1 | 2 | 3)`, one definition for the
  touch-target hit-area extension (`relative` + `before:-inset-N`)
  previously hand-derived independently at each call site; `button.tsx`
  and `toggle.tsx` now call it instead of repeating the pattern.

## [0.1.4] - ui-v0.1.4

### Fixed
- `SidebarGroupLabel`'s opacity-reduced text at `nav-main.tsx`'s own
  call site (`text-sidebar-foreground/60` - the one actually rendered on
  every page's "Navigation"/"Favorites" heading) measured 4.49:1 against
  the approved light theme's own `--sidebar`, under WCAG AA's 4.5:1
  floor. Bumped to `/75`, along with the primitive's own `/70` default
  (defensively, not because it was independently proven to fail on its
  own).
- `TabsTrigger`'s inactive-state text (`text-foreground/60`, light theme
  only - dark already had its own `dark:text-muted-foreground`) measured
  4.42:1 against the approved light theme's own `--muted`. Switched to
  `text-muted-foreground` for both themes (5.4:1), one rule instead of
  two.
- Found live by Home's own step 5a (adopting the kit's tokens.css as its
  base instead of a second, hand-picked palette beside it) - both bugs
  were opacity blends that had simply never been checked against the
  kit's own real light theme before.

## [0.1.3] - ui-v0.1.3

### Fixed
- `sidebar.tsx`'s shell wrapper carries back the keyboard-avoidance
  fix Home's own pre-adoption copy had (`position: fixed`, an inline
  height/offsetTop from a new `useVisualViewportHeight` hook moved in
  from Home, since a phone's on-screen keyboard panning the document
  otherwise dragged the whole shell down with it) and a missing
  `min-w-0` on `SidebarInset` (a long unwrapped string could stretch a
  page past the viewport).
- Three more call-site `className` overrides found silently defeating
  their own primitive's `ui-v0.1.1` floor fix: `nav-main.tsx`'s nav row
  (`h-10 text-[15px]`), `SidebarTrigger`'s `size-7`, and `RailToggle`'s
  hand-rolled, never-audited `<button>` (now routed through the kit's
  own `Button`, `icon-sm`).
- `CommandDialog`'s sr-only title/description rendered as a sibling of
  `DialogContent` instead of a child (`Dialog` is a context provider
  with no DOM output of its own), sitting outside every landmark on
  every page that mounts it, closed or open - the exact axe `region`
  bug Home's own `command.tsx` had already found and fixed once.
- `command-input-wrapper`'s height corrected to `h-[49px]` (its own
  `border-b`, border-box sizing, was eating 1px off the real input's
  `h-full`, landing it at 47px) - and a competing `h-12` on the same
  element inside `CommandDialog` specifically, which would have fought
  that fix at equal specificity, removed rather than reconciled.
- `Sidebar`'s mobile (`Sheet`) branch spread the caller's `role`/
  `aria-label`/`className` onto `Sheet` (Radix's `Dialog.Root`, no DOM
  output of its own) instead of the actual rendered `SheetContent`,
  silently losing the `ui-v0.1.3` landmark fix above - and `className`
  itself - on every phone-width render. Found by review before this
  landed.

## [0.1.2] - ui-v0.1.2

### Added
- `Shell`'s header now renders a real search button whenever `search` is
  configured (opens the same command palette Cmd/Ctrl+K does). Owner
  ruling, 2026-09-20, on Home's own adoption: a phone has no keyboard
  shortcut, so without a visible trigger, search would exist on desktop
  and vanish on phone - exactly what "one product, every screen"
  forbids. The palette's open state stays internal to `Shell`; no new
  prop, since the button already covers the one thing that needed to
  open it.

## [0.1.1] - ui-v0.1.1

### Fixed
- `docs/UI.md`'s 48px touch-target and 16px type floors, ported from
  Home's own hardened kit copy into the primitives that came through the
  Stack path unhardened: `button`, `input`, `checkbox`, `select`,
  `tabs`, `dropdown-menu`, `command`, `dialog`, `sheet`, `toggle`,
  `label`, `table`, `breadcrumb`, and `sidebar`'s menu button. The kit's
  `switch`, `slider` and `sidebar` rail already carried this fix, which
  made the gap a half-merge rather than a design choice. See
  `../docs/dev.md` for the file-by-file inventory and the reasoning kept
  out (Home's own visual language stays in Home). `docs/spec.md` section
  7 gets a one-line note that its own smaller hit-target numbers predate
  this floor.

## [0.1.0] - ui-v0.1.0

### Added
- The kit, extracted from the Stack's reconciled kit (commit `5ec0f57`)
  and Home's `primitives/`, `schema/` and `settings/`: layout
  primitives, tokens, icons, the settings and UI-schema renderers, and
  a new `Shell.tsx` (rail, phone nav, header slots, the Cmd/Ctrl+K
  command palette), `HeaderPicker` and `NotificationPopover` chrome
  primitives, `AppearanceControl`, and a generic `http.ts` fetch client.
  The approved design specification lives at `docs/spec.md` with its six
  reference images at `docs/reference/`. See `../docs/dev.md` for the
  full inventory of what each piece replaced and why.
## [0.5.93] - ui-v0.5.93

- Add optional MarkdownText preprocessing and Thread markdown components/preprocess slot.
- Export Citation with optional outbound href and snippet.
## [0.5.325] - ui-v0.5.325

- Weather forecast page: location cards give the local time and remove action a dedicated right-side header row beside a shrinkable city name; the remove target is 44 px. The shared sky now has visible, condition-specific scenes (sun pulse, 72 night stars, drifting clouds, 64 rain streaks with a splash, snow, storm flash and fog bands), reduced particle counts for paused list previews and reduced-motion support. Forecast details add optional AQI, UV, wind dial, sunrise/sunset, feels-like, humidity/dew point, precipitation, visibility, pressure and moon tiles plus an hourly Conditions metric switcher. Unsupported details stay omitted. Showcase and focused layout, data omission, switcher and animation tests included.
- Data for optional detail tiles: `airQuality: { aqi, category }`, `wind: { speed, direction, gust? }`, `sunrise`, `sunset`, `uvIndex`, `feelsLike`, `humidity`, `dewPoint?`, `precipitation`, `precipitationAmount?`, `precipitationLast24h?`, `precipitationNext24h?`, `visibility`, `visibilityDescription?`, `pressure`, `pressureTrend?`, and `moon: { phase, illumination }`. The hourly chart uses `hourly[].temp`, `pop?`, and `windSpeed?`.
## Unreleased
- PHONE-01 and PHONE-03: add a phone story grid and steady pill strips.
- MOON-LOOK-01: add a phase-accurate `MoonDisc` element and optional `nextFull` / `nextNew` dates to the Weather Moon Phase tile.

## [ui-v0.5.364] - 2026-10-26

- MEDIA-APPLE-PASS-01: add selectable player detail parts and the collection variant of `CreationHeader` with artwork, metadata, actions, and footer lines.

## [ui-v0.5.420] - 2026-10-30

- Add token themed `ProgressRing` with accessible percentage, reduced motion support, primary and muted tones, and a showcase.
- Add the `TabsList` bottom bar variant with equal width touch targets, safe-area padding and optional sticky positioning, plus a showcase. Default and line variants remain unchanged.

## [ui-v0.5.548] - 2026-11-08

- WEATHER-PRECIP-01: add a precipitation forecast tile with 15-minute or hourly intensity bars and daily amount and chance rows.

## [ui-v0.5.549] - 2026-11-08

- WEATHER-PRECIP-01: the Precipitation tile shows 0 for a dry day (not .00) and leaves quiet 15-minute slots blank.
## [ui-v0.5.821] - 2026-11-29

- Image and Video Create: add the requested Lucide icons, `media_shelf.variant: "filmstrip"` with square captionless tiles and count, `media_shelf.batch`, and `split_view.aside_width: "control"` with an optional pinned `aside_footer`.
- `media_stage` accepts optional zoom, status pill and metadata chip row props; `result_feed.look: "card"` accepts optional chip metadata.
## [ui-v0.5.891] - 2026-12-03

- UC6: Added the `TabsList` `ink` variant with a measured sliding selection block for compact mode switches and feed section tabs.
## [ui-v0.5.977] - 2026-12-21

- Additive: grouped rail destinations accept optional `count` and `countLabel`, rendering a token styled Badge on collapsed icons or beside expanded labels; the accessible name includes `countLabel`. Mobile drawer entries use the same rendering.

