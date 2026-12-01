// STACK-MODELS-PAGE-01. The one interface the shared AI and models page talks through. It never calls `fetch`: a host writes a thin adapter
// (the Stack admin page over `/stack/v1/*` with its session cookie and CSRF header; Home over its own `/api/ai/*`, which forwards each call
// to the Stack unchanged) and hands it to `StackModelsPage`. Every method maps to one Stack route, so an adapter holds no logic. Shapes come
// from `@maipai/spec` (`stack/ts/stack-choices`); types only, so a host does not have to ship Zod to render the page.
import type {
  StackChoiceCategory, StackChoiceCategoryId, StackChoiceLevel, StackChoiceOptions, StackChoiceOrderRequest, StackChoiceOrderResult, StackChoicePickRequest, StackChoicePickResult,
  StackChoicesAddModelRequest, StackChoicesAddModelResult, StackChoicesRecommendedResult, StackChoicesRemoveRequest, StackChoicesRemoveResult, StackChoicesUnused, StackChoicesView,
} from "@maipai/spec/stack/ts/stack-choices";
import type { StackFitSolver } from "@maipai/spec/stack/ts/stack-fit-solver";
import type { StackActivity } from "@maipai/spec/stack/ts/stack-activity";

export type { StackChoiceCategory, StackChoicesView };
export type StackLevel = StackChoiceLevel;
export type StackCategoryId = StackChoiceCategoryId;
export type StackCandidate = StackChoiceCategory["candidates"][number];
export type StackLevelRow = StackChoiceCategory["tiers"][number];
export type StackProfileAssignment = StackChoiceCategory["profiles"][number];
export type StackPickBody = StackChoicePickRequest;
export type StackPickResult = StackChoicePickResult;
export type StackOrderBody = StackChoiceOrderRequest;
export type StackOrderResult = StackChoiceOrderResult;
export type StackRecommendedResult = StackChoicesRecommendedResult;
export type StackUnused = StackChoicesUnused;
export type StackRemoveBody = StackChoicesRemoveRequest;
export type StackRemoveResult = StackChoicesRemoveResult;
export type StackAddModelBody = StackChoicesAddModelRequest;
export type StackAddModelResult = StackChoicesAddModelResult;
export type StackOptions = StackChoiceOptions;
export type StackFitView = StackFitSolver;
/** One feature's "Run on" state, as the fit solver preview lists it. */
export type StackRunOn = NonNullable<StackFitSolver["run_on"]>[number];
/** `PUT /stack/v1/roles/{role}/run-on` answer: the choice stored, why it is not met right now (null when it is), and the fresh preview. */
export interface StackRunOnResult { ok: true; run_on: string; unmet: StackRunOn["unmet"]; plan: StackFitView }

/** What a host adapter throws: the Stack's own plain sentence (`message`) and its stable code (`unknown_model`, `does_not_fit`, ...). The page shows `message` as it is. */
export class StackClientError extends Error {
  readonly code: string | null;
  constructor(message: string, code: string | null = null) {
    super(message);
    this.name = "StackClientError";
    this.code = code;
  }
}

export interface StackInstallStarted { job: string | null; part: string; already_installed?: true; joined?: boolean }
export interface StackRemoved { part: string; freed_bytes: number; removed: boolean }

export interface StackDrive { id: string; label: string; root_path: string; connected: boolean; free_bytes: number; total_bytes: number; removable: boolean }
export interface StackDriveFeatureLocation { id: string; label: string; connected: boolean }
export interface StackDriveFeature { feature_id: string; label: string; bytes: number; drive_ids: string[]; drives: StackDriveFeatureLocation[] }
export interface StackDriveMovePlan { model_ids: string[]; bytes: number; started: boolean }
export type StackDriveMoveState = "planned" | "copying" | "verifying" | "switching" | "cleaning" | "done" | "failed";
export interface StackDriveMove { id: string; model_id: string; feature_id: string | null; from_disk: string; to_disk: string; state: StackDriveMoveState; bytes_done: number; bytes_total: number; error: string | null; updated_at: string }
export interface StackDrivesClient {
  list(): Promise<{ disks: StackDrive[] }>;
  features(): Promise<{ features: StackDriveFeature[] }>;
  plan(featureId: string, toDiskId: string): Promise<StackDriveMovePlan>;
  move(featureId: string, toDiskId: string): Promise<StackDriveMovePlan>;
  moves(): Promise<{ moves: StackDriveMove[] }>;
  cancel(): Promise<{ cancelled: boolean }>;
  /** `POST /stack/v1/disks`: tell the Stack about a folder on another drive that may hold models. */
  add(body: { label: string; root_path: string; removable: boolean }): Promise<StackDrive>;
  /** `DELETE /stack/v1/disks/{id}`: forget a drive (refused while models are on it; no file is touched). */
  remove(id: string): Promise<{ ok: true }>;
}

/** One model licence the Stack can install: its plain name, where to read it, and the points the household has to weigh (`summary`, short sentences). */
export interface StackLicence { id: string; name: string; url: string; summary: readonly string[] }
/** `GET /stack/v1/licences`: whether the household has accepted the model licences, and what they cover. One acceptance covers every model. */
export interface StackLicences { terms_version: string; accepted: boolean; accepted_at: string | null; by: string | null; licences: readonly StackLicence[] }
export interface StackLicencesClient {
  /** `GET /stack/v1/licences`. Starts no work. */
  read(): Promise<StackLicences>;
  /** `POST /stack/v1/licences`: record that the person reading has accepted every licence shown. */
  accept(): Promise<StackLicences>;
}

/** One run of the Stack's own installer: an update or a go-back. `rolled_back` means the new build did not answer and the old one is running again. */
export type StackSelfUpdateRunState = "idle" | "running" | "updated" | "rolled_back" | "failed";
export interface StackSelfUpdateRun { state: StackSelfUpdateRunState; action: "update" | "rollback" | null; from: string | null; to: string | null; started_at: string | null; message: string | null }
/** `GET /stack/v1/self-update`: the Stack's own version. `managed` is false for a Stack that was not installed by its own installer (it cannot update itself; `managed_reason` says so). */
export interface StackSelfUpdate {
  managed: boolean; managed_reason: string | null; checks_enabled: boolean;
  installed: string; available: string | null; available_since: string | null; last_checked: string | null; previous: string | null; run: StackSelfUpdateRun;
}
export interface StackSelfUpdateClient {
  /** `GET /stack/v1/self-update`. Starts no work and sends nothing. */
  read(): Promise<StackSelfUpdate>;
  /** `POST /stack/v1/self-update/check`. Without `force` a check made in the last 12 hours is not repeated. Does nothing when update checks are off. */
  check(force?: boolean): Promise<StackSelfUpdate>;
  /** `POST /stack/v1/self-update/apply`: update to the release the last check found. The Stack restarts. */
  apply(tag: string): Promise<StackSelfUpdate>;
  /** `POST /stack/v1/self-update/rollback`: go back to the build kept before the last update. */
  rollback(): Promise<StackSelfUpdate>;
}

/** NEEDS-ATTENTION-01: one open problem or note from the Stack's health list (`GET /stack/v1/health`). `info` is good to know and never counted as a problem. */
export type StackHealthSeverity = "critical" | "error" | "warning" | "info";
export interface StackHealthItem {
  code: string; severity: StackHealthSeverity; title: string; text: string; cause: string; since: string; snoozable?: boolean;
  /** The one fix: a Stack action, or `open_screen` with the id of a Stack screen (`spec/stack/screens.json`). */
  fix?: { label: string; action: string; screen?: string };
}
export interface StackHealthClient {
  /** `GET /stack/v1/health`: every open item. Changes nothing. */
  read(): Promise<readonly StackHealthItem[]>;
  /** `POST /stack/v1/health/{code}/fix`: run the item's one fix. The result is the Stack's own sentence. */
  fix(code: string): Promise<{ ok: boolean; result: string }>;
  /** `POST /stack/v1/health/{code}/snooze`: hide a snoozable item for a day. */
  snooze(code: string): Promise<void>;
}

export type StackLoraMedia = "picture" | "video";
export type StackLoraSite = "huggingface" | "civitai";
export type StackLoraClass = "all-ages" | "adult-only";
export type StackLoraStatus = "ready" | "drive_missing" | "installing" | "failed";
/** One style (LoRA) in the Stack's one library: `GET /stack/v1/loras`. */
export interface StackLora {
  id: string; media: StackLoraMedia; name: string; base_model: string; classification: StackLoraClass; sha256: string; bytes: number; strength_default: number; trigger_words: string[]; licence: string; source_url: string | null; added_by: string | null; added_at: string;
  /** The drive holding the file; null is the Stack's own data directory. */
  disk_id: string | null; disk_label: string; status: StackLoraStatus; status_note: string | null; removed_at: string | null; trash_until: string | null; preview: string | null; home?: Record<string, unknown> | null;
}
/** What a host sends in place of an adult-only style the person may not see: no name, no id, no count. The page shows one quiet locked tile for it. */
export interface StackLoraLocked { locked: true }
export interface StackLoraSource { site: StackLoraSite; label: string; has_key: boolean }
export interface StackLoraHit { site: StackLoraSite; remote_id: string; name: string; base_model: string | null; downloads: number; install_url: string; file_name: string | null; bytes: number | null; audience_hint: StackLoraClass; licence: string | null; page_url: string }
export interface StackLoraPatch { name?: string; classification?: StackLoraClass; strength_default?: number; trigger_words?: string[]; source_url?: string | null; /** Home's fresh single-use adult-lock ticket; only a change from adult-only to all-ages needs one. */ ticket?: string }
export interface StackLoraInstallBody { media: StackLoraMedia; source: StackLoraSite; url: string; name: string; licence?: string; audience?: StackLoraClass; strength_default?: number; trigger_words?: string[]; disk_id?: string | null; sha256?: string; source_url?: string; base_model?: string | null }
/** The part of a Stack job the page shows (`GET /stack/v1/jobs/{id}`). */
export interface StackLoraJob { id: string; state: "queued" | "running" | "waiting_for_you" | "paused" | "stalled" | "done" | "failed" | "cancelled"; percent: number; status: string; reason: string | null }
/** One hosted browser session as the Browser page shows it (`GET /stack/v1/browser/sessions`). Page text never travels in this shape. */
export interface StackBrowserSession { id: string; state: "ready" | "waiting_for_you" | "closed"; controller: "agent" | "person"; confirm: "none" | "all-actions"; resting_hosts: string[]; address: string; /** Why the Stack is waiting for a person, in the Stack's own words (a newer Stack sends it). */ reason?: string | null; /** The one action waiting for a person, as plain words (never page text). */ held: { action: string; ref: string | null } | null; /** The connection it was started on: a route name, `direct`, or null when the Stack's rules chose (a newer Stack sends it). */ egress?: string | null; /** Whether downloads are kept, and the saved sign-in this session uses (a newer Stack sends them). */ downloads?: boolean; profile?: string | null }
/** The connections a session can start on, and the one the Stack's rules pick when none is named. `direct` is always a choice and is not listed. */
export interface StackBrowserConnections { default: { route: string; state: string }; routes: Array<{ name: string; exit_hint: string; state: string; paused: boolean }> }
/** What the viewer's socket tells the page. Pictures are JPEG bytes, shown as they arrive. */
export type StackBrowserStreamEvent =
  /** `title`, `loading`, `can_back`, `can_forward` and `error` come from a newer Stack; an older one sends only controller and address. `error` is the sentence for an address that would not open. */
  | { t: "state"; controller: "agent" | "person"; address: string; title?: string; loading?: boolean; can_back?: boolean; can_forward?: boolean; error?: string | null }
  /** Sound (BROWSER-14, a newer Stack): `state` answers a switch; `sound` is one 20 ms Opus packet with the Stack's capture time in ms. Clients build these with `decodeBrowserStreamMessage`. */
  | { t: "audio"; state: "on" | "off" | "unavailable" }
  | { t: "sound"; at: number; packet: Uint8Array }
  /** Video (BROWSER-16, BROWSER-19): `state` is `on` when the capture runs, `restart` when it began again at another size (the decoder starts fresh), `unavailable` with a `reason` when it ended for good; `video_frame` is one H.264 access unit. */
  | { t: "video"; state: "on" | "off" | "unavailable" | "restart"; reason?: string }
  | { t: "video_frame"; key: boolean; seq: number; at: number; data: Uint8Array }
  /** The answer to a `copy` or `cut` the person sent: the page's selection (empty when nothing was selected), with the id the page sent. Goes to the sender only and is never stored or logged. */
  | { t: "clip"; id: number; text: string };
/** What a person's pointer and keys send back, in page pixels. */
export type StackBrowserInput =
  | { t: "pointer"; type: "move" | "down" | "up" | "wheel"; x: number; y: number; button?: "left" | "right" | "middle"; dy?: number }
  /** `mods` is the held modifiers as bits: alt 1, ctrl 2, meta 4, shift 8. */
  | { t: "key"; type: "down" | "up" | "char"; key: string; text?: string; mods?: number }
  /** A person types an address or a search: a site gets https, other text is searched, and only while the person holds control. */
  | { t: "nav"; url: string }
  /** The toolbar, and the pane's size in CSS pixels so the page window matches it (a sharp, unstretched picture). */
  | { t: "back" | "forward" | "reload" | "stop" }
  | { t: "resize"; width: number; height: number; scale?: number }
  /** Sound on or off for this viewer. The Stack captures audio only while it is on. */
  | { t: "audio"; on: boolean }
  /** H.264 video instead of JPEG pictures, for a viewer that can decode it; and a request for a new key frame after lost frames. */
  | { t: "video"; on: boolean }
  | { t: "keyframe" }
  /** The clipboard bridge (only while the person holds control): paste puts the person's text into the focused field in one insertion (at most 16,000 characters); copy and cut ask for the page's selection and are answered by a `clip` event with the same id. */
  | { t: "paste"; text: string }
  | { t: "copy" | "cut"; id: number };
export interface StackBrowserStream { send(input: StackBrowserInput): void; close(): void }
/** A saved sign-in (`GET /stack/v1/browser/sessions/profiles`): a name and a size, never the state itself. */
/** One address offered while typing: a page this browser (its saved sign-in, or this session) visited, or a common site. */
export interface StackBrowserSuggestion { address: string; title?: string; kind: "visited" | "site" }
export interface StackBrowserProfile { name: string; bytes: number; updated_at: string; in_use: boolean }
/** One file in a session's download quarantine. The Stack never opens it; `untrusted_content.name` is the name the site suggested. */
export interface StackBrowserDownload { id: string; state: "downloading" | "ready" | "refused" | "failed"; bytes: number; sha256: string | null; reason: string | null; untrusted_content: { name: string } }
/**
 * What the hosted browser page saw in the last few seconds, numbers and short words only (never an address, a title or page content), so a choppy
 * picture can be traced to the stage that loses time. Sent every 5 s while a session is open; a host that keeps no such record leaves `report` out.
 */
export interface StackBrowserTelemetry {
  mode: "video" | "jpeg";
  /** Pictures shown a second, and how many arrived in the interval. */
  fps: number; arrived: number;
  gapP95Ms: number; gapMaxMs: number;
  /** How late pictures were drawn against their due time (negative is early). */
  lateP95Ms: number; lateMaxMs: number;
  dropped: number; lost: number; keyAsks: number;
  /** Mean cost of drawing one picture to the canvas, ms. */
  drawMeanMs: number;
  /** Gap between pictures put on the canvas (p95 and largest, ms) and the playout delay the jitter buffer holds (ms). */
  paintGapP95Ms?: number; paintGapMaxMs?: number; delayMs?: number;
  /** Decoder state: frames waiting to be decoded, the codec, and whether it was configured for hardware decoding. */
  decoderQueue: number; codec: string; hardwareHint: boolean;
  visible: boolean; devicePixelRatio: number;
  canvasWidth: number; canvasHeight: number; paneWidth: number; paneHeight: number;
  sound: "on" | "off";
  connection: string; downlinkMbps: number; rttMs: number;
}

export interface StackBrowserClient {
  /** Where the page's numbers go (see `StackBrowserTelemetry`). Fire and forget; a failure is ignored. */
  report?(sample: StackBrowserTelemetry): void;
  /** `GET /stack/v1/browser/sessions`. */
  list(): Promise<{ sessions: StackBrowserSession[] }>;
  /** `POST /stack/v1/browser/sessions` with `driver: "person"`. Refused with the Stack's own sentence when the browser is off or the limit is reached. */
  /** `GET` the connections (routes and the default). A host that cannot list them leaves this out and the page shows no connection button. */
  connections?(): Promise<StackBrowserConnections>;
  create(body: { id: string; egress?: string; allow_hosts?: string[]; deny_hosts?: string[]; downloads?: boolean; profile?: string }): Promise<StackBrowserSession>;
  /** `GET /stack/v1/browser/sessions/{id}/suggest?q=`: addresses that complete what is typed (visited pages first, then common sites). `id` is null on a blank new tab with no session yet: `GET .../sessions/suggest?q=&profile=`: the named saved sign-in's visited pages, then common sites. A host without it shows a plain address bar. */
  suggest?(id: string | null, text: string, profile?: string): Promise<{ suggestions: StackBrowserSuggestion[] }>;
  /** Saved sign-ins and forgetting one. A host that has no profiles leaves these out and the page shows no sign-in field. */
  profiles?(): Promise<{ profiles: StackBrowserProfile[] }>;
  deleteProfile?(name: string): Promise<void>;
  /** The session's download quarantine, and copying one file out (only while a person holds control). A host without them shows no downloads. */
  downloads?(id: string): Promise<{ cap_bytes: number; files: StackBrowserDownload[] }>;
  saveDownload?(id: string, downloadId: string): Promise<{ name: string; blob: Blob }>;
  /** `POST /stack/v1/browser/sessions/{id}/handoff`: a person takes control (the agent is locked out until `resume`). */
  handoff(id: string, reason: string): Promise<StackBrowserSession>;
  /** `POST /stack/v1/browser/sessions/{id}/resume`: control goes back to the agent. */
  resume(id: string): Promise<StackBrowserSession>;
  /** `POST /stack/v1/browser/sessions/{id}/approve` and `/refuse`: the one held action. */
  answerHeld(id: string, approve: boolean): Promise<void>;
  /** `DELETE /stack/v1/browser/sessions/{id}`. */
  close(id: string): Promise<void>;
  /** The viewer socket. The host builds the address (the Stack's own, or Home's relay) and adds its own credentials. */
  /** `onClose` gets the socket's close code and reason (the Home relay sends a plain sentence as the reason; empty when the connection simply dropped). */
  openStream(id: string, onEvent: (event: StackBrowserStreamEvent) => void, onClose: (why?: { code: number; reason: string }) => void): StackBrowserStream;
}
export interface StackLorasClient {
  /** `GET /stack/v1/loras`; `removed: true` lists the trash. A host that redacts may put one `{ locked: true }` tile in the list. */
  list(options?: { removed?: boolean }): Promise<{ loras: Array<StackLora | StackLoraLocked>; trash_days: number }>;
  /** `PATCH /stack/v1/loras/{id}`. */
  patch(id: string, body: StackLoraPatch): Promise<StackLora>;
  /** `DELETE /stack/v1/loras/{id}`: to the trash; `purge: true` deletes for good. */
  remove(id: string, purge?: boolean): Promise<{ ok: true; purged: boolean }>;
  /** `POST /stack/v1/loras/{id}/restore`. */
  restore(id: string): Promise<StackLora>;
  /** `POST /stack/v1/loras/{id}/move`: starts a `lora.move` job. */
  move(id: string, diskId: string): Promise<{ job: string }>;
  /** `POST /stack/v1/loras/install`: starts an install job. Refused with the Stack's own sentence (code `licence_not_accepted`) until the licences are accepted. */
  install(body: StackLoraInstallBody): Promise<{ job: string }>;
  /** `GET /stack/v1/loras/sources`: the two sites and whether a key is saved (never the key). */
  sources(): Promise<{ sources: StackLoraSource[] }>;
  /** `PUT /stack/v1/loras/sources/{site}/key`; `null` removes the key. */
  setKey(site: StackLoraSite, key: string | null): Promise<{ sources: StackLoraSource[] }>;
  /** `GET /stack/v1/loras/sources/{site}/search`. */
  search(site: StackLoraSite, query: string): Promise<{ hits: StackLoraHit[] }>;
  /** `GET /stack/v1/jobs/{id}`. Optional: without it the page shows "Working" and re-reads the list. */
  job?(id: string): Promise<StackLoraJob>;
  /** The address of a style's preview picture (`GET /stack/v1/loras/{id}/preview`), or null. Optional: without it the page shows an icon. */
  previewUrl?(id: string): string | null;
}

/** CONN-UI-01. One proxy route as `GET /stack/v1/egress/routes` sends it. The login is never returned, only `has_login`. */
export interface StackEgressRoute { id: string; name: string; kind: "http"; url: string; has_login: boolean; exit_hint: string; paused: boolean; status_url: string | null; has_status_key: boolean; state: string; state_since: string | null }
export type StackEgressMatch = { kind: "default" } | { kind: "purpose"; purpose: string } | { kind: "host"; pattern: string };
export interface StackEgressRule { match: StackEgressMatch; route: string; strict: boolean }
export interface StackEgressPurpose { id: string; label: string; routable: boolean }
export interface StackEgressCheck { id: string; label: string; ok: boolean; warning?: string; message: string; ms?: number }
export interface StackEgressRouteBody { name: string; url: string; exit_hint?: string; status_url?: string | null; /** Omit to keep a saved login. */ login?: { username: string; password: string } | null }
/** The routes, rules and dry run of `StackNetworkRoutes`. Every method is one `/stack/v1/egress/*` call. */
export interface StackEgressClient {
  routes(): Promise<{ routes: StackEgressRoute[] }>;
  rules(): Promise<{ rules: StackEgressRule[] }>;
  purposes(): Promise<{ purposes: StackEgressPurpose[] }>;
  createRoute(body: StackEgressRouteBody): Promise<StackEgressRoute>;
  updateRoute(id: string, body: Partial<StackEgressRouteBody>): Promise<StackEgressRoute>;
  deleteRoute(id: string): Promise<{ ok: true }>;
  pauseRoute(id: string): Promise<StackEgressRoute>;
  resumeRoute(id: string): Promise<StackEgressRoute>;
  testRoute(id: string): Promise<{ route: string; checks: StackEgressCheck[] }>;
  putRule(body: StackEgressRule): Promise<{ rule: StackEgressRule }>;
  /** `match` is `default`, `purpose:<id>` or `host:<pattern>`. */
  deleteRule(match: string): Promise<{ rules: StackEgressRule[] }>;
  /** A dry run: which route a call would use. Sends nothing. */
  resolve(query: { purpose: string; egress?: string; host?: string }): Promise<{ route: string; rule: "call" | "host" | "purpose" | "default"; state: string }>;
}

/** CONN-UI-02. One record of `GET /stack/v1/connections`: a paired Home or a custom MCP server. A secret is never returned. */
export interface StackConnectionRecord {
  id: string; kind: "home" | "mcp"; name: string; reach: "this_computer" | "home_network" | "tailscale" | "command" | "url";
  state: "connected" | "not_seen_lately" | "paused" | "not_tested"; last_seen_at?: string | null; last_used_at?: string | null; paired_at?: string | null; key_fingerprint?: string | null;
  endpoint?: { type: "command"; command: string; args?: string[] } | { type: "url"; url: string }; tools?: Array<{ name: string; description?: string }>;
}
export interface StackConnectionsClient {
  list(): Promise<{ connections: StackConnectionRecord[] }>;
  addMcp(body: { name: string; endpoint: NonNullable<StackConnectionRecord["endpoint"]> }): Promise<StackConnectionRecord>;
  pause(id: string): Promise<StackConnectionRecord>;
  resume(id: string): Promise<StackConnectionRecord>;
  remove(id: string): Promise<{ ok: true }>;
  /** Says plainly when testing is not available yet. */
  test(id: string): Promise<{ ok: boolean; available: boolean; message: string }>;
}

/** NOTIFY-01. The Stack's operator notifications (`/stack/v1/notify/*`, `/stack/v1/notifications/catalog`). Secrets are only ever sent, never returned: a notifier says `secret_set`. */
export type StackNotifierKindName = "bell" | "telegram" | "ntfy" | "webhook" | "email";
export interface StackNotifierRecord {
  id: string; kind: StackNotifierKindName; name: string; enabled: boolean; state: "active" | "paused" | "failing" | "not_tested";
  short_messages: boolean; route: string | null; events: string[] | null; config: Record<string, string | number>; secret_set: boolean;
  last_used_at: string | null; last_error: string | null; created_at: string;
}
export interface StackNotificationEvent { id: string; group: string; level: "immediate" | "time_sensitive" | "passive"; template: string; default_on: boolean; enabled: boolean }
export interface StackNotificationLogRow { id: string; at: string; entry_id: string; key: string; notifier: string; result: "sent" | "failed" | "held" | "skipped"; attempts: number; error_code: string | null }
export interface StackNotificationInboxRow { id: string; at: string; entry_id: string; key: string; level: "immediate" | "time_sensitive" | "passive"; title: string; text: string; read: boolean; resolved: boolean }
export interface StackNotificationsClient {
  notifiers(): Promise<{ notifiers: StackNotifierRecord[] }>;
  add(body: { kind: Exclude<StackNotifierKindName, "bell">; name: string; config: Record<string, string | number>; secret?: string; short_messages?: boolean }): Promise<StackNotifierRecord>;
  pause(id: string): Promise<StackNotifierRecord>;
  resume(id: string): Promise<StackNotifierRecord>;
  remove(id: string): Promise<{ ok: true }>;
  /** Sends one test message. `why` says what went wrong and the fix. */
  test(id: string): Promise<{ ok: boolean; why: string }>;
  /** The catalog with each event's switch (`stack.notify.event.<id>`). */
  events(): Promise<{ events: StackNotificationEvent[] }>;
  setEvent(id: string, enabled: boolean): Promise<{ ok: true }>;
  /** The sent log. No message body is kept. A host that is not the Stack's admin leaves this out and the tab is hidden. */
  log?(): Promise<{ entries: StackNotificationLogRow[] }>;
  /** The bell inbox. Left out in Home mode. */
  inbox?(): Promise<{ items: StackNotificationInboxRow[]; unread: number }>;
  markRead?(id: string): Promise<{ ok: true }>;
}

/** The admin account. Only the Stack's own admin page has one; Home's adapter leaves it out and the page then says so. */
export interface StackAccountClient {
  /** `POST /stack/v1/admin/password`. The Stack ends every other sign-in. Refusals are `StackClientError` with the Stack's own sentence (`wrong_password`, `password_too_short`). */
  changePassword(current: string, next: string): Promise<{ ok: true }>;
}


/** OS-UPDATES-01: the computer's pending operating system updates (`/stack/v1/os-updates`). */
export interface StackOsUpdateItem { name: string; from: string | null; to: string; security: boolean }
export interface StackOsUpdates {
  supported: boolean; reason: string | null; provider: string | null; checked: boolean; checked_at: string | null; list_refreshed_at: string | null;
  pending: readonly StackOsUpdateItem[]; security_count: number; reboot_required: boolean; reboot_reasons: readonly string[];
  can_apply: boolean; apply_blocked: string | null; apply_setting: string; reboot_allowed: boolean;
  run: { state: "idle" | "running" | "done" | "failed"; action: "check" | "apply" | null; started_at: string | null; finished_at: string | null; message: string | null };
}
export interface StackOsUpdatesClient {
  /** `GET /stack/v1/os-updates`: a local read; sends nothing. */
  read(): Promise<StackOsUpdates>;
  /** `POST /stack/v1/os-updates/check`: refresh the list from the network (the package manager's mirrors, or Apple). Installs nothing. */
  check(): Promise<StackOsUpdates>;
  /** `POST /stack/v1/os-updates/apply`: install the pending updates in the background. Never restarts the computer. */
  apply(): Promise<StackOsUpdates>;
  /** Optional: restart the computer (`POST /stack/v1/admin/host/reboot`). Offered only when the Stack allows it. */
  reboot?(): Promise<void>;
}

/** HW-CARE-01: this computer's temperatures, fans and bounded controls (`/stack/v1/care`). Every provider on the Stack side fills the same three lists. */
export interface StackCareDevice { id: string; kind: "computer" | "cpu" | "gpu" | "fan" | "disk" | "network" | "other"; name: string; detail: string | null; parent_id: string | null; external: boolean; provider: string }
export interface StackCareSensor { id: string; device_id: string; kind: "temperature" | "fan_speed" | "power" | "load" | "state"; label: string; unit: string; value: number | null; warn_at: number | null; critical_at: number | null }
export interface StackCareControl {
  id: string; device_id: string; label: string; help: string; kind: "choice" | "number"; options: readonly { value: string; label: string }[];
  min: number | null; max: number | null; step: number | null; unit: string | null; value: string | number | null; automatic: string | number | null;
  writable: boolean; reason: string | null; held: { since: string; expires_at: string } | null;
}
export interface StackCareAlert { sensor_id: string; device_id: string; level: "warning" | "critical"; message: string; value: number; limit: number }
export interface StackCare {
  machine: { kind: "laptop" | "desktop" | "server" | "mac" | "unknown"; name: string; egpu: boolean; summary: string };
  sampled_at: string | null; now: string;
  management: { allowed: boolean; setting: string; lease_minutes: number; helper_installed: boolean };
  devices: readonly StackCareDevice[]; sensors: readonly StackCareSensor[]; controls: readonly StackCareControl[]; alerts: readonly StackCareAlert[];
  /** Providers that found nothing on this computer, each with the reason in plain words (what can be monitored or managed here and what cannot). */
  unavailable: readonly { provider: string; reason: string }[];
}
export interface StackCareClient {
  /** `GET /stack/v1/care`. Readings at most 10 seconds old; changes nothing. */
  read(): Promise<StackCare>;
  /** `GET /stack/v1/care/history`: one sensor's readings, oldest first. */
  history(sensor: string, minutes?: number): Promise<readonly { t: string; v: number }[]>;
  /** `PUT /stack/v1/care/controls/{id}`: hold a control at a value until its lease ends. Refusals are `StackClientError` with the Stack's own sentence. */
  set(id: string, value: string | number): Promise<StackCare>;
  /** `DELETE /stack/v1/care/controls/{id}`: give the control back to automatic. */
  revert(id: string): Promise<StackCare>;
}

/** A download the model host refused because the file is gated: it waits for an access token. */
export interface StackGatedDownload { id: string; label: string; host: string; message: string }
/** Hugging Face access token for gated downloads. Optional: a host without it never shows the dialog. */
export interface StackDownloadTokenClient {
  /** `GET /stack/v1/downloads/gated`: the installs waiting for a token, and whether one is already saved (never the token). */
  gated(): Promise<{ gated: StackGatedDownload[]; has_token: boolean }>;
  /** `POST /stack/v1/downloads/token`: saves the token (encrypted, used only for the model host) and starts the waiting installs again. */
  saveToken(token: string): Promise<{ ok: true; started: string[]; failed: Array<{ id: string; error: string }> }>;
}

/** One slice of a drive's used space. `items` (models only) lists each feature's share. */
export interface StackStoragePart { kind: "models" | "styles" | "engines" | "stack_data" | "other"; label: string; bytes: number; items?: readonly { id: string; label: string; bytes: number }[] }
export interface StackStorageDrive { id: string; label: string; root_path: string; connected: boolean; total_bytes: number; free_bytes: number; used_bytes: number; model_bytes: number; parts: readonly StackStoragePart[] }
export interface StackStorageUsage { sampled_at: string; drives: readonly StackStorageDrive[]; totals: { total_bytes: number; free_bytes: number; used_bytes: number; model_bytes: number; other_bytes: number } }
export interface StackStorageClient {
  /** `GET /stack/v1/storage/usage[?refresh=1]`: used space per drive, split into models, styles, engines, Stack data and the rest. Cached five minutes by the Stack; `refresh` measures again. */
  usage(refresh?: boolean): Promise<StackStorageUsage>;
}

/** One model or engine download the Stack is running or has paused (`GET /stack/v1/jobs`, narrowed to downloads). */
export interface StackDownload {
  id: string;
  /** The file or part being downloaded, in the Stack's own words. */
  label: string;
  state: "queued" | "running" | "stalled" | "paused";
  percent: number;
  completedBytes: number;
  totalBytes: number;
  /** Null when the Stack has no speed yet or the download is paused. */
  bytesPerSecond: number | null;
  /** The Stack's own sentence ("downloading", "verifying checksum", a retry notice). */
  status: string;
  /** Pause keeps the part already on disk and Resume continues from it. Engine downloads cannot be paused, only stopped. */
  canPause: boolean;
}
/** Downloads panel and chip (`StackDownloads`, `StackDownloadsChip`). Optional: a host without it draws neither. */
export interface StackDownloadsClient {
  /** Running, stalled and paused downloads; finished ones are not listed. */
  list(): Promise<StackDownload[]>;
  /** `POST /stack/v1/jobs/{id}/pause`. */
  pause(id: string): Promise<void>;
  /** `POST /stack/v1/jobs/{id}/resume`. */
  resume(id: string): Promise<void>;
  /** `DELETE /stack/v1/jobs/{id}`: stops the download and removes the unfinished file. */
  stop(id: string): Promise<void>;
}

/** What the Stack is doing now, for `StackActivityPage` (`GET /stack/v1/activity`). Pause, resume and cancel use the job routes. */
export interface StackActivityClient {
  /** `GET /stack/v1/activity`: running, waiting and recent work, engines and the computer, in one read. Starts nothing. */
  read(): Promise<StackActivity>;
  /** `POST /stack/v1/jobs/{id}/pause`. Only for items with `can_pause`. */
  pause(id: string): Promise<void>;
  /** `POST /stack/v1/jobs/{id}/resume`. */
  resume(id: string): Promise<void>;
  /** `DELETE /stack/v1/jobs/{id}`: stops the job, or takes a waiting one out of the line. */
  cancel(id: string): Promise<void>;
}

export interface StackClient {
  /** Optional: what is running and waiting, for `StackActivityPage`. Hosts without it draw no such screen. */
  activity?: StackActivityClient;
  /** Optional: see, pause and stop downloads. */
  downloads?: StackDownloadsClient;
  /** Optional: disk use for `StackStoragePage`. Hosts without it draw no such screen. */
  storage?: StackStorageClient;
  /** Optional: asks for a Hugging Face access token when a download needs one. */
  downloadToken?: StackDownloadTokenClient;
  /** Optional admin account for `StackAccountPage`. */
  account?: StackAccountClient;
  /** Optional proxy routes, rules and dry run for `StackNetworkRoutes` and `StackConnectionsPage`. */
  egress?: StackEgressClient;
  /** Optional paired Homes and MCP servers for `StackConnectionsPage`. */
  connections?: StackConnectionsClient;
  /** Optional operator notifications for `StackNotificationsPage`. Hosts without it draw no such screen. */
  notifications?: StackNotificationsClient;
  /** Optional drive management routes. Hosts without them keep the existing page unchanged. */
  drives?: StackDrivesClient;
  /** Optional model-licence card. Hosts without it keep the existing page unchanged. */
  licences?: StackLicencesClient;
  /** Optional: temperatures, fans and bounded controls for `StackHardwarePage`. Hosts without it draw no such screen. */
  care?: StackCareClient;
  /** Optional: operating system updates for `StackOsUpdatesPage`. Hosts without it draw no such screen. */
  osUpdates?: StackOsUpdatesClient;
  /** Optional: the Stack's own update card (`StackSelfUpdate`). Hosts without it draw no such screen. */
  selfUpdate?: StackSelfUpdateClient;
  /** Optional: the needs-attention list for `StackHealthPage`. Hosts without it draw no such screen. */
  health?: StackHealthClient;
  /** Optional style (LoRA) library for `StackLorasPage`. Hosts without it keep every other page unchanged. */
  loras?: StackLorasClient;
  /** Optional hosted browser for `StackBrowserPage`. Hosts without it keep every other page unchanged. */
  browser?: StackBrowserClient;
  /** `GET /stack/v1/choices`: everything the page shows, in one read. Starts no work. */
  readChoices(): Promise<StackChoicesView>;
  /** `PUT /stack/v1/settings` with `stack.roles.<role>.enabled`. */
  setRoleEnabled(role: string, enabled: boolean): Promise<void>;
  /** `PUT /stack/v1/settings` with `stack.roles.<role>.priority` for each role (lower is served first). */
  setRolePriorities(priorities: Readonly<Record<string, number>>): Promise<void>;
  /** `PUT /stack/v1/choices/{category}/{level}`: the model for a category and level, for this computer or (with `profile`) for a hardware profile. */
  chooseModel(category: StackCategoryId, level: StackLevel, body: StackPickBody): Promise<StackPickResult>;
  /** `PUT /stack/v1/choices/{category}/order`: the order models are tried in and which are switched off. */
  setOrder(category: StackCategoryId, body: StackOrderBody): Promise<StackOrderResult>;
  /** `POST /stack/v1/choices/recommended`; `dryRun: true` answers what would change and writes nothing. */
  recommended(dryRun: boolean): Promise<StackRecommendedResult>;
  /** `POST /stack/v1/fit-solver/preview`: where each ticked feature would run and how full each device is; nothing is changed. Optional so an older host keeps working; the memory bars show only when it is there. */
  fitSolverPreview?(body?: { features?: string[]; pins?: Record<string, string> }): Promise<StackFitView>;
  /** `PUT /stack/v1/roles/{role}/run-on`: which kind of device a feature must use (auto, internal, external, cpu). A critical feature pinned external needs `acknowledge_unplug_risk: true`; the Stack refuses it otherwise. Optional so an older host keeps working; the Run on choice shows only when it is there. */
  setRunOn?(role: string, body: { run_on: string; acknowledge_unplug_risk?: boolean }): Promise<StackRunOnResult>;
  /** `POST /stack/v1/parts/{id}/install`. Progress shows as `percent` on the candidate in `readChoices`. */
  installModel(id: string): Promise<StackInstallStarted>;
  /** `DELETE /stack/v1/parts/{id}`. */
  removeModel(id: string): Promise<StackRemoved>;
  /** `GET /stack/v1/choices/unused`. */
  readUnused(): Promise<StackUnused>;
  /** `POST /stack/v1/choices/unused/remove`. */
  removeUnused(body: StackRemoveBody): Promise<StackRemoveResult>;
  /** `POST /stack/v1/choices/add-model`. */
  addModel(body: StackAddModelBody): Promise<StackAddModelResult>;
  /** Optional: call `onChange` whenever the Stack's event feed says choices, roles or installs changed (a choice made in the other app shows at once). Returns the unsubscribe. */
  subscribe?(onChange: () => void): () => void;
}

/** The sentence to show for a failed call: the Stack's own plain sentence when it sent one, else `fallback`. */
export function sentenceOf(error: unknown, fallback: string): string {
  if (error instanceof StackClientError && error.message.trim()) return error.message;
  return fallback;
}
