import { i18n } from "@/kit/i18n";
import { z } from "zod";

// Mirrors spec/ui/schema.json field-for-field (docs/plans/session-b-ui.md
// step 5's own catalog/schema agreement test, catalog.test.ts, checks the
// two never drift apart). Zod here, not the JSON Schema itself, because
// nobody constructs a UiNode object graph in TypeScript at runtime the
// way spec/schemas/*.schema.json's record types are constructed - a page
// is authored as JSON and only ever READ, so this exists purely to give
// the interpreter (SchemaPage.tsx) real types and a runtime parse it can
// trust, not to replace ajv's own JSON Schema validation (spec/tests/ts/
// ui-schema.test.ts, the conformance suite pages/*.json run through
// before this ever sees them). spec/ui/README.md has the full reasoning
// for keeping both.
export const BindingSchema = z.object({
  source: z.enum(["route", "host", "package"]),
  path: z.string().min(1),
  stream: z.boolean().default(false),
  // Source "package" only: the JSON body of the data call (literals or "$state.<name>").
  params: z.record(z.string(), z.unknown()).optional(),
});
export type Binding = z.infer<typeof BindingSchema>;

// z.lazy for the two genuinely recursive shapes (Action nests one Action
// inside confirm.on_confirm; UiNode nests itself in page.body/section.
// children/split_view/detail_pane.body) - the same reason schema.json's
// own $ref: "#" is recursive, and the same reason (spec/ui/README.md)
// json-schema-to-zod codegen doesn't work here: hand-written, not
// generated.
export const ActionSchema: z.ZodType<Action> = z.lazy(() =>
  z
    .union([
      z.object({ navigate: z.object({ to: z.string(), state: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional() }) }),
      z.object({
        call: z.object({
          target: z.string(),
          method: z.enum(["POST", "PATCH", "DELETE"]).default("POST"),
          args: z.record(z.string(), z.unknown()).optional(),
          success_label: z.string().min(1).max(40).optional(),
          fresh_confirm: z.object({ title: z.string().optional(), description: z.string().optional(), action_label: z.string().optional() }).strict().optional(),
          then: z.object({ navigate: z.object({ to: z.string(), state: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional() }) }).optional(),
        }),
      }),
      z.object({ play: z.object({ media_id: z.string().min(1), position_s: z.union([z.number().min(0), z.string()]).optional() }) }),
      // PARITY-01: share a link to a hub route (the device share sheet, or copy).
      z.object({ share: z.object({ to: z.string().regex(/^\//), title: z.string().max(120).optional() }) }),
      z.object({ share_with: z.object({ kind: z.string().min(1), id: z.string().min(1) }) }),
      z.object({ download: z.object({ media_id: z.string().min(1).optional(), url_field: z.string().min(1).optional(), filename_field: z.string().min(1) }).refine((d) => (d.media_id === undefined) !== (d.url_field === undefined), "media_id or url_field") }),
      // YTUI-01: open the row's original page on its own site, in a new tab.
      z.object({ open_url: z.object({ url_field: z.string().min(1) }) }),
      z.object({ choose: z.object({ bind: BindingSchema, item_key_field: z.string().min(1), item_label_field: z.string().min(1), item_subtitle_field: z.string().optional(), title: z.string().min(1), empty_state: z.string().min(1), then: z.lazy(() => ActionSchema) }) }),
      z.object({ confirm: z.object({ prompt: z.string(), on_confirm: ActionSchema, status: z.lazy(() => PackageBindingSchema).optional() }) }),
      z.object({ ask: z.object({ prompt: z.string(), expects: z.string() }) }),
    ])
    .refine((a) => Object.keys(a).length === 1, "exactly one action kind"),
);
export type Action =
  | { navigate: { to: string; state?: Record<string, string | number | boolean> } }
  | { call: { target: string; method?: "POST" | "PATCH" | "DELETE"; args?: Record<string, unknown>; success_label?: string; fresh_confirm?: { title?: string; description?: string; action_label?: string }; then?: { navigate: { to: string; state?: Record<string, string | number | boolean> } } } }
  | { play: { media_id: string; position_s?: number | string } }
  | { share: { to: string; title?: string } }
  | { share_with: { kind: string; id: string } }
  | { download: { media_id?: string; url_field?: string; filename_field: string } }
  | { open_url: { url_field: string } }
  | { choose: { bind: Binding; item_key_field: string; item_label_field: string; item_subtitle_field?: string; title: string; empty_state: string; then: Action } }
  | { confirm: { prompt: string; on_confirm: Action; status?: Binding } }
  | { ask: { prompt: string; expects: string } };

export const BatchActionSchema = z.object({
  label: z.string(),
  scope: z.enum(["selected", "all"]),
  variant: z.enum(["default", "destructive"]).default("default"),
  action: ActionSchema,
});
export type BatchAction = z.infer<typeof BatchActionSchema>;

export const EmptyStateNodeSchema = z.object({
  type: z.literal("empty_state"),
  icon: z.string(),
  text: z.string(),
  action: ActionSchema.optional(),
  /** The button's own words for the action (spec `empty_state.action_label`); without it the kit derives a plain label. */
  action_label: z.string().min(1).max(40).optional(),
  /** The main button's look (spec `empty_state.action_variant`): the kit Button variants; without it the button stays the quiet `secondary`. */
  action_variant: z.enum(["default", "secondary", "ghost", "outline"]).optional(),
  /** A second way forward, drawn as a quiet button beside the first (spec `empty_state.secondary_action`). Only drawn when `action` is set. */
  secondary_action: ActionSchema.optional(),
  secondary_action_label: z.string().min(1).max(40).optional(),
});
export type EmptyStateNode = z.infer<typeof EmptyStateNodeSchema>;

export const ProgressNodeSchema = z.object({
  type: z.literal("progress"),
  mode: z.enum(["spinner", "determinate"]),
  bind: BindingSchema.optional(),
});
export type ProgressNode = z.infer<typeof ProgressNodeSchema>;

export const PollWhileFieldSchema = z.object({ field: z.string().min(1), values: z.array(z.string().min(1)).min(1) }).strict();
export const JobProgressNodeSchema = z.object({ type: z.literal("job_progress"), bind: BindingSchema, poll_while: PollWhileFieldSchema.optional(), item_fields: z.object({ shot_id: z.string().min(1), label: z.string().min(1), state: z.string().min(1), progress: z.string().min(1).optional(), eta_seconds: z.string().min(1).optional(), thumb: z.string().min(1).optional(), note: z.string().min(1).optional(), held_reason: z.string().min(1).optional(), failure_message: z.string().min(1).optional(), failure_actions: z.string().min(1).optional() }).strict(), title: z.string().min(1).optional(), overall_eta_seconds: z.string().min(1).optional(), cancel: ActionSchema.optional() }).strict();
export type JobProgressNode = z.infer<typeof JobProgressNodeSchema>;
const SameOriginMediaPathSchema = z.string().regex(/^\/(?!\/)[^\\]*$|^blob:/);
export const ClipCompareNodeSchema = z.object({ type: z.literal("clip_compare"), before: z.object({ src: SameOriginMediaPathSchema, kind: z.enum(["video", "image"]), label: z.string().optional(), poster: SameOriginMediaPathSchema.optional() }).strict(), after: z.object({ src: SameOriginMediaPathSchema, kind: z.enum(["video", "image"]), label: z.string().optional(), poster: SameOriginMediaPathSchema.optional() }).strict(), mode: z.enum(["side_by_side", "wipe"]).default("side_by_side"), mode_state: z.string().min(1).optional() }).strict();
export type ClipCompareNode = z.infer<typeof ClipCompareNodeSchema>;

/** The three creation sharing operations are host-owned calls, never navigation or another action kind. */
const ShareCallActionSchema = z.object({
  call: z.object({ target: z.string(), method: z.enum(["POST", "PATCH", "DELETE"]).default("POST"), args: z.record(z.string(), z.unknown()).optional() }),
}).strict();
export const ShareChangeSchema = z.object({
  add: ShareCallActionSchema,
  remove: ShareCallActionSchema,
  make_private: ShareCallActionSchema,
});
export type ShareChange = z.infer<typeof ShareChangeSchema>;

/** Shape returned by a `creation_header` binding. Null or missing display fields use plain fallbacks. */
export interface CreationHeaderData {
  title?: string | null;
  creator?: { name?: string | null; avatar_url?: string | null; label?: string | null; href?: string | null; link_label?: string | null } | null;
  made_at?: string | null;
  description?: string | null;
  art?: string | null;
  meta?: string | null;
  footer_lines?: string[] | null;
  visibility?: {
    mode?: "private" | "shared";
    people?: Array<{ id: string; name?: string | null; avatar_url?: string | null }>;
    can_manage?: boolean;
  } | null;
  candidates?: Array<{ id: string; name?: string | null; avatar_url?: string | null }>;
}

export const CreationHeaderNodeSchema = z.object({
  type: z.literal("creation_header"),
  bind: BindingSchema,
  share_change: ShareChangeSchema,
  candidates_bind: BindingSchema.optional(),
  heading_level: z.enum(["h1", "h2"]).default("h1"),
  variant: z.enum(["full", "byline", "collection", "studio", "display", "chip"]).default("full"),
  // PARITY-01: a static gradient from the art's dominant colour behind the header.
  backdrop: z.enum(["none", "art_gradient"]).optional(),
  // VIDEO-STUDIO-03 (K2): the studio page header.
  eyebrow: z.string().min(1).max(40).optional(),
  secondary: z.object({ label: z.string().min(1), icon: z.string().optional(), action: ActionSchema }).optional(),
  fields: z.object({ art: z.string().min(1).default("art"), meta: z.string().min(1).default("meta"), footer_lines: z.string().min(1).default("footer_lines"), locked: z.string().min(1).default("locked"), facts: z.string().min(1).default("facts") }).strict().optional(),
  primary: z.object({ label: z.string().min(1), icon: z.string().optional(), action: ActionSchema }).optional(),
  shuffle: z.object({ label: z.string().min(1), icon: z.string().optional(), labeled: z.boolean().optional(), action: ActionSchema }).optional(),
  more: z.array(z.object({ label: z.string().min(1), icon: z.string().optional(), action: ActionSchema })).optional(),
  part: z.enum(["header", "footer"]).default("header"),
});
export type CreationHeaderNode = z.infer<typeof CreationHeaderNodeSchema>;

export const ChannelHeaderNodeSchema = z.object({
  type: z.literal("channel_header"), bind: BindingSchema,
  name_field: z.string().min(1), avatar_field: z.string().min(1).optional(), banner_field: z.string().min(1).optional(), meta_field: z.string().min(1).optional(),
  action: z.object({ label: z.string().min(1).max(40), on_label: z.string().min(1).max(40), field: z.string().min(1), action: ActionSchema }).strict().optional(),
  buttons: z.array(z.object({ icon: z.string().min(1), label: z.string().min(1).max(40), show_when_field: z.string().min(1).optional(), action: ActionSchema }).strict()).max(5).optional(),
}).strict();
export type ChannelHeaderNode = z.infer<typeof ChannelHeaderNodeSchema>;

export const FormNodeSchema = z.object({
  type: z.literal("form"),
  fields: z
    .array(
      z.object({
        name: z.string(),
        selector: z.enum(["number", "select", "text", "boolean", "duration", "time", "entity", "area", "person", "media"]),
        placeholder: z.string().optional(),
      }),
    )
    .min(1),
  trigger_label: z.string().min(1).max(40).optional(),
  submit_label: z.string().min(1).max(40).optional(),
  on_submit: ActionSchema,
});
export type FormNode = z.infer<typeof FormNodeSchema>;

export const MessageThreadNodeSchema = z.object({ type: z.literal("message_thread") });
export type MessageThreadNode = z.infer<typeof MessageThreadNodeSchema>;

export const SettingsEditorNodeSchema = z.object({ type: z.literal("settings_editor") });
export type SettingsEditorNode = z.infer<typeof SettingsEditorNodeSchema>;

export const ListNodeSchema = z.object({
  type: z.literal("list"),
  bind: BindingSchema,
  item_key_field: z.string(),
  item_label_field: z.string(),
  item_subtitle_field: z.string().optional(),
  item_badge_field: z.string().optional(),
  item_badge_label: z.string().optional(),
  item_media_field: z.string().optional(),
  hide_when_empty: z.boolean().optional(),
  row_toggle: z
    .object({
      field: z.string().min(1),
      on_label: z.string().min(1),
      off_label: z.string().min(1),
      action: ActionSchema,
    })
    .optional(),
  row_action: z
    .object({
      icon: z.string(),
      label: z.string(),
      action: ActionSchema,
    })
    .optional(),
  batch: z
    .object({
      select_label: z.string().default(() => i18n._({ id: "ui.Select", message: "Select" })),
      actions: z.array(BatchActionSchema).min(1),
    })
    .optional(),
  empty_state: EmptyStateNodeSchema.optional(),
});
export type ListNode = z.infer<typeof ListNodeSchema>;

export const CardGridNodeSchema = z.object({
  type: z.literal("card_grid"),
  bind: BindingSchema,
  item_key_field: z.string(),
  item_label_field: z.string(),
  on_select: ActionSchema.optional(),
  empty_state: EmptyStateNodeSchema.optional(),
});
export type CardGridNode = z.infer<typeof CardGridNodeSchema>;

/** PARITY-01: a one-of-many control (sort, filter chips, search type chips) that writes its value to page state. */
export const ChoiceControlSchema = z.object({
  state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40),
  label: z.string().min(1).max(40),
  options: z.array(z.object({ value: z.string().min(1).max(40), label: z.string().min(1).max(40) }).strict()).min(2).max(20),
}).strict();
export type ChoiceControl = z.infer<typeof ChoiceControlSchema>;

/** MEDIA-PARITY-02: a reorderable list. After a move the kit fires `call` once with the complete new key order under `id_param` in its body. */
export const ReorderSchema = z.object({
  call: ActionSchema.refine((a) => "call" in a, "reorder.call is a call action"),
  id_param: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40),
}).strict();
export type ReorderSpec = z.infer<typeof ReorderSchema>;

/** Row-field condition shared by nodes that refetch a complete bound collection while work is active. */
export const MediaShelfNodeSchema = z.object({
  type: z.literal("media_shelf"),
  heading: z.string().min(1).max(60).optional(),
  search: z.object({ placeholder: z.string().min(1), fields: z.array(z.string().min(1)).min(1) }).strict().optional(),
  // VIDEO-STUDIO-03 (K5): the heading as a small uppercase tracked eyebrow.
  heading_style: z.enum(["default", "eyebrow"]).optional(),
  bind: BindingSchema,
  /** A long list asks for `page_size` rows at a time and loads the next page as the person nears the end. Each row carries its position in `cursor_field`; the request sends the last one back as `param` (with `limit`). */
  paging: z.object({ param: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40).optional(), cursor_field: z.string().min(1).max(40).optional(), page_size: z.number().int().min(10).max(200).optional() }).strict().optional(),
  poll_while: PollWhileFieldSchema.optional(),
  item_key_field: z.string(),
  item_label_field: z.string(),
  item_subtitle_field: z.string().optional(),
  item_media_field: z.string(),
  item_progress_field: z.string().optional(),
  item_avatar_field: z.string().optional(),
  item_avatar_name_field: z.string().optional(),
  eager_count: z.number().int().min(0).max(40).optional(),
  item_badge_field: z.string().optional(),
  // MEDIA-PARITY-02: `dot` draws the badge field as a small unplayed dot instead of a label; `reorder` adds drag handles and Move buttons.
  item_badge_presentation: z.enum(["label", "dot"]).optional(),
  reorder: ReorderSchema.optional(),
  item_meta_field: z.string().optional(),
  aspect: z.enum(["wide", "square", "poster"]).default("wide"),
  look: z.enum(["default", "backdrop"]).optional(),
  // MEDIA-POLISH-01: the frameless row, the vertical (Up next) list, hiding an empty shelf and the See all link.
  variant: z.enum(["card", "plain", "filmstrip"]).default("card"),
  batch: z.object({ select_label: z.string().optional(), actions: z.array(BatchActionSchema).min(1) }).strict().optional(),
  orientation: z.enum(["horizontal", "vertical"]).default("horizontal"),
  layout: z.enum(["rail", "grid"]).optional(),
  art_shape: z.enum(["default", "circle"]).optional(),
  density: z.enum(["default", "compact"]).optional(),
  item_highlight_field: z.string().optional(),
  item_index_field: z.string().optional(),
  row_actions: z.array(z.object({
    icon: z.string().min(1),
    label: z.string().min(1),
    label_field: z.string().min(1).optional(),
    /** Draw this button only when that row field is truthy (`show_when_field`) or falsy (`hide_when_field`). */
    show_when_field: z.string().min(1).optional(),
    hide_when_field: z.string().min(1).optional(),
    group: z.string().max(40).optional(),
    action: ActionSchema,
  }).strict()).max(8).optional(),
  // PARITY-01: a sort control, filter chips and a pinned row.
  sort: ChoiceControlSchema.optional(),
  chips: ChoiceControlSchema.optional(),
  pinned_field: z.string().min(1).optional(),
  pinned_max: z.number().int().min(1).max(12).optional(),
  pinned_heading: z.string().min(1).max(40).optional(),
  // MUSIC-KIT-01: the modern music look.
  card_radius: z.enum(["default", "tight", "soft"]).optional(),
  press_scale: z.boolean().optional(),
  ranked: z.boolean().optional(),
  lift: z.boolean().optional(),
  /** A hover card and a More info overlay for each tile, drawn from its row (spec/ui/schema.json `media_shelf.info_card`). */
  info_card: z.object({
    play: ActionSchema,
    creator_field: z.string().min(1).optional(),
    meta_field: z.string().min(1).optional(),
    description_field: z.string().min(1).optional(),
    tags_field: z.string().min(1).optional(),
    preview_field: z.string().min(1).optional(),
  }).strict().optional(),
  caption_lines: z.union([z.literal(1), z.literal(2)]).optional(),
  on_play: ActionSchema.optional(),
  play_label: z.string().min(1).max(80).optional(),
  hide_when_empty: z.boolean().default(false),
  see_all: z.object({ label: z.string().min(1).max(40), icon: z.string().optional(), action: ActionSchema }).optional(),
  // VIDEO-UI-05 (K12): day groups, the tile-size slider and the favorite heart (spec/ui/schema.json `media_shelf`).
  group_by_field: z.string().min(1).optional(),
  group_noun: z.object({ one: z.string().min(1).max(24), other: z.string().min(1).max(24) }).strict().optional(),
  size_control: z.boolean().optional(),
  toolbar: z.enum(["inline"]).optional(),
  trailing_action: z.object({ label: z.string().min(1).max(60), icon: z.string().min(1), action: ActionSchema }).strict().optional(),
  trailing_action_max: z.number().int().min(1).max(30).optional(),
  favorite: z.object({ field: z.string().min(1), action: ActionSchema }).strict().optional(),
  // VIDEO-UI-14: a muted loop over the poster (`item_loop_field` is the clip's same-origin path).
  media_loop: z.boolean().optional(),
  item_loop_field: z.string().optional(),
  // ADULT-LOCK-01: rows whose `locked_field` (default "locked") is true collapse into one lock tile; `making_field` (default "making") adds its spinner.
  locked_field: z.string().min(1).optional(),
  making_field: z.string().min(1).optional(),
  select_when_field: z.string().min(1).optional(),
  // K8: what a tile with no art or a slow load shows (spec/ui/schema.json `media_shelf`); `art_seed_field` (default the row id) seeds the generated cover.
  fallback_art: z.enum(["generated", "icon"]).optional(),
  art_seed_field: z.string().min(1).optional(),
  title_position: z.enum(["overlay", "below"]).default("below").optional(),
  loading: z.union([z.boolean(), z.string().regex(/^\$[a-z][a-z0-9_]*$/)]).optional(),
  on_select: ActionSchema.optional(),
  empty_state: EmptyStateNodeSchema.optional(),
});
export type MediaShelfNode = z.infer<typeof MediaShelfNodeSchema>;

export const EpisodeListNodeSchema = z.object({
  type: z.literal("episode_list"), bind: BindingSchema,
  item_key_field: z.string().min(1), item_title_field: z.string().min(1), item_meta_field: z.string().min(1),
  item_summary_field: z.string().min(1), item_media_field: z.string().min(1), item_duration_field: z.string().min(1),
  item_progress_field: z.string().min(1).optional(), item_badge_field: z.string().min(1).optional(),
  /** A row field holding the status marks (played, downloaded, cleaned, favorite): [{ id, icon, label, tone, badge?, busy? }]. `on_mark` maps a mark id to the action a tap runs. */
  item_marks_field: z.string().min(1).optional(), on_mark: z.record(z.string().min(1), ActionSchema).optional(),
  group_field: z.string().min(1).optional(),
  on_select: ActionSchema.optional(), on_play: ActionSchema.optional(),
  menu: z.array(z.object({ label: z.string().min(1), icon: z.string().optional(), action: ActionSchema, condition_field: z.string().min(1).optional() }).strict()).max(8).optional(),
  empty_state: EmptyStateNodeSchema.optional(), density: z.enum(["compact", "roomy"]).default("roomy").optional(),
  locked_field: z.string().min(1).optional(), making_field: z.string().min(1).optional(),
  /** A long list asks for `page_size` rows at a time and loads the next page as the person nears the end. Each row carries its position in `cursor_field`; the request sends the last one back as `param` (with `limit`). */
  paging: z.object({ param: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40).optional(), cursor_field: z.string().min(1).max(40).optional(), page_size: z.number().int().min(10).max(200).optional() }).strict().optional(),
}).strict();
export type EpisodeListNode = z.infer<typeof EpisodeListNodeSchema>;

// MEDIA-PLAYER-01: the Billboard and the Player as nodes (spec/ui/schema.json `billboard`, `player`).
export const BillboardActionSchema = z.object({
  label: z.string().min(1).max(40),
  icon: z.string().optional(),
  action: ActionSchema,
});
export type BillboardActionNode = z.infer<typeof BillboardActionSchema>;

export const BillboardNodeSchema = z.object({
  type: z.literal("billboard"),
  bind: BindingSchema,
  label: z.string().min(1).max(60).optional(),
  size: z.enum(["card", "hero", "banner", "cinema"]).default("card"),
  autoplay: z.boolean().default(true),
  fit: z.enum(["cover", "poster"]).optional(),
  dots: z.enum(["inside", "below"]).optional(),
  loading: z.union([z.boolean(), z.string().regex(/^\$[a-z][a-z0-9_]*$/)]).optional(),
  item_key_field: z.string(),
  item_title_field: z.string(),
  item_subtitle_field: z.string().optional(),
  item_eyebrow_field: z.string().optional(),
  item_art_field: z.string().optional(),
  primary: BillboardActionSchema,
  secondary: z.array(BillboardActionSchema).max(2).optional(),
  hide_when_empty: z.boolean().default(false),
  empty_state: EmptyStateNodeSchema.optional(),
});
export type BillboardNode = z.infer<typeof BillboardNodeSchema>;

export const PLAYER_FIELDS = ["id", "src", "title", "subtitle", "poster", "chapters", "captions", "thumbnails", "position", "completed", "up_next", "description", "facts", "lyrics", "timed_lyrics", "transcript", "type"] as const;

export const PlayerNodeSchema = z.object({
  type: z.literal("player"),
  bind: BindingSchema,
  kind: z.enum(["video", "audio"]).default("video"),
  layout: z.enum(["video", "audio", "mini"]).optional(),
  lyrics_enabled: z.boolean().optional(),
  // MUSIC-KIT-01
  art_spring: z.boolean().optional(),
  lyrics_blur: z.boolean().optional(),
  lyrics_empty_text: z.string().optional(),
  on_lyrics_open: ActionSchema.optional(),
  autoplay_next: z.boolean().default(false),
  fields: z.object(Object.fromEntries(PLAYER_FIELDS.map((f) => [f, z.string().min(1).optional()])) as Record<(typeof PLAYER_FIELDS)[number], z.ZodOptional<z.ZodString>>).strict().optional(),
  on_progress: ActionSchema.optional(),
  on_next: ActionSchema.optional(),
  // MEDIA-POLISH-01: the title block and the actions row under the picture.
  details: z.boolean().default(false),
  // PARITY-01: sleep timer, skip buttons, transcript source and the video gestures.
  sleep_timer: z.boolean().optional(),
  // PODCAST-RATE-01: remembered playback speed.
  rate: z.object({ field: z.string().min(1).optional(), value: z.number().min(0.25).max(4).optional(), on_change: ActionSchema.optional() }).strict().refine((r) => r.field !== undefined || r.value !== undefined || r.on_change !== undefined, "rate needs field, value or on_change").optional(),
  skip: z.object({ back: z.number().min(1).max(120), forward: z.number().min(1).max(120) }).strict().optional(),
  skip_ranges: BindingSchema.optional(),
  skip_bar: BindingSchema.optional(),
  /** The item field holding status marks (see `episode_list.item_marks_field`), drawn in the audio player's tool row. */
  marks_field: z.string().min(1).optional(),
  /** `side`: on wide screens the details (description, chapters, transcript) sit in a column beside the player instead of under it. Default `below`. */
  details_placement: z.enum(["below", "side"]).optional(),
  skip_actions: z.object({
    range_select: ActionSchema.optional(), undo: ActionSchema.optional(), skip_button: ActionSchema.optional(),
    hear_anyway: ActionSchema.optional(), wrong: ActionSchema.optional(), missed: ActionSchema.optional(),
  }).strict().optional(),
  transcript_bind: BindingSchema.optional(),
  // VIDEO-LD-05: saved moments (media-progress marks) as a seekable list under the player.
  marks: z.object({ bind: BindingSchema.optional(), field: z.string().min(1).optional(), heading: z.string().min(1).max(40).optional() }).strict().optional(),
  double_tap_seek: z.boolean().optional(),
  long_press_speed: z.boolean().optional(),
  pip: z.boolean().optional(),
  details_show: z.array(z.enum(["title", "facts", "description", "chapters", "transcript"])).default(["title", "facts", "description", "chapters"]).refine((items) => new Set(items).size === items.length, "details_show items must be unique").optional(),
  actions: z
    .array(
      z.object({
        label: z.string().min(1).max(40),
        icon: z.string().optional(),
        /** Actions naming the same menu share one button with that name; `menu_icon` on any of them draws it. */
        menu: z.string().min(1).max(20).optional(),
        menu_icon: z.string().optional(),
        field: z.string().min(1).optional(),
        on_label: z.string().min(1).max(40).optional(),
        busy_label: z.string().min(1).max(40).optional(),
        /** The button is drawn only while this row field is truthy, so what a person may not do is not offered. */
        when_field: z.string().min(1).optional(),
        action: ActionSchema,
      }),
    )
    .max(14)
    .optional(),
  // The actions row wraps onto more lines instead of scrolling sideways (a narrow column or a phone).
  actions_wrap: z.boolean().optional(),
  /** A playing video moves to picture in picture by itself when the person leaves the app, where the browser allows it. */
  auto_pip: z.boolean().optional(),
  /** The commercial-break card: `until_field` holds the epoch milliseconds the video may start. */
  waiting: z.object({ until_field: z.string().min(1), music_field: z.string().min(1).optional(), on_music: ActionSchema.optional() }).strict().optional(),
  // The channel (publisher) line under the title, with one follow toggle pressed while `action.field` of the item is true.
  channel: z.object({
    name_field: z.string().min(1),
    avatar_field: z.string().min(1).optional(),
    meta_field: z.string().min(1).optional(),
    open: ActionSchema.optional(),
    action: z.object({ label: z.string().min(1).max(40), on_label: z.string().min(1).max(40), field: z.string().min(1), action: ActionSchema }).strict().optional(),
  }).strict().optional(),
  // A picture-quality menu at the end of the actions row: rows `{ label, value }` from `options_field`, the current one named by `value_field`.
  quality: z.object({ options_field: z.string().min(1), value_field: z.string().min(1), action: ActionSchema }).strict().optional(),
  edit: z.object({
    label: z.string().min(1), title: z.string().optional(),
    fields: z.array(z.object({ name: z.string().min(1), label: z.string().min(1), kind: z.enum(["text", "textarea", "cover"]) })).min(1),
    visible_field: z.string().optional(), on_save: z.object({ call: z.object({ target: z.string(), method: z.enum(["POST", "PATCH", "DELETE"]).optional(), args: z.record(z.string(), z.unknown()).optional() }) }), cover_choices_field: z.string().optional(), on_upload: z.object({ call: z.object({ target: z.string(), method: z.enum(["POST", "PATCH", "DELETE"]).optional(), args: z.record(z.string(), z.unknown()).optional() }) }).optional(),
  }).optional(),
  empty_state: EmptyStateNodeSchema.optional(),
});
export type PlayerNode = z.infer<typeof PlayerNodeSchema>;
export type PlayerActionNode = NonNullable<PlayerNode["actions"]>[number];

export const ReaderNodeSchema = z.object({
  type: z.literal("reader"),
  bind: BindingSchema,
  format: z.enum(["epub", "pdf"]).optional(),
  theme: z.enum(["paper", "sepia", "night"]).optional(),
  font_size: z.number().int().min(0).max(6).optional(),
  fields: z.object({
    id: z.string().min(1).optional(), src: z.string().min(1).optional(), title: z.string().min(1).optional(),
    format: z.string().min(1).optional(), locator: z.string().min(1).optional(),
  }).strict().optional(),
  on_locator: ActionSchema.optional(),
  on_close: ActionSchema.optional(),
  empty_state: EmptyStateNodeSchema.optional(),
}).strict();
export type ReaderNode = z.infer<typeof ReaderNodeSchema>;

export const DetailPaneNodeSchema: z.ZodType<DetailPaneNode> = z.lazy(() =>
  z.object({
    type: z.literal("detail_pane"),
    title: z.string(),
    subtitle: z.string().optional(),
    body: z.array(UiNodeSchema).min(1),
  }),
);
export interface DetailPaneNode {
  type: "detail_pane";
  title: string;
  subtitle?: string;
  body: UiNode[];
}

// MEDIA-POLISH-01: two forms, list and detail (an index beside one item) or main and aside (a player with Up next).
export const SplitViewNodeSchema: z.ZodType<SplitViewNode> = z.lazy(() =>
  z.union([
    z.object({
      type: z.literal("split_view"),
      list: z.union([ListNodeSchema, CardGridNodeSchema]),
      detail: DetailPaneNodeSchema,
    }),
    z.object({
      type: z.literal("split_view"),
      main: z.array(UiNodeSchema).min(1),
      aside: z.array(UiNodeSchema).min(1),
      aside_footer: z.array(UiNodeSchema).min(1).max(8).optional(),
      aside_label: z.string().min(1).max(60).optional(),
      aside_sheet: z.literal("phone").optional(),
      aside_side: z.enum(["start", "end"]).optional(),
      aside_width: z.enum(["default", "wide", "control"]).optional(),
      main_surface: z.enum(["page", "stage"]).optional(),
      scroll: z.enum(["page", "panes"]).optional(),
    }),
  ]),
);
export type SplitViewNode =
  | { type: "split_view"; list: ListNode | CardGridNode; detail: DetailPaneNode }
  | { type: "split_view"; main: UiNode[]; aside: UiNode[]; aside_footer?: UiNode[]; aside_label?: string; aside_sheet?: "phone"; aside_side?: "start" | "end"; aside_width?: "default" | "wide" | "control"; main_surface?: "page" | "stage"; scroll?: "page" | "panes" };

export const WidgetCardNodeSchema = z.object({
  type: z.literal("widget_card"),
  bind: BindingSchema,
});
export type WidgetCardNode = z.infer<typeof WidgetCardNodeSchema>;

export const WidgetRowNodeSchema = z.object({
  type: z.literal("widget_row"),
  bind: BindingSchema,
});
export type WidgetRowNode = z.infer<typeof WidgetRowNodeSchema>;

export const WidgetTilesNodeSchema = z.object({
  type: z.literal("widget_tiles"),
  bind: BindingSchema,
});
export type WidgetTilesNode = z.infer<typeof WidgetTilesNodeSchema>;

// APP-KIND-01/02: the two nodes a package app adds. Both bind to a package data call.
export const PackageBindingSchema = BindingSchema.refine((b) => b.source === "package", "a package node binds source package");

/** WEATHER-FIX-01: what a package page says when its data call cannot draw blocks for a stated reason, in the page's
 * own words: the call needs the person to choose something (`needs_place`), the source is unreachable (`down`) or too
 * slow (`timed_out`). Each button is one of: go to a screen of this app (`navigate`), ask the browser for the device
 * location and write it to the page state `locate.state` (`locate`), or ask again (`retry`). */
export const DataStateSchema = z.object({
  icon: z.string().optional(),
  title: z.string().min(1).max(60).optional(),
  text: z.string().min(1).max(300),
  actions: z
    .array(
      z.union([
        z.object({ label: z.string().min(1).max(40), icon: z.string().optional(), navigate: z.object({ to: z.string().min(1) }).strict() }).strict(),
        z.object({ label: z.string().min(1).max(40), icon: z.string().optional(), locate: z.object({ state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40) }).strict() }).strict(),
        z.object({ label: z.string().min(1).max(40), icon: z.string().optional(), retry: z.literal(true) }).strict(),
      ]),
    )
    .max(3)
    .optional(),
}).strict();
export type DataState = z.infer<typeof DataStateSchema>;

export const AnswerBlocksNodeSchema = z.object({
  type: z.literal("answer_blocks"),
  bind: PackageBindingSchema,
  kinds: z.array(z.string()).min(1).optional(),
  filter_state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40).optional(),
  empty_state: EmptyStateNodeSchema.optional(),
  states: z.object({ needs_place: DataStateSchema, down: DataStateSchema, timed_out: DataStateSchema }).partial().strict().optional(),
  actions: z
    .object({
      open: ActionSchema,
      open_channel: ActionSchema,
      save: ActionSchema,
      follow: ActionSchema,
      feedback: ActionSchema,
      summarize: ActionSchema,
      reset_mix: ActionSchema,
      listen: ActionSchema,
      discuss: ActionSchema,
    })
    .partial()
    .strict()
    .optional(),
});
export type AnswerBlocksNode = z.infer<typeof AnswerBlocksNodeSchema>;

export const PickerNodeSchema = z.object({
  type: z.literal("picker"),
  variant: z.enum(["select", "pill"]).optional(),
  state: z.string().min(1),
  label: z.string().min(1),
  placeholder: z.string().optional(),
  bind: PackageBindingSchema.optional(),
  hide_when_empty: z.boolean().optional(),
  item_key_field: z.string().optional(),
  item_label_field: z.string().optional(),
  leading: z
    .array(
      z.object({
        value: z.string().min(1),
        label: z.string().min(1),
        icon: z.string().optional(),
        needs: z.literal("geolocation").optional(),
      }),
    )
    .optional(),
});
export type PickerNode = z.infer<typeof PickerNodeSchema>;

/** NEWS-LOOK-02: a search field that writes page state and fires `submit` with `{q}`; recents are bound rows. */
export const SearchNodeSchema = z.object({
  type: z.literal("search"),
  state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40).optional(),
  label: z.string().min(1).max(40).optional(),
  placeholder: z.string().min(1).max(60).optional(),
  /** Put the cursor in the field when the page opens (a page whose whole job is searching). */
  autofocus: z.boolean().optional(),
  recents: PackageBindingSchema.optional(),
  item_key_field: z.string().optional(),
  item_label_field: z.string().optional(),
  submit: ActionSchema.optional(),
  clear_recents: ActionSchema.optional(),
  // PARITY-01: type chips that write a page-state key; sections below use `condition` on it.
  type_chips: ChoiceControlSchema.optional(),
  // MEDIA-PARITY-02: suggestions under the field while typing, from a package data call that reads `$state.<state>`.
  suggest: z.object({
    bind: PackageBindingSchema,
    item_key_field: z.string().optional(),
    item_label_field: z.string().optional(),
    max: z.number().int().min(1).max(10).optional(),
    min_chars: z.number().int().min(1).max(5).optional(),
  }).strict().optional(),
});
export type SearchNode = z.infer<typeof SearchNodeSchema>;

/** VIDEO-CREATE-01: a prompt box with chips, an optional tier segment and one Make button; `submit` fires once with every chosen value. */
export const PromptBarNodeSchema = z.object({
  type: z.literal("prompt_bar"),
  label: z.string().min(1).max(40),
  allow_empty: z.boolean().optional(),
  placeholder: z.string().min(1).max(120).optional(),
  prompt_state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40).optional(),
  max_length: z.number().int().min(1).max(4000).optional(),
  fields: z.array(z.object({
    state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40),
    label: z.string().min(1).max(40),
    placeholder: z.string().min(1).max(120).optional(),
    max_length: z.number().int().min(1).max(300).optional(),
    kind: z.enum(["text", "number"]).optional(),
    randomize: z.boolean().optional(),
    when: z.object({
      state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40),
      equals: z.union([z.string(), z.number()]),
    }).strict().optional(),
  }).strict()).max(80).optional(),
  chips: z
    .array(
      z.object({
        state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40),
        label: z.string().min(1).max(40),
        options: z
          .array(
            z.object({
              value: z.union([z.string(), z.number()]),
              label: z.string().min(1).max(40),
              media: z.string().min(1).max(200).regex(/^(?!.*\.\.)[A-Za-z0-9_][A-Za-z0-9_./-]*$/).optional(),
              note: z.string().min(1).max(300).optional(),
              icon: z.string().min(1).max(40).optional(),
              badge: z.string().min(1).max(40).optional(),
              meta: z.string().min(1).max(120).optional(),
              status: z.string().min(1).max(40).optional(),
              disabled_reason: z.string().min(1).max(120).optional(),
              category: z.string().min(1).max(40).optional(),
            }),
          )
          .min(1)
          .max(24),
        variant: z.enum(["dropdown", "cards", "tiles", "models"]).optional(),
        default: z.union([z.string(), z.number()]).optional(),
        presentation: z.enum(["inline", "popover"]).optional(),
        group: z.string().min(1).max(24).optional(),
        fold: z.boolean().optional(),
        trigger: z.enum(["default", "banner", "row"]).optional(),
        row_span: z.enum(["full", "half"]).optional(),
        kind: z.enum(["select", "slider"]).optional(),
        min: z.number().optional(), max: z.number().optional(), step: z.number().positive().optional(),
        icon_start: z.string().min(1).max(40).optional(), icon_end: z.string().min(1).max(40).optional(),
        group_summary: z.string().min(1).max(120).optional(),
        options_bind: PackageBindingSchema.optional(),
        footer_action: ActionSchema.optional(),
        popover_size: z.enum(["default", "wide"]).optional(),
        // VIDEO-LORA-09: the Styles chips of the Create page (docs/design/video-loras-2026-11-02.md 6.2).
        locked: z.boolean().optional(),
        enabled_tiers: z.array(z.enum(["standard", "boost", "max"])).min(1).max(3).refine((list) => new Set(list).size === list.length).optional(),
        disabled_reason: z.string().min(1).max(120).optional(),
        quiet_value: z.union([z.string(), z.number()]).optional(),
        align: z.enum(["start", "end"]).optional(),
        icon_only: z.boolean().optional(),
        size: z.enum(["default", "compact"]).optional(),
        /** ONE-COMPOSER: a name from the kit's icon set for the chip's group trigger in the modes composer (the first icon any chip of a group sets). */
        icon: z.string().min(1).max(40).optional(),
        private: z.boolean().optional(),
      }),
    )
    .max(16)
    .optional(),
  mode_selector: z.object({
    state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40),
    label: z.string().min(1).max(40),
    default: z.string().min(1).max(40),
    options: z.array(z.object({ value: z.string().min(1).max(40), label: z.string().min(1).max(40), icon: z.string().min(1).max(40).optional() })).min(2).max(4),
  }).optional(),
  mode_actions: z.record(z.string().min(1).max(40), ActionSchema).optional(),
  references: z
    .array(
      z.object({
        state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40),
        label: z.string().min(1).max(40),
        kind: z.enum(["picture", "character", "place", "prop", "audio", "video"]),
        max: z.number().int().min(1).max(8).default(1),
        placement: z.enum(["row", "in_field", "tile", "grid"]).optional(),
        mention: z.string().min(1).max(40).optional(),
        switch_group: z.array(z.string().min(1).max(40)).length(2).optional(),
        save_action: ActionSchema.optional(),
        hint: z.string().min(1).max(80).optional(),
        /** The plain line shown while this slot cannot be filled yet (the slot and the composer "+" draw disabled with it). */
        disabled_reason: z.string().min(1).max(120).optional(),
      }),
    )
    .max(6)
    .optional(),
  tier: z
    .object({
      presentation: z.enum(["segment", "cards", "dropdown"]).optional(),
      state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40),
      label: z.string().min(1).max(40).optional(),
      // VIDEO-KIT-01 (K2): one plain line under the quality choice.
      facts: z.string().min(1).max(120).optional(),
      default: z.enum(["standard", "boost", "max"]).optional(),
      tiers: z
        .array(
          z.object({
            id: z.enum(["standard", "boost", "max"]),
            label: z.string().min(1).max(24),
            hint: z.string().max(80).optional(),
            // VIDEO-KIT-01 (K2): a short plain time for this level, drawn with the hint.
            time: z.string().min(1).max(80).optional(),
            disabled_reason: z.string().max(120).optional(),
            confirm: z.string().max(200).optional(),
          }),
        )
        .min(1)
        .max(3),
    })
    .optional(),
  submit_label: z.string().min(1).max(24).optional(),
  placement: z.enum(["inline", "panel", "console"]).optional(),
  changed_count_chip: z.string().min(1).max(40).optional(),
  layout: z.enum(["block", "composer", "chat", "panel"]).optional(),
  status: z.object({ state: z.enum(["ready", "loading", "blocked"]), text: z.string().min(1).max(120), remedy_label: z.string().min(1).max(40).optional(), remedy_action: ActionSchema.optional() }).optional(),
  shortcut: z.literal("mod+enter").optional(),
  reset: z.boolean().optional(),
  menu: z.array(z.object({ label: z.string().min(1).max(40), icon: z.string().min(1).max(40).optional(), action: ActionSchema })).max(4).optional(),
  chat_distribution: z.enum(["start_end"]).optional(),
  field_size: z.enum(["default", "large"]).optional(),
  suggestions: z.array(z.object({ label: z.string().min(1).max(40), text: z.string().min(1).max(300) })).max(4).optional(),
  submit_detail: z.object({ state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40), placement: z.enum(["below", "in_button"]).optional(), labels: z.record(z.string(), z.string().min(1).max(80)) }).optional(),
  confirm: z.object({
    when: z.union([
      z.object({ state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40), gte: z.number() }).strict(),
      z.object({ state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40), eq: z.union([z.string(), z.number()]) }).strict(),
      z.array(z.union([
        z.object({ state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40), gte: z.number() }).strict(),
        z.object({ state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40), eq: z.union([z.string(), z.number()]) }).strict(),
      ])).min(1),
    ]),
    title: z.string().min(1).max(120), body: z.string().min(1).max(500),
    start_label: z.string().min(1).max(40).optional(), cancel_label: z.string().min(1).max(40).optional(),
  }).strict().optional(),
  starts: z.enum(["picture", "video"]).optional(),
  /** A plain line that turns the bar's submit off and is shown under it (a coming-soon page). The host's `makingNotice` is not needed. */
  disabled_reason: z.string().min(1).max(160).optional(),
  /** WRITE-IT-01: "Write it for me". The bar posts its words, chips and chosen cast to `target` and puts the written paragraph in the box, marked "Written for you" with Undo and Write another. An empty box writes first and makes nothing. */
  writer: z
    .object({
      target: z.string().regex(/^\/api\/[A-Za-z0-9_\/-]{1,80}$/),
      surface: z.enum(["video", "image", "film"]),
      /** Page-state names the host fills: the length in seconds and the previous film shot's text. */
      seconds_state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40).optional(),
      previous_state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40).optional(),
      /** Reference slots (by state name) whose chosen ids are the cast. */
      cast_states: z.array(z.string().regex(/^[a-z][a-z0-9_]*$/).max(40)).max(6).optional(),
    })
    .strict()
    .optional(),
  /** Structured brief review is opt-in and keeps the legacy writer path when absent. */
  brief: z.object({
    route: z.string().regex(/^\/api\/[A-Za-z0-9_\/-]{1,80}$/),
    apply: z.array(z.string().regex(/^[a-z][a-z0-9_]*$/).max(40)).max(24),
  }).strict().optional(),
  /** STYLES-04: up to `max` removable "suggested style" chips under the prompt, from a bound list of {id, name, kind}. */
  style_suggest: z
    .object({
      rows: PackageBindingSchema,
      style_state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40).optional(),
      character_state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40).optional(),
      max: z.number().int().min(1).max(2).optional(),
    })
    .optional(),
  submit: ActionSchema,
});
export type PromptBarNode = z.infer<typeof PromptBarNodeSchema>;

// MUSIC-KIT-01: the music page blocks (ui/src/primitives/MusicBlocks.tsx) as nodes (spec/ui/schema.json).
export const QuickTilesNodeSchema = z.object({
  type: z.literal("quick_tiles"),
  bind: BindingSchema,
  label: z.string().min(1).max(60),
  item_key_field: z.string(),
  item_label_field: z.string(),
  item_media_field: z.string(),
  max: z.number().int().min(1).max(12).optional(),
  on_select: ActionSchema.optional(),
  on_play: ActionSchema.optional(),
  play_label: z.string().min(1).max(80).optional(),
  hide_when_empty: z.boolean().default(false),
  empty_state: EmptyStateNodeSchema.optional(),
});
export type QuickTilesNode = z.infer<typeof QuickTilesNodeSchema>;

export const TopResultNodeSchema = z.object({
  type: z.literal("top_result"),
  bind: BindingSchema,
  item_label_field: z.string(),
  item_eyebrow_field: z.string().optional(),
  item_subtitle_field: z.string().optional(),
  item_media_field: z.string().optional(),
  art_shape: z.enum(["default", "circle"]).optional(),
  on_select: ActionSchema.optional(),
  on_play: ActionSchema.optional(),
  play_label: z.string().min(1).max(80).optional(),
  hide_when_empty: z.boolean().default(false),
  empty_state: EmptyStateNodeSchema.optional(),
});
export type TopResultNode = z.infer<typeof TopResultNodeSchema>;

export const CategoryTilesNodeSchema = z.object({
  type: z.literal("category_tiles"),
  bind: BindingSchema,
  label: z.string().min(1).max(60),
  item_key_field: z.string(),
  item_label_field: z.string(),
  item_color_field: z.string().optional(),
  item_media_field: z.string().optional(),
  on_select: ActionSchema.optional(),
  hide_when_empty: z.boolean().default(false),
  empty_state: EmptyStateNodeSchema.optional(),
});
export type CategoryTilesNode = z.infer<typeof CategoryTilesNodeSchema>;

export const TrackRowsNodeSchema = z.object({
  type: z.literal("track_rows"),
  bind: BindingSchema,
  label: z.string().min(1).max(60),
  item_key_field: z.string(),
  item_label_field: z.string(),
  item_subtitle_field: z.string().optional(),
  item_number_field: z.string().optional(),
  item_meta_field: z.string().optional(),
  item_group_field: z.string().optional(),
  item_highlight_field: z.string().optional(),
  on_play: ActionSchema,
  play_label: z.string().min(1).max(80).optional(),
  row_actions: z.array(z.object({
    icon: z.string().min(1),
    label: z.string().min(1),
    action: ActionSchema,
  }).strict()).max(3).optional(),
  // MEDIA-PARITY-02: drag handles and Move up / Move down buttons.
  reorder: ReorderSchema.optional(),
  hide_when_empty: z.boolean().default(false),
  empty_state: EmptyStateNodeSchema.optional(),
});
export type TrackRowsNode = z.infer<typeof TrackRowsNodeSchema>;

/** VIDEO-UI-04 (K9, K10): the result feed. Mirrors spec/ui/schema.json `result_feed`; `starts` is the K8 marker. */
const FeedStartsSchema = z.enum(["picture", "video"]);
export const FeedHandlerSchema = z
  .object({
    starts: FeedStartsSchema.optional(),
    navigate: z.object({ to: z.string(), state: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional() }).optional(),
    call: z
      .object({
        target: z.string(),
        method: z.enum(["POST", "PATCH", "DELETE"]).default("POST"),
        args: z.record(z.string(), z.unknown()).optional(),
        fresh_confirm: z.object({ title: z.string().optional(), description: z.string().optional(), action_label: z.string().optional() }).strict().optional(),
        then: z.object({ navigate: z.object({ to: z.string(), state: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional() }) }).optional(),
      })
      .optional(),
    confirm: z.object({ prompt: z.string(), on_confirm: ActionSchema }).optional(),
  })
  .strict()
  .refine((h) => [h.navigate, h.call, h.confirm].filter((v) => v !== undefined).length === 1, "exactly one of navigate, call, confirm");
export type FeedHandler = z.infer<typeof FeedHandlerSchema>;
export const FEED_HANDLER_KEYS = ["stop", "retry", "make_another", "render", "another_still", "edit_words", "favorite"] as const;
export type FeedHandlerKey = (typeof FEED_HANDLER_KEYS)[number];

export const ResultFeedPollWhileSchema = z.object({
  statuses: z.array(z.enum(["queued", "generating"])).min(1),
  record: z.object({ path: z.string().regex(/^[a-z][a-z0-9-]*$/).max(40), params: z.record(z.string(), z.unknown()).optional() }).strict(),
}).strict();

export const ResultFeedNodeSchema = z.object({
  type: z.literal("result_feed"),
  bind: BindingSchema,
  group_noun: z.object({ one: z.string().min(1).max(24), other: z.string().min(1).max(24) }).strict().optional(),
  fields: z
    .object({
      key: z.string().optional(),
      words: z.string(),
      tags: z.string().optional(),
      references: z.string().optional(),
      status: z.string(),
      progress: z.string().optional(),
      phase: z.string().optional(),
      queue_position: z.string().optional(),
      started_at: z.string().optional(),
      error: z.string().optional(),
      poster: z.string().optional(),
      src: z.string().optional(),
      favorite: z.string().optional(),
      created_at: z.string().optional(),
      width: z.string().optional(),
      height: z.string().optional(),
      // VIDEO-KIT-01: one plain line the server writes, drawn in the kit's facts line under the words.
      facts: z.string().optional(),
      chips: z.string().optional(),
      // ADULT-LOCK-01: a row whose `locked` path (default "locked") is true is one lock tile; `making` (default "making") adds its spinner.
      locked: z.string().optional(),
      making: z.string().optional(),
    })
    .strict(),
  filters: z
    .array(
      z.object({
        kind: z.enum(["toggle", "select"]),
        state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40),
        label: z.string().min(1).max(40),
        options: z.array(z.object({ value: z.string(), label: z.string().min(1).max(40) }).strict()).min(2).max(8).optional(),
        group: z.boolean().default(false),
      }).strict(),
    )
    .max(4)
    .optional(),
  handlers: z
    .object({
      stop: FeedHandlerSchema.optional(),
      retry: FeedHandlerSchema.optional(),
      make_another: FeedHandlerSchema.optional(),
      render: FeedHandlerSchema.optional(),
      another_still: FeedHandlerSchema.optional(),
      edit_words: FeedHandlerSchema.optional(),
      favorite: FeedHandlerSchema.optional(),
    })
    .strict()
    .optional(),
  retake_from: z.object({ label: z.string().min(1).max(40), action: ActionSchema, disabled_reason_path: z.string().min(1).optional() }).strict().optional(),
  actions: z
    .array(
      z.object({
        label: z.string().min(1).max(40),
        icon: z.string().optional(),
        group: z.string().min(1).max(40).optional(),
        starts: FeedStartsSchema.optional(),
        when: z.array(z.enum(["draft", "ready", "failed", "cancelled"])).min(1).optional(),
        show_when: z.string().min(1).optional(),
        action: ActionSchema,
      }).strict(),
    )
    .max(24)
    .optional(),
  actions_variant: z.enum(["default", "icons"]).default("default"),
  actions_inline: z.number().int().min(1).max(8).optional(),
  // VIDEO-UI-14: the media-first feed and the one View button for the filters.
  // VIDEO-KIT-01: `stage` draws each finished entry on the kit's MediaStage look; `overlay_actions` floats the row actions on the picture.
  look: z.enum(["default", "media", "stage", "card"]).default("default"),
  active_filters: z.boolean().optional(),
  view_state: z.string().regex(/^[a-z][a-z0-9_]*$/).max(40).optional(),
  overlay_actions: z.boolean().optional(),
  filters_presentation: z.enum(["inline", "popover"]).default("inline"),
  // VIDEO-STUDIO-03 (K5): the day headings and filter labels as a small uppercase tracked eyebrow.
  heading_style: z.enum(["default", "eyebrow"]).optional(),
  poll_while: ResultFeedPollWhileSchema,
  empty_state: EmptyStateNodeSchema.optional(),
});
export type ResultFeedNode = z.infer<typeof ResultFeedNodeSchema>;

/** CLIPS-FEED-01: the vertical clip feed. Mirrors spec/ui/schema.json `clip_feed`; `starts` on `remake` is the K8 marker. */
export const ClipFeedNodeSchema = z.object({
  type: z.literal("clip_feed"),
  bind: BindingSchema,
  item_fields: z.object({
    src: z.string().min(1),
    poster: z.string().min(1),
    title: z.string().min(1),
    subtitle: z.string().min(1).optional(),
    duration_s: z.string().min(1),
    id: z.string().min(1),
    liked: z.string().min(1).optional(),
  }).strict(),
  actions: z.object({ open: FeedHandlerSchema.optional(), like: FeedHandlerSchema.optional(), remake: FeedHandlerSchema.optional(), save: FeedHandlerSchema.optional(), autoplay: FeedHandlerSchema.optional() }).strict().optional(),
  empty_state: EmptyStateNodeSchema,
  start_id: z.string().min(1).optional(),
  on_close: ActionSchema.optional(),
  autoplay: z.boolean().default(true),
  autoplay_field: z.string().min(1).optional(),
  preload_next: z.boolean().default(true),
});
export type ClipFeedNode = z.infer<typeof ClipFeedNodeSchema>;

/** UI-BLOCKS-01: the five blocks of the creation kit's schema half. They mirror spec/ui/schema.json `storyboard_player`, `action_bar`,
 * `proposal_card`, `voice_line` and `media_stage`. Every value of a row is a dotted path (`readField`); a picture, voice or bed
 * field is a path, never an address. `sticky` and `compact` carry no zod default (a recursive node type cannot have one): absent
 * reads as the schema's default (`true` and `false`). */
const StateNameSchema = z.string().regex(/^[a-z][a-z0-9_]*$/).max(40);
const FieldPathSchema = z.string().min(1);
const ButtonLabelSchema = z.string().min(1).max(40);

export const StoryboardPlayerNodeSchema = z.object({
  type: z.literal("storyboard_player"),
  bind: PackageBindingSchema,
  poll_while: PollWhileFieldSchema.optional(),
  item_fields: z
    .object({
      shot_id: FieldPathSchema,
      caption: FieldPathSchema,
      duration_sec: FieldPathSchema,
      still: FieldPathSchema,
      status: FieldPathSchema,
      clip: FieldPathSchema.optional(),
      line_speaker: FieldPathSchema.optional(),
      line_text: FieldPathSchema.optional(),
      line_start_sec: FieldPathSchema.optional(),
      line_audio: FieldPathSchema.optional(),
      line_wave: FieldPathSchema.optional(),
      framing: FieldPathSchema.optional(),
      place: FieldPathSchema.optional(),
      room_sound: FieldPathSchema.optional(),
      changed_by: FieldPathSchema.optional(),
      reading_index: FieldPathSchema.optional(),
      reading_count: FieldPathSchema.optional(),
    })
    .strict()
    .refine(
      (f) => (f.line_speaker === undefined) === (f.line_text === undefined) && (f.line_text !== undefined || (f.line_start_sec === undefined && f.line_audio === undefined && f.line_wave === undefined)),
      "line_speaker and line_text come together, and the other line_* paths need them",
    )
    // reading index and count are supplied as a pair.
    .refine((f) => (f.reading_index === undefined) === (f.reading_count === undefined), "reading_index and reading_count come together"),
  bed: FieldPathSchema.optional(),
  bed_note: FieldPathSchema.optional(),
  note: FieldPathSchema.optional(),
  affected: FieldPathSchema.optional(),
  selected: StateNameSchema.optional(),
  on_select: ActionSchema.optional(),
  loading_text: z.string().min(1).max(120),
  empty_state: EmptyStateNodeSchema,
});
export type StoryboardPlayerNode = z.infer<typeof StoryboardPlayerNodeSchema>;

const ActionBarButtonSchema = z.object({
  label: ButtonLabelSchema,
  action: ActionSchema,
  busy_state: StateNameSchema.optional(),
  busy_label: ButtonLabelSchema.optional(),
  disabled_when: z.string().min(1).optional(),
}).strict();
export const ActionBarNodeSchema = z
  .object({
    type: z.literal("action_bar"),
    bind: PackageBindingSchema.optional(),
    poll_while: PollWhileFieldSchema.optional(),
    primary: ActionBarButtonSchema,
    secondary: ActionBarButtonSchema.optional(),
    estimate: FieldPathSchema.optional(),
    reason: FieldPathSchema.optional(),
    note: FieldPathSchema.optional(),
    sticky: z.boolean().optional(),
  })
  .refine((n) => n.bind !== undefined || (n.estimate === undefined && n.reason === undefined && n.note === undefined), "estimate, reason and note need a bind");
export type ActionBarNode = z.infer<typeof ActionBarNodeSchema>;
export type ActionBarButton = z.infer<typeof ActionBarButtonSchema>;

const ProposalButtonSchema = z.object({ label: ButtonLabelSchema, action: ActionSchema, disabled_when: z.string().min(1).optional() }).strict();
export const ProposalCardNodeSchema = z.object({
  type: z.literal("proposal_card"),
  bind: PackageBindingSchema,
  title: FieldPathSchema,
  description: FieldPathSchema,
  description_state: StateNameSchema.optional(),
  pictures: z.object({
    bind: PackageBindingSchema,
    item_fields: z.object({ src: FieldPathSchema, alt: FieldPathSchema, badge: FieldPathSchema.optional(), caption: FieldPathSchema.optional() }).strict(),
  }).strict(),
  status: FieldPathSchema,
  approve: ProposalButtonSchema,
  change: ProposalButtonSchema,
  discard: ProposalButtonSchema,
  note: FieldPathSchema.optional(),
  error: FieldPathSchema.optional(),
});
export type ProposalCardNode = z.infer<typeof ProposalCardNodeSchema>;
export type ProposalButton = z.infer<typeof ProposalButtonSchema>;

const VoiceLineActionSchema = z.object({ label: ButtonLabelSchema.optional(), action: ActionSchema }).strict();
export const VoiceLineNodeSchema = z.object({
  type: z.literal("voice_line"),
  bind: PackageBindingSchema,
  speaker: FieldPathSchema,
  speaker_picture: FieldPathSchema.optional(),
  text: FieldPathSchema,
  audio: FieldPathSchema.optional(),
  reading_index: FieldPathSchema,
  reading_count: FieldPathSchema,
  wave: FieldPathSchema.optional(),
  status: FieldPathSchema,
  actions: z.object({ say_differently: VoiceLineActionSchema.optional(), use_other_reading: VoiceLineActionSchema.optional() }).strict().optional(),
  error: FieldPathSchema.optional(),
});
export type VoiceLineNode = z.infer<typeof VoiceLineNodeSchema>;

const MediaStageButtonSchema = z.object({ label: ButtonLabelSchema, icon: z.string().optional(), action: ActionSchema, starts: z.enum(["picture", "video"]).optional(), states: z.array(z.enum(["idle", "looping", "paused", "waiting", "error"])).optional() }).strict();
const MediaStageBaseSchema = z.object({
  type: z.literal("media_stage"),
  bind: PackageBindingSchema,
  poll_while: PollWhileFieldSchema.optional(),
  size: z.enum(["hero", "stage"]),
  zoom: z.boolean().optional(),
      chips: FieldPathSchema.optional(),
  pills_variant: z.enum(["default", "icons", "bar"]).optional(),
  status_pill: FieldPathSchema.optional(),
  media: z.object({ still: FieldPathSchema, loop: FieldPathSchema.optional(), position: FieldPathSchema.optional() }).strict(),
  description: FieldPathSchema,
  scrim: z.enum(["soft", "strong"]),
  aspect: z.enum(["wide", "standard", "short"]).optional(),
  state: FieldPathSchema,
  eyebrow: FieldPathSchema.optional(),
  title: FieldPathSchema.optional(),
  subtitle: FieldPathSchema.optional(),
  pills: z.array(MediaStageButtonSchema).max(6).optional(),
  title_pill: FieldPathSchema.optional(),
  progress: FieldPathSchema.optional(),
  compact: z.boolean().optional(),
  hide_when_empty: z.boolean().optional(),
  error_message: FieldPathSchema.optional(),
  waiting_actions: z.array(z.object({ label: z.string().min(1).max(40), icon: z.string().optional(), action: ActionSchema }).strict()).max(2).optional(),
  error_actions: z.array(MediaStageButtonSchema).max(3).optional(),
});
export type MediaStageNode = z.infer<typeof MediaStageBaseSchema> & { children?: UiNode[] };
export type MediaStageButton = z.infer<typeof MediaStageButtonSchema>;
export const MediaStageNodeSchema: z.ZodType<MediaStageNode> = z.lazy(() =>
  MediaStageBaseSchema.extend({ children: z.array(UiNodeSchema).min(1).max(8).optional() }),
);

/** IMG-STUDIO-01: the picture Studio (ImageEditor). Mirrors spec/ui/schema.json `image_editor`. */
export const IMAGE_EDITOR_TOOLS = ["markup", "comment", "remove_background", "erase", "resize", "crop", "adjust", "more"] as const;
const ImageEditorReason = z.string().min(1).max(120);
export const ImageEditorNodeSchema = z.object({
  type: z.literal("image_editor"),
  bind: BindingSchema,
  fields: z
    .object({ key: z.string().optional(), title: z.string().optional(), url: z.string().optional(), width: z.string().optional(), height: z.string().optional(), versions: z.string().optional(), locked: z.string().optional(), empty: z.string().optional() })
    .strict()
    .optional(),
  empty_state: EmptyStateNodeSchema.optional(),
  hide_when_empty: z.boolean().default(false),
  /** `workspace`: tool tiles with one-line descriptions on the right, a version strip under the picture. */
  layout: z.enum(["toolbar", "workspace"]).optional(),
  initial_tool: z.enum(IMAGE_EDITOR_TOOLS).optional(),
  default_tool: z.enum(IMAGE_EDITOR_TOOLS).optional(),
  comment_examples: z.array(z.string()).max(6).optional(),
  tools: z.array(z.enum(IMAGE_EDITOR_TOOLS)).max(8).refine((a) => new Set(a).size === a.length, "tools are unique").optional(),
  tool_reasons: z
    .object({ markup: ImageEditorReason.optional(), comment: ImageEditorReason.optional(), remove_background: ImageEditorReason.optional(), erase: ImageEditorReason.optional(), resize: ImageEditorReason.optional(), crop: ImageEditorReason.optional(), adjust: ImageEditorReason.optional() })
    .strict()
    .optional(),
  compare: z.boolean().default(true),
  comment_brush: z.boolean().default(true),
  /** MAKE-CLEARER-02: false hides the Resize bar's own Upscale 2x and 4x buttons (the host offers Make clearer instead). */
  resize_upscale: z.boolean().default(true),
  operations: z.object({ bind: BindingSchema }).strict().optional(),
  add_picture: z.object({ label: z.string().min(1).max(40).optional(), action: ActionSchema }).strict().optional(),
  actions: z
    .array(z.object({ label: z.string().min(1).max(40), action: ActionSchema.optional(), hand_off: z.enum(["video_create"]).optional() }).strict().refine((a) => (a.action ? 1 : 0) + (a.hand_off ? 1 : 0) === 1, "exactly one of action and hand_off"))
    .max(3)
    .optional(),
  handlers: z
    .object({ run: FeedHandlerSchema.optional(), apply: FeedHandlerSchema.optional(), markup: FeedHandlerSchema.optional(), comment: FeedHandlerSchema.optional(), pick_reference: FeedHandlerSchema.optional() })
    .strict()
    .optional(),
  on_close: ActionSchema.optional(),
});
export type ImageEditorNode = z.infer<typeof ImageEditorNodeSchema>;

/** VIDEO-STUDIO-04 and -05 (K3, K4): the studio (TrackStudio). Mirrors spec/ui/schema.json `studio`. */
export const STUDIO_TOOLS = ["split", "delete", "add_clip", "add_voice", "add_music"] as const;
export const STUDIO_PANELS = ["volume", "fades", "crossfade", "level", "titles"] as const;
export const StudioNodeSchema = z.object({
  type: z.literal("studio"),
  bind: BindingSchema,
  kind: z.enum(["video", "audio"]).default("video"),
  fields: z
    .object({ key: z.string().optional(), title: z.string().optional(), poster: z.string().optional(), lanes: z.string().optional(), locked: z.string().optional() })
    .strict()
    .optional(),
  tools: z.array(z.enum(STUDIO_TOOLS)).max(5).refine((a) => new Set(a).size === a.length, "tools are unique").optional(),
  tool_reasons: z
    .object({ add_clip: z.string().min(1).max(120).optional(), add_voice: z.string().min(1).max(120).optional(), add_music: z.string().min(1).max(120).optional() })
    .strict()
    .optional(),
  panels: z.array(z.enum(STUDIO_PANELS)).max(5).refine((a) => new Set(a).size === a.length, "panels are unique").optional(),
  limits: z
    .object({
      video_pieces: z.number().int().min(1).max(24).optional(),
      audio_pieces: z.number().int().min(1).max(4).optional(),
      film_s: z.number().positive().max(600).optional(),
    })
    .strict()
    .optional(),
  level_steps: z
    .array(
      z.object({
        id: z.string().regex(/^[a-z][a-z_]*$/).max(20),
        label: z.string().min(1).max(20),
        gain_db: z.number().min(-40).max(20),
        clip_gain_db: z.number().min(-40).max(20),
      }).strict(),
    )
    .min(2)
    .max(7)
    .optional(),
  handlers: z.object({ export: FeedHandlerSchema.optional(), export_nle: FeedHandlerSchema.optional(), add: FeedHandlerSchema.optional() }).strict().optional(),
  export_label: z.string().min(1).max(40).optional(),
  export_nle_label: z.string().min(1).max(40).optional(),
  export_placement: z.enum(["top", "auto", "bottom"]).default("top").optional(),
  /** `workspace`: one editor screen (bar, monitor, tool tiles and property tabs on the right, the timeline docked). */
  layout: z.enum(["stack", "workspace"]).optional(),
  /** Workspace bar Back icon. */
  on_back: ActionSchema.optional(),
  export_disabled_reason: z.string().min(1).max(120).optional(),
  make_more: z
    .array(
      z.object({
        label: z.string().min(1).max(40),
        badge: z.string().min(1).max(12).optional(),
        starts: FeedStartsSchema.optional(),
        action: ActionSchema,
      }).strict(),
    )
    .max(3)
    .optional(),
  export_result: z
    .object({
      bind: BindingSchema,
      fields: z
        .object({
          key: z.string().optional(),
          status: z.string(),
          progress: z.string().optional(),
          phase: z.string().optional(),
          queue_position: z.string().optional(),
          started_at: z.string().optional(),
          error: z.string().optional(),
          poster: z.string().optional(),
          src: z.string().optional(),
          words: z.string().optional(),
          locked: z.string().optional(),
          making: z.string().optional(),
        })
        .strict(),
      handlers: z.object({ stop: FeedHandlerSchema.optional(), retry: FeedHandlerSchema.optional() }).strict().optional(),
      actions: z.array(z.object({ label: z.string().min(1).max(40), action: ActionSchema }).strict()).max(3).optional(),
      poll_while: ResultFeedNodeSchema.shape.poll_while,
    })
    .strict()
    .optional(),
});
export type StudioNode = z.infer<typeof StudioNodeSchema>;

export const SectionNodeSchema: z.ZodType<SectionNode> = z.lazy(() =>
  z.object({
    type: z.literal("section"),
    heading: z.string().optional(),
    condition: z.string().optional(),
    children: z.array(UiNodeSchema).min(1),
  }),
);
export interface SectionNode {
  type: "section";
  heading?: string;
  condition?: string;
  children: UiNode[];
}

export const PageNodeSchema: z.ZodType<PageNode> = z.lazy(() =>
  z.object({
    type: z.literal("page"),
    id: z.string().min(1),
    title: z.string().min(1),
    tone: z.enum(["default", "cinema"]).default("default"),
    surface: z.enum(["page", "studio"]).default("page"),
    body: z.array(UiNodeSchema).min(1),
  }),
);
export interface PageNode {
  type: "page";
  id: string;
  title: string;
  /** Deprecated: ignored; every page follows the selected theme. */
  tone?: "default" | "cinema";
  /** VIDEO-STUDIO-02: `studio` draws the body as a rounded pane on the studio token scope. Default `page`. */
  surface?: "page" | "studio";
  body: UiNode[];
}

export const TabsNodeSchema: z.ZodType<TabsNode> = z.lazy(() =>
  z.object({
    type: z.literal("tabs"),
    state: z.string().min(1).optional(),
    tabs: z.array(z.object({ id: z.string().min(1), label: z.string().min(1), body: z.array(UiNodeSchema).min(1) })).min(2),
  }),
);
export interface TabsNode {
  type: "tabs";
  state?: string;
  tabs: Array<{ id: string; label: string; body: UiNode[] }>;
}

export type UiNode =
  | PageNode
  | SectionNode
  | MessageThreadNode
  | SettingsEditorNode
  | FormNode
  | EmptyStateNode
  | ProgressNode
  | JobProgressNode
  | ClipCompareNode
  | CreationHeaderNode
  | ChannelHeaderNode
  | ListNode
  | CardGridNode
  | MediaShelfNode
  | EpisodeListNode
  | BillboardNode
  | PlayerNode
  | ReaderNode
  | DetailPaneNode
  | SplitViewNode
  | WidgetCardNode
  | WidgetRowNode
  | WidgetTilesNode
  | AnswerBlocksNode
  | PickerNode
  | SearchNode
  | PromptBarNode
  | QuickTilesNode
  | TopResultNode
  | CategoryTilesNode
  | TrackRowsNode
  | ResultFeedNode
  | ClipFeedNode
  | StoryboardPlayerNode
  | ActionBarNode
  | ProposalCardNode
  | VoiceLineNode
  | MediaStageNode
  | StudioNode
  | ImageEditorNode
  | TabsNode;

export const UiNodeSchema: z.ZodType<UiNode> = z.lazy(() =>
  z.union([
    PageNodeSchema,
    SectionNodeSchema,
    MessageThreadNodeSchema,
    SettingsEditorNodeSchema,
    FormNodeSchema,
    EmptyStateNodeSchema,
    ProgressNodeSchema,
  JobProgressNodeSchema,
  ClipCompareNodeSchema,
    CreationHeaderNodeSchema,
    ChannelHeaderNodeSchema,
    ListNodeSchema,
    CardGridNodeSchema,
    MediaShelfNodeSchema,
    EpisodeListNodeSchema,
    BillboardNodeSchema,
    PlayerNodeSchema,
    ReaderNodeSchema,
    DetailPaneNodeSchema,
    SplitViewNodeSchema,
    WidgetCardNodeSchema,
    WidgetRowNodeSchema,
    WidgetTilesNodeSchema,
    AnswerBlocksNodeSchema,
    PickerNodeSchema,
    SearchNodeSchema,
    PromptBarNodeSchema,
    QuickTilesNodeSchema,
    TopResultNodeSchema,
    CategoryTilesNodeSchema,
    TrackRowsNodeSchema,
    ResultFeedNodeSchema,
    ClipFeedNodeSchema,
    StoryboardPlayerNodeSchema,
    ActionBarNodeSchema,
    ProposalCardNodeSchema,
    VoiceLineNodeSchema,
    MediaStageNodeSchema,
    StudioNodeSchema,
    ImageEditorNodeSchema,
    TabsNodeSchema,
  ]),
);

/** Every node `type` the schema declares - the catalog.test.ts agreement
 * test walks this list and checks the catalog has a renderer for each. */
export const NODE_TYPES = [
  "page",
  "section",
  "message_thread",
  "settings_editor",
  "form",
  "empty_state",
  "progress",
  "job_progress",
  "clip_compare",
  "creation_header",
  "channel_header",
  "list",
  "card_grid",
  "media_shelf",
  "episode_list",
  "billboard",
  "player",
  "reader",
  "detail_pane",
  "split_view",
  "widget_card",
  "widget_row",
  "widget_tiles",
  "answer_blocks",
  "picker",
  "search",
  "tabs",
  "prompt_bar",
  "quick_tiles",
  "top_result",
  "category_tiles",
  "track_rows",
  "result_feed",
  "clip_feed",
  "storyboard_player",
  "action_bar",
  "proposal_card",
  "voice_line",
  "media_stage",
  "studio",
  "image_editor",
] as const;
