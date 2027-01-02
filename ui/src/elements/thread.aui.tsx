"use client";

import {
  ComposerAddAttachment,
  ComposerAttachments,
  UserMessageAttachments,
  isLongPaste,
  pastedTextAttachment,
} from "./attachment.aui";
import { QuoteBlock } from "./quote.aui";
import { File } from "./file";
import { ThreadFollowupSuggestions } from "./follow-up-suggestions.aui";
import { Image } from "./image";
import { MarkdownText } from "./markdown-text";
import "./thread-composer.css";
import "./thread-composer-disc.css";
import "./thread-composer-under.css";
import { ContextBar } from "@/elements/context-bar";
import type { MarkdownTextProps } from "./markdown-text";
import {
  Reasoning,
  ReasoningContent,
  ReasoningRoot,
  ReasoningText,
  ReasoningTrigger,
} from "./reasoning.aui";
import { ComposerChips, ComposerFieldTools, ComposerModePill, ComposerModeZone, ComposerPresetsButton, ComposerSlots, qualityChipFor, usePlaceholderFade, type ComposerModeData, type ComposerQualityData, type ComposerTool } from "./composer-parts";
import { ThinkingIndicator } from "./thinking-indicator";
import { useScrollFollow } from "./use-scroll-follow";
import { FOLLOW_WITHIN, LEAVE_BEYOND, RESUME_WITHIN, nextFollow } from "./scroll-follow";
import { ToolFallback } from "./tool-fallback.aui";
import {
  ToolGroupContent,
  ToolGroupRoot,
  ToolGroupTrigger,
} from "./tool-group.aui";
import { TooltipIconButton } from "./tooltip-icon-button";
import { collectTextMatches, type TextNodeMatch } from "./conversation-search";
import { ghostButton, mono } from "./surfaces";
import { Button } from "./ui/button";
import { Skeleton } from "./ui/skeleton";
import { CompanionAvatar } from "./companion-avatar";
import { Avatar as SeededAvatar } from "@/kit/primitives/Avatar";
import { SafeImage } from "@/kit/primitives/SafeImage";
import type { CompanionClips } from "./companion-avatar-machine";
import { cn } from "cn";
import {
  ActionBarMorePrimitive,
  ActionBarPrimitive,
  AuiIf,
  type AssistantState,
  BranchPickerPrimitive,
  ComposerPrimitive,
  ErrorPrimitive,
  groupPartByType,
  MessagePrimitive,
  SuggestionPrimitive,
  ThreadPrimitive,
  type FileMessagePartComponent,
  type ImageMessagePartComponent,
  type TextMessagePartComponent,
  type ThreadMessage,
  type ToolCallMessagePartComponent,
  useAui,
  useAuiState,
} from "@assistant-ui/react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  XIcon,
  AudioLinesIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CopyIcon,
  DownloadIcon,
  MicIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PhoneIcon,
  RefreshCwIcon,
  SearchIcon,
  SquareIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
  Volume2Icon,
} from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ClipboardEvent,
  type CSSProperties,
  type RefObject,
  type ComponentProps,
  type FC,
  type PropsWithChildren,
  type ReactNode,
} from "react";
import { formatRelative } from "../relativeTime";
import { DraftRestoreRegionContext } from "./draft-restore-context";
import { i18n } from "@/kit/i18n"
import { useMediaQuery } from "usehooks-ts";
import { ComposerSlashCommands } from "./composer-slash-commands.aui";
import type { Unstable_SlashCommand } from "@assistant-ui/react";

export const THREAD_FOLLOW_THRESHOLD_PX = FOLLOW_WITHIN;
export const THREAD_STOP_FOLLOWING_UP_PX = LEAVE_BEYOND;
export const THREAD_RESUME_FOLLOWING_PX = RESUME_WITHIN;
export function shouldFollowThread(distanceFromBottom: number, wasFollowing: boolean): boolean {
  return nextFollow({ following: wasFollowing, showJump: !wasFollowing }, { type: "scroll", distance: distanceFromBottom }).following;
}

export type ThreadGroupPart = MessagePrimitive.GroupedParts.GroupPart;

export type ThreadViewportOptions = Pick<
  ComponentProps<typeof ThreadPrimitive.Viewport>,
  | "turnAnchor"
  | "autoScroll"
  | "scrollToBottomOnRunStart"
  | "scrollToBottomOnInitialize"
  | "scrollToBottomOnThreadSwitch"
> & {
  /** "measured" (default) reserves the composer footer's height under the last message. "none" reserves nothing extra: for a
   *  bottom-anchored thread with a tall footer (cards pinned above the composer), where the reserve shows as a blank band. */
  footerSpace?: "measured" | "none" | undefined;
  /** "reply-start": stop following once a reply's first line reaches the top, so a long answer is read from its start.
   *  Unset follows the end for as long as the reader stays there. */
  followLimit?: "reply-start" | undefined;
};

/**
 * Optional component overrides for the thread. `AssistantMessage` and
 * `Welcome` replace whole sections; the remaining slots override how the
 * assistant message renders tool calls and part groups. Tool UIs registered
 * by name (toolkit `render`, `useAssistantDataUI`) take precedence over
 * `ToolFallback`. When `TaskGroup` is set, tool calls that carry a nested
 * conversation and have no registered UI render through it instead of the
 * tool group; without it they render like any other tool call.
 * `AssistantMoreItems`, when set, renders after the built-in Export as
 * Markdown item in the assistant action bar's own "More" menu - the one
 * append point that menu has, for a product-specific action (an admin-
 * only diagnostic, a stats reveal) that doesn't belong in the kit itself.
 * `AssistantActionBarExtra`, when set, renders as the LAST item in the
 * bar's own row itself, after "More" - for a product-specific control
 * that belongs beside Copy/Reload/etc, not tucked inside the "More"
 * menu (a sources-card trigger sized to the reply it belongs to, e.g.).
 * `AssistantMessageFooterExtra`, when set, renders as a block-level
 * sibling AFTER the whole footer row (bar and branch picker both) - for
 * content that a bar-row trigger expands but that doesn't belong INSIDE
 * the bar's own single icon row (the sources card's own compact list,
 * e.g., opened by its trigger in `AssistantActionBarExtra` above).
 * `Indicator`, when set, replaces the built-in pending affordance (a
 * plain pulsing dot) shown for a running assistant message with no
 * content yet - a caller with something more specific to say while
 * waiting (a lookup in progress, a tool running) renders it here instead
 * of the default.
 * `MessageError`, when set, replaces the default error block wholesale.
 * The caller owns its own `MessagePrimitive.Error` wrapper.
 * `ComposerExtra`, when set, renders in the composer's own action row,
 * beside the attach button - an append point for a product-specific
 * composer control (a model picker, a response-mode toggle) that
 * belongs in that row rather than forked into it by hand.
 * `ComposerAddAttachmentOverride`, when set, replaces the built-in
 * `ComposerAddAttachment` button outright rather than rendering beside
 * it - a caller whose own attach affordance is a grouped menu (not a
 * single-click file picker) needs the one "+" in that spot to be its
 * own, not a second bare button next to it.
 * `ComposerExtraEnd`, when set, renders in the same action row on the
 * trailing side, before the dictate/send controls - VOICE-LIVE-01's own
 * gap: `ComposerExtra` is the leading-side append point, and a control
 * that belongs beside Send rather than Attach (a live voice-
 * conversation trigger) has nowhere else to go without forking
 * `ComposerAction` outright. Opened upstream the same day, onto
 * assistant-ui/assistant-ui#8003 (`ui/docs/dashboard-upstream.md`).
 * `ComposerInputOverride`, when set, replaces the built-in
 * `ComposerPrimitive.Input` outright, the same shape
 * `ComposerAddAttachmentOverride` already has for the attach button -
 * VOICE-LIVE-04's own gap: a caller whose composer shows something
 * other than a text field while dictating (a live bar waveform of the
 * microphone) has no way to swap the input region itself, only append
 * beside it. It fully owns that region: a caller providing it renders
 * its own `ComposerPrimitive.Input` for every state that still needs a
 * plain text field, this component does not fall back to one on its
 * own. Opened upstream the same day, onto
 * assistant-ui/assistant-ui#8003 (`ui/docs/dashboard-upstream.md`).
 * `ComposerNotice`, when set, renders as a muted notice below the composer
 * shell. Its layout defaults to one-line truncation; `composerNoticeLayout:
 * "wrap"` allows a host notice to wrap without truncation.
 * `composerNoticeReserve` keeps the slot one fixed 24px line, empty or not.
 * `ComposerQueue`, when set, renders in the viewport footer directly
 * above the composer shell - inside the footer (so it sticks and is
 * measured with it), outside the composer's own rounded container.
 * KIT-COMPOSER-QUEUE-SLOT: Home's CHAT-QUEUE-01 shows queued messages
 * above the composer, and none of the composer-row slots above can
 * reach that spot without forking the footer. The slot only mounts
 * what the caller passes (the vendored `MessageQueue` element); it
 * wraps nothing when unset, so the footer's layout is unchanged.
 * `sendHeld`, when true, holds the composer's Send: the text field stays
 * usable so a person can keep typing, the Send button renders disabled,
 * and Enter does not send. CHAT-CALM-ERRORS-01d: a host whose model is
 * paused (its engine stopped or starting) keeps the draft and says why in
 * `ComposerNotice`; a local runtime has no send-disabled option of its
 * own, so the hold lives here, beside the Send it holds.
 * `onEditSend`, when set, is called when the edit composer sends its
 * update, with the edited message's id and the following assistant
 * message's `metadata.custom.turnId` when present. A caller can use the
 * second value to link the replacement turn to the original turn.
 * `ThreadViewportExtra`, when set, renders as a sibling beside the
 * viewport (not inside it), pinned to the thread root's right edge, so
 * a caller can mount a rail such as the conversation map there. It sits
 * inside the thread root, so `useVisibleMessageIds` and
 * `useScrollToMessage` work in it. Unset, nothing renders and the root's
 * layout is unchanged.
 * `MessageBefore`, when set, renders just before every message in the
 * list (inside that message's own context, so `useAuiState((s) =>
 * s.message)` and `s.thread.messages` both work) - the append point for
 * a divider between messages, such as a date line where a new day
 * starts. It renders nothing of its own when it returns null, so the
 * list's spacing is unchanged for a message without one. Unset, nothing
 * renders.
 * `SelectionToolbar`, when set, renders inside each user message's
 * content wrapper, after its text and before the user action bar. A
 * selection-aware toolbar can return null when there is no active
 * selection. Unset, nothing is mounted and the message layout is
 * unchanged.
 * `ComposerQuotePreview`, when set, renders in the composer shell after
 * attachments and before the input. A host can show or clear the quote
 * it will fold into the next message. Unset, nothing is mounted and the
 * composer layout is unchanged.
 * `assistantActionBarAutohide` sets the assistant action bar's own
 * `autohide`: `"not-last"` (the default, assistant-ui's own choice) shows
 * the row on the last reply and on hover elsewhere; `"never"` keeps the
 * row under every reply, the way the major chat apps draw it.
 * `find`, when set, draws a find box above the first message: the text being
 * looked for comes from the caller, the box counts every occurrence across
 * the whole thread (not every message that holds one), steps through them with
 * previous and next, and paints each one where it sits in the text through the
 * CSS Custom Highlight API - a browser without it simply shows no marks.
 * `earlier`, when set, draws one quiet "Show earlier messages" control above
 * the first message. Loading older messages leaves the first visible message
 * where it was: the viewport is shifted back by however far the new rows push
 * everything down.
 */
export type ComposerDensity = "compact";
export type ComposerVariant = "pill";
export type ComposerNoticeLayout = "truncate" | "wrap";
export type SpeakerMarkerAnsweredBy = {
  companion_id: string;
  name: string;
  look?: string;
  via?: string;
  look_version_id?: string | null;
  voice_version?: string | null;
  portrait?: string | null;
};
export type SpeakerMarkerProps = {
  speaker: SpeakerMarkerAnsweredBy;
  joinedLabel?: string;
  fallbackPoster?: string;
};

/** The find box's own state: what is being looked for, and who hears about a change to it. */
export type ThreadFindOptions = {
  query: string;
  onQueryChange?: (query: string) => void;
  /** When given, the box shows a Done button and Escape in the box calls it. */
  onClose?: () => void;
};

/** Whether older messages exist, whether they are arriving now, and how to ask for them. */
export type ThreadEarlierOptions = {
  hasEarlier: boolean;
  loading: boolean;
  onLoad: () => void;
};

export const SpeakerMarker: FC<SpeakerMarkerProps> = ({ speaker, joinedLabel, fallbackPoster }) => {
  return (
    <div data-slot="aui_speaker-marker" className="text-muted-foreground flex items-center gap-2 px-2 pb-1 text-xs">
      <SafeImage src={fallbackPoster || undefined} kind="person" className="border-border size-7 rounded-full border bg-transparent object-cover" fallbackContent={<SeededAvatar name={speaker.name} seed={speaker.companion_id} className="size-7" />} />
      <span className="font-medium text-foreground">{speaker.name}</span>
      {joinedLabel ? <span>{joinedLabel}</span> : null}
    </div>
  );
};

const ReplyPortrait: FC<{ speaker: SpeakerMarkerAnsweredBy; portrait?: string }> = ({ speaker, portrait }) => (
  <SafeImage src={portrait} kind="person" className="size-7 rounded-full bg-transparent object-cover" fallbackContent={<SeededAvatar name={speaker.name} seed={speaker.companion_id} className="size-7" />} />
);

export type ThreadComponents = {
  composerTourId?: string | undefined;
  sendButtonTourId?: string | undefined;
  markdown?: Pick<MarkdownTextProps, "components" | "preprocess" | "remend" | "allowedImagePrefixes" | "trustedLinks" | "fileRef"> | undefined;
  /** Tool names that never fold into a tool group; they render outside every group. */
  ungroupedTools?: readonly string[] | undefined;
  /** The label a tool group's trigger shows in its place of "N tool call(s)". Unset keeps the default text. */
  toolGroupLabel?: ((group: ThreadGroupPart, parts: readonly { type: string; toolName?: string }[]) => string | undefined) | undefined;
  /** assistant-ui viewport behavior. Defaults preserve the kit's top anchor. */
  viewport?: ThreadViewportOptions | undefined;
  AssistantMessage?: ComponentType | undefined;
  Welcome?: ComponentType | undefined;
  /** Direct kit Element content for a host page welcome; lets pages use a
   * shipped page composition at its use site without a Home wrapper. */
  WelcomeContent?: ReactNode | undefined;
  /** The host's line for an empty chat (for example a greeting by name), in place of the stock question. */
  welcomeGreeting?: string | undefined;
  ToolFallback?: ToolCallMessagePartComponent | undefined;
  ToolGroup?:
    | ComponentType<PropsWithChildren<{ group: ThreadGroupPart }>>
    | undefined;
  ReasoningGroup?:
    | ComponentType<PropsWithChildren<{ group: ThreadGroupPart }>>
    | undefined;
  TaskGroup?: ComponentType<{ group: ThreadGroupPart }> | undefined;
  AssistantMoreItems?: ComponentType | undefined;
  /** Mirror of `AssistantMoreItems` for the person's own message: when set, the user action bar gets a "More" menu that renders these items. Unset, the bar is unchanged. */
  UserMoreItems?: ComponentType | undefined;
  AssistantActionBarExtra?: ComponentType | undefined;
  AssistantMessageFooterExtra?: ComponentType | undefined;
  Indicator?: ComponentType | undefined;
  MessageError?: ComponentType | undefined;
  ThreadViewportExtra?: ComponentType | undefined;
  /** Selection toolbar mount point in each user message; unset renders nothing. */
  SelectionToolbar?: ComponentType | undefined;
  /** Quote preview mount point in the composer, after attachments; unset renders nothing. */
  ComposerQuotePreview?: ComponentType | undefined;
  MessageBefore?: ComponentType | undefined;
  /** The find box over the thread; unset renders nothing. */
  find?: ThreadFindOptions | undefined;
  /** The "Show earlier messages" control above the first message; unset renders nothing. */
  earlier?: ThreadEarlierOptions | undefined;
  assistantActionBarAutohide?: "not-last" | "never" | undefined;
  /** "accent" paints the person's message bubble in the accent token with its readable foreground (right-aligned); unset keeps the muted bubble. */
  userBubble?: "accent" | undefined;
  /** "always" draws a quiet "Listen" text action under every assistant answer (when the thread can speak); "inline" puts an icon-and-label Listen inside the action bar with copy and the others, and draws nothing for a reply with no text; unset keeps the hover-only icon. */
  assistantListen?: "always" | "inline" | undefined;
  ComposerExtra?: ComponentType | undefined;
  ComposerAddAttachmentOverride?: ComponentType | undefined;
  ComposerExtraEnd?: ComponentType | undefined;
  /** With `composerModes.placement: "footer"`: drawn at the end of the footer row below the composer (a context ring, a count). */
  ComposerFooterEnd?: ComponentType | undefined;
  /** With `composerModes.placement: "footer"`: drawn first in the footer row, before the mode pill (where the work runs: a folder chip that opens its own popover). */
  ComposerFooterStart?: ComponentType | undefined;
  /** With `composerModes.footerAlign: "split"`: first in the row's right-hand group, before the Quality chip and the mode pill. */
  ComposerFooterLead?: ComponentType | undefined;
  /** Composer density. Omitted keeps the default composer; "compact" is the
   * slim single-row composer (thread-composer.css), tuned only through the
   * `--composer-compact-*` custom properties. */
  composerDensity?: ComposerDensity | undefined;
  /** "disc" draws Add and the mic as quiet round discs, the mic in the accent while the box is empty and Send muted while it cannot send. */
  composerControls?: "disc" | undefined;
  /** The box holds only Add, the field, the mic, voice and Send; every other control sits in a bare row under it: `ComposerFooterStart` on
   * the left, then `ComposerFooterLead`, the mode pill and `ComposerFooterEnd` on the right. `ComposerNotice` moves above the box. */
  composerUnderRow?: boolean | undefined;
  /** With `composerUnderRow`: the context window's fill, drawn as a `ContextBar` at the right end of the row. Data only; omit when nothing measured it. */
  composerContext?: { used: number; window?: number | null | undefined } | undefined;
  /** Compact talk pill using the same assistant-ui composer primitives and state. */
  composerVariant?: ComposerVariant | undefined;
  ComposerInputOverride?: ComponentType | undefined;
  /** A long paste into the composer field becomes a "Pasted text" card instead of filling the box. */
  composerPasteCard?: boolean | undefined;
  /** ONE-COMPOSER (COMPOSER-02): the one composer's modes, drawn by the kit inside the Thread. The host passes data only: the modes
   * (placeholder, reference slots, combined chips, presets, field tools), the picked `mode`, `onModeChange`, and optionally the Quality
   * chip. The kit draws the mode pill beside Send, the slots and chips as one row under the field (one extra row on a phone, scrolling
   * sideways), the Presets button and the field-end tools, and cross-fades the placeholder. A composer with the default mode and no
   * slots or chips draws today's row plus the pill. */
  composerModes?: ThreadComposerModes | undefined;
  ComposerNotice?: ComponentType | undefined;
  /** Composer notice layout. Defaults to the existing one-line truncation. */
  composerNoticeLayout?: ComposerNoticeLayout | undefined;
  /** CHAT-COMPOSER-SLOT-01: keep the notice slot one fixed line (24px, the
   * height of an xs button) always, empty or filled, so the composer's bottom
   * spacing never changes when a notice appears. Truncates to one line
   * unless `composerNoticeLayout: "wrap"` is also set: then the slot is at
   * least 24px and grows to show the whole notice (a long line on a phone).
   * Draws the empty slot even with no `ComposerNotice`. Default off. */
  composerNoticeReserve?: boolean | undefined;
  /** PROJECTS-KIT-01: the composer's placeholder. Default "Send a message...". */
  composerPlaceholder?: string | undefined;
  /** Show the thread's first suggestion greyed in the empty composer of a started thread. Right Arrow accepts it, as does a tap on it on a
   * touch screen; typing dismisses it until a new suggestion arrives. "only" also leaves out the follow-up chips, so the same words are not shown twice. Default off. */
  composerSuggestion?: boolean | "only" | undefined;
  /** A quiet line under the composer while dictation runs, for example where the speech is turned into text. */
  dictationNote?: string | undefined;
  /** PROJECTS-KIT-01: drawn under the composer of an empty thread, in place
   * of the follow-up suggestions (a project page's Chats, Sources and
   * Artifacts tabs). */
  BelowComposer?: ComponentType | undefined;
  /** Direct kit Element content below the compact composer. */
  BelowComposerContent?: ReactNode | undefined;
  /** PROJECTS-KIT-01: where an empty thread's Welcome and composer sit.
   * "center" (default) centres them; "top" is a page layout: Welcome, then
   * the composer, then `BelowComposer`, from the top. */
  emptyLayout?: "center" | "top" | undefined;
  ComposerQueue?: ComponentType | undefined;
  sendHeld?: boolean | undefined;
  /** One muted line under the composer box, in every layout: why Send is held. Draws nothing when the component returns null. */
  ComposerHoldLine?: ComponentType | undefined;
  onEditSend?: ((messageId: string, turnId?: string) => void) | undefined;
  /** ENGINE-DOWN-UI-01: set (to a short reason such as "Chat is paused")
   * while the engine behind the thread cannot answer. Every part that
   * needs the engine is disabled through its own disabled state and
   * carries the reason in its accessible name: the welcome and follow-up
   * suggestions, Refresh, the user Retry and Edit buttons, the edit
   * composer's Update, and Send (it implies `sendHeld`). Copy, Read
   * aloud, feedback, the More menu, the branch picker and typing stay
   * as they are. Unset, nothing changes. */
  engineDown?: string | undefined;
  /** Draws a marker when an assistant turn is attributed to a new companion. With `changesOnly` the first reply is never marked
   * (the chat's own header already names the speaker): only a reply whose speaker differs from the one before it, or a mention. */
  speakerMarker?: { joinedLabel: (name: string) => string; fallbackPoster?: (speaker: SpeakerMarkerAnsweredBy) => string | undefined; changesOnly?: boolean | undefined } | undefined;
  /** Draws a face beside every attributed reply, with an optional live player for the running reply. */
  replyFace?: {
    portrait: (speaker: SpeakerMarkerAnsweredBy) => string | undefined;
    clips?: (speaker: SpeakerMarkerAnsweredBy) => CompanionClips | undefined;
    speakingMessageId?: string | null;
    joinedLabel: (name: string) => string;
  } | undefined;
};

const messageGroupBy = groupPartByType({
  reasoning: ["group-chainOfThought", "group-reasoning"],
  "tool-call": ["group-chainOfThought", "group-tool"],
  "standalone-tool-call": [],
});

type ThreadGroupKey =
  | "group-chainOfThought"
  | "group-reasoning"
  | "group-tool"
  | "group-task";

const TASK_GROUP_PATH: readonly ThreadGroupKey[] = [
  "group-chainOfThought",
  "group-task",
];

/** `messageGroupBy`, but tool calls whose name is in `ungrouped` stay outside every group. With no names it groups exactly as today. */
export function groupByFor(ungrouped?: readonly string[]) {
  const base = messageGroupBy;
  return (part: Parameters<typeof base>[0], context?: Parameters<typeof base>[1]) =>
    part.type === "tool-call" && ungrouped?.includes(part.toolName)
      ? []
      : base(part, context);
}

// The memo fingerprint symbol `@assistant-ui/core`'s groupParts module attaches to a
// `groupBy`, so `MessagePrimitive.GroupedParts` can memo its tree on `[parts, memoKey]`.
const GROUPBY_MEMO_KEY: unique symbol = Symbol.for("@assistant-ui/groupBy.memoKey");

function withMemoKey<T extends (part: Parameters<typeof messageGroupBy>[0], context?: Parameters<typeof messageGroupBy>[1]) => readonly string[]>(fn: T, fingerprint: string): T {
  (fn as Record<symbol, unknown>)[GROUPBY_MEMO_KEY] = fingerprint;
  return fn;
}

export type ThreadProps = {
  /** Slash commands available in the composer. */
  slashCommands?: readonly (Unstable_SlashCommand & { label: string; description: string })[];
  /** Optional tour target id applied to the thread root. */
  tourId?: string;
  composerTourId?: string;
  sendButtonTourId?: string;
  components?: ThreadComponents | undefined;
  autoFocus?: boolean | undefined;
  // Set while the caller's own temporary/incognito mode is armed for the
  // NEXT send on this thread (Home's own gate on who may use it lives in
  // the caller, not here) - tints the composer (`--composer-bg`, below)
  // so the one place someone types is visibly different from an
  // ordinary, saved conversation.
  temporary?: boolean | undefined;
  /** Extra distance for Thread's scroll-to-bottom control when host extras overlay the thread. */
  scrollToBottomOffset?: number | undefined;
};

/** A slash command accepted by Thread's composer. */
export type ThreadSlashCommand = Unstable_SlashCommand & { label: string; description: string };

const EMPTY_COMPONENTS: ThreadComponents = {};

const ThreadComponentsContext =
  createContext<ThreadComponents>(EMPTY_COMPONENTS);

// The viewport element, for `useVisibleMessageIds` and `useScrollToMessage`.
// assistant-ui's own viewport state is no help here: `ThreadPrimitive.Viewport`
// provides its store to its own subtree only, so a sibling slot never sees it.
/** ENGINE-DOWN-UI-01: the one reader of `engineDown`. `label(name)` is the
 * accessible name of an engine-dependent control: unchanged while the
 * engine answers, "<name>. <reason>" while it does not. */
function useEngineDown() {
  const { engineDown } = useContext(ThreadComponentsContext);
  return {
    down: engineDown !== undefined,
    label: (name: string) => (engineDown === undefined ? name : i18n._({ id: "ui.{name}. {reason}", message: "{name}. {reason}", values: { name, reason: engineDown } })),
  };
}

const ThreadViewportElementContext = createContext<HTMLElement | null>(null);

// Startup exposes a loading placeholder thread; treat it as a new chat so
// the composer mounts centered. Loads after startup keep the docked layout.
const isNewChatView = (s: AssistantState) =>
  s.thread.messages.length === 0 &&
  (!s.thread.isLoading || s.threads.isLoading);

// A switched thread that is still fetching its history: skeleton, not welcome.
const isHistoryLoadingView = (s: AssistantState) =>
  s.thread.messages.length === 0 &&
  s.thread.isLoading &&
  !s.thread.isDisabled &&
  !s.threads.isLoading;

const ThreadHistorySkeleton: FC = () => (
  <div
    data-slot="aui_thread-history-skeleton"
    role="status"
    className="animate-in fade-in fill-mode-both flex flex-col gap-y-6 [animation-delay:150ms] [animation-duration:200ms]"
  >
    <span className="sr-only">{i18n._({ id: "ui.Loading conversation", message: "Loading conversation" })}</span>
    <Skeleton className="ml-auto h-9 w-2/5 rounded-xl motion-reduce:animate-none" />
    <div className="flex flex-col gap-y-2">
      <Skeleton className="h-4 w-11/12 motion-reduce:animate-none" />
      <Skeleton className="h-4 w-4/5 motion-reduce:animate-none" />
      <Skeleton className="h-4 w-3/5 motion-reduce:animate-none" />
    </div>
    <Skeleton className="ml-auto h-9 w-1/3 rounded-xl motion-reduce:animate-none" />
    <div className="flex flex-col gap-y-2">
      <Skeleton className="h-4 w-10/12 motion-reduce:animate-none" />
      <Skeleton className="h-4 w-2/3 motion-reduce:animate-none" />
    </div>
  </div>
);

export interface ThreadComposerModes {
  modes: readonly ComposerModeData[];
  /** The picked mode id; the first mode when absent or unknown. */
  mode: string;
  onModeChange: (id: string) => void;
  /** "inline" (default) draws the mode pill and Quality chip in the composer's action row. "footer" moves them, quiet and right-aligned, to a row below the composer (with `ComposerNotice` at its left and `ComposerFooterEnd` at its right). */
  placement?: "inline" | "footer" | undefined;
  /** The Quality chip, in the trailing group beside the pill. The band comes in as data: a child or teen never sees Thinking or a model choice. */
  quality?: ComposerQualityData | undefined;
  /** A field tool was pressed. Without it `clear` empties the composer text. */
  onTool?: ((tool: ComposerTool, modeId: string) => void) | undefined;
  /** Small muted facts drawn after the footer chips, separated by " · ". Nothing when empty. */
  facts?: readonly string[] | undefined;
  /** With placement "footer": "end" (default) right-aligns the row with the notice at its left; "center" centres the row as one quiet line
   *  of pieces joined by " · " under the composer, and draws the notice on its own full-width line above it, never truncated.
   *  "split" spans the composer's width: `ComposerFooterStart` at the left; `ComposerFooterLead`, the Quality chip (plain words when it offers
   *  one option), the mode pill and `ComposerFooterEnd` at the right; the notice moves above the composer, whole, so it never splits the row. */
  footerAlign?: "end" | "center" | "split" | undefined;
}

export const Thread: FC<ThreadProps> = ({
  slashCommands,
  tourId,
  composerTourId,
  sendButtonTourId,
  components = EMPTY_COMPONENTS,
  autoFocus = true,
  temporary = false,
  scrollToBottomOffset = 0,
}) => {
  const isEmpty = useAuiState(isNewChatView);

  return (
    <ThreadComponentsContext.Provider value={{ ...components, composerTourId, sendButtonTourId }}>
      <ThreadRoot isEmpty={isEmpty} autoFocus={autoFocus} temporary={temporary} scrollToBottomOffset={scrollToBottomOffset} tourId={tourId} slashCommands={slashCommands} />
    </ThreadComponentsContext.Provider>
  );
};

const ThreadRoot: FC<{ isEmpty: boolean; autoFocus: boolean; temporary: boolean; scrollToBottomOffset: number; tourId?: string; slashCommands?: readonly ThreadSlashCommand[] }> = ({
  isEmpty,
  autoFocus,
  temporary,
  scrollToBottomOffset,
  tourId,
  slashCommands,
}) => {
  const { Welcome = ThreadWelcome, WelcomeContent, viewport = {}, ThreadViewportExtra, ComposerQueue, composerDensity, composerVariant, engineDown, BelowComposer, BelowComposerContent, emptyLayout, find, earlier, composerSuggestion } = useContext(ThreadComponentsContext);
  const { footerSpace = "measured", followLimit, ...viewportProps } = viewport;
  const holdAtReplyStart = followLimit === "reply-start";
  const [viewportElement, setViewportElement] = useState<HTMLElement | null>(null);
  const [footerElement, setFooterElement] = useState<HTMLElement | null>(null);
  const follow = useScrollFollow(viewportElement, { holdAtReplyStart });
  const [messageGroup, setMessageGroup] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!viewportElement || !footerElement || typeof ResizeObserver === "undefined") return;
    const update = () => {
      viewportElement.style.setProperty(
        "--thread-footer-scroll-space",
        `${footerElement.getBoundingClientRect().height + 16}px`,
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(footerElement);
    return () => observer.disconnect();
  }, [footerElement, viewportElement]);

  return (
    <ThreadViewportElementContext.Provider value={viewportElement}>
    <ThreadPrimitive.Root
      data-tour={tourId}
      data-density={composerDensity}
      data-composer-variant={composerVariant}
      className={cn(
        "aui-root aui-thread-root bg-background @container flex h-full flex-col",
        ThreadViewportExtra && "relative",
      )}
      style={{
        ["--thread-max-width" as string]: "44rem",
        // `--color-accent` and `--color-muted` are the same value in
        // this design system's own tokens (light AND dark) - mixing one
        // into the other is a no-op. `--color-primary` (the same blue
        // the caller's own toggle pill already turns while armed,
        // Button's `default` variant) is a real, distinct color in
        // both themes, so the tint actually reads as a color change,
        // not a placebo.
        ["--composer-bg" as string]: temporary
          ? "color-mix(in oklab, var(--color-primary) 12%, var(--color-muted) 30%)"
          : "color-mix(in oklab, var(--color-muted) 30%, transparent)",
        ["--composer-radius" as string]: "1rem",
        ["--composer-padding" as string]: "8px",
        ["--thread-scroll-to-bottom-offset" as string]: `${scrollToBottomOffset}px`,
      }}
    >
      <ThreadPrimitive.Viewport
        {...viewportProps}
        ref={setViewportElement}
        turnAnchor={viewport.turnAnchor ?? "top"}
        data-slot="aui_thread-viewport"
        // With a reply-start limit the kit's own follow does all the scrolling: assistant-ui's scroll to the end would pass the limit.
        autoScroll={holdAtReplyStart ? false : follow.following}
        {...(holdAtReplyStart ? { scrollToBottomOnRunStart: false } : {})}
        className="relative flex flex-1 flex-col overflow-x-auto overflow-y-scroll scroll-smooth"
      >
        <div
          className={cn(
            "mx-auto flex w-full max-w-(--thread-max-width) flex-1 flex-col pt-4",
            ThreadViewportExtra ? "px-4 md:px-11" : "px-4",
            isEmpty && emptyLayout !== "top" && "justify-center",
          )}
        >
          <AuiIf condition={isNewChatView}>
              {WelcomeContent ?? <Welcome />}
          </AuiIf>
          <AuiIf condition={isHistoryLoadingView}>
            <ThreadHistorySkeleton />
          </AuiIf>

          {find ? <ThreadFindBox find={find} target={messageGroup} /> : null}
          {earlier?.hasEarlier ? <ThreadEarlier earlier={earlier} viewport={viewportElement} /> : null}

        <div
          data-slot="aui_message-group"
          ref={setMessageGroup}
          className="mb-14 flex flex-col gap-y-6 empty:hidden"
          data-footer-space={footerSpace}
          style={footerSpace === "none" ? undefined : { paddingBottom: "var(--thread-footer-scroll-space, 0px)" }}
        >
            <ThreadPrimitive.Messages>
              {() => <ThreadMessage />}
            </ThreadPrimitive.Messages>
          </div>

          <ThreadPrimitive.ViewportFooter
            ref={setFooterElement}
            className={cn(
              "aui-thread-viewport-footer bg-background flex flex-col gap-4 overflow-visible pb-4 md:pb-6",
              !isEmpty &&
                "sticky bottom-0 mt-auto rounded-t-(--composer-radius) border-t border-border",
            )}
          >
            <ThreadScrollToBottom visible={follow.showJump} onJump={follow.jump} />
            {composerSuggestion === "only" ? null : <ThreadFollowupSuggestions disabledReason={engineDown} />}
            {ComposerQueue && (
              <div data-slot="aui_composer-queue" className="-my-3 flex min-h-0 max-h-[40dvh] md:max-h-[55dvh] flex-col gap-2 overflow-y-auto py-3 empty:hidden [&>*]:shrink-0">
                <ComposerQueue />
              </div>
            )}
            <Composer autoFocus={autoFocus} slashCommands={slashCommands} />
            <AuiIf condition={isNewChatView}>
              {BelowComposerContent ?? (BelowComposer ? <BelowComposer /> : <ThreadSuggestions />)}
            </AuiIf>
          </ThreadPrimitive.ViewportFooter>
        </div>
      </ThreadPrimitive.Viewport>
      {ThreadViewportExtra && (
        <div
          data-slot="aui_thread-viewport-extra"
          className="absolute inset-y-0 right-3 z-10 flex items-stretch"
        >
          <ThreadViewportExtra />
        </div>
      )}
    </ThreadPrimitive.Root>
    </ThreadViewportElementContext.Provider>
  );
};

const MESSAGE_SELECTOR = "[data-message-id]";
const VISIBLE_THROTTLE_MS = 100;

const sameIds = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id, i) => id === b[i]);

/** The compact talk pill on its own: the thread's composer in its pill variant (microphone at the left, the input, send or stop at the right), for a host that has an assistant-ui runtime but no thread to draw (the companion stage). Same primitives and behaviour as the thread's composer. */
export const TalkPill: FC<{ placeholder?: string; autoFocus?: boolean }> = ({ placeholder = i18n._({ id: "ui.Talk...", message: "Talk..." }), autoFocus = false }) => (
  <ThreadComponentsContext.Provider value={{ ...EMPTY_COMPONENTS, composerVariant: "pill", composerPlaceholder: placeholder }}>
    <Composer autoFocus={autoFocus} />
  </ThreadComponentsContext.Provider>
);

/**
 * Ids of the messages currently intersecting the thread viewport, in
 * document order, updated at most once per 100ms. Call it from inside the
 * thread (a `ThreadViewportExtra` slot, a message, a tool UI); outside one
 * it returns an empty list. Without `IntersectionObserver` it stays empty.
 */
export function useVisibleMessageIds(): readonly string[] {
  const viewport = useContext(ThreadViewportElementContext);
  const [ids, setIds] = useState<readonly string[]>([]);

  useEffect(() => {
    if (!viewport || typeof IntersectionObserver === "undefined") return;
    const visible = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const flush = () => {
      timer = undefined;
      const messages = [...viewport.querySelectorAll(MESSAGE_SELECTOR)];
      const atBottom = viewport.scrollHeight > viewport.clientHeight &&
        viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop <= 2;
      const readingLine = viewport.getBoundingClientRect().top;
      const containing = messages.find((el) => {
        const rect = el.getBoundingClientRect();
        return rect.top <= readingLine && rect.bottom > readingLine;
      });
      const next = messages
        .map((el) => el.getAttribute("data-message-id") ?? "")
        .filter((id) => visible.has(id));
      if (atBottom && next.length) {
        const last = next.pop()!;
        next.unshift(last);
      } else if (containing?.getAttribute("data-message-id")) {
        const id = containing.getAttribute("data-message-id")!;
        if (visible.has(id)) {
          const index = next.indexOf(id);
          if (index > 0) next.unshift(...next.splice(index, 1));
        }
      }
      setIds((prev) => (sameIds(prev, next) ? prev : next));
    };
    const scheduleFlush = () => {
      timer ??= setTimeout(flush, VISIBLE_THROTTLE_MS);
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.getAttribute("data-message-id");
          if (!id) continue;
          if (entry.isIntersecting) visible.add(id);
          else visible.delete(id);
        }
        scheduleFlush();
      },
      { root: viewport },
    );
    const watch = () => {
      for (const el of viewport.querySelectorAll(MESSAGE_SELECTOR)) io.observe(el);
    };
    watch();
    viewport.addEventListener("scroll", scheduleFlush, { passive: true });
    const mutations = new MutationObserver(watch);
    mutations.observe(viewport, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      io.disconnect();
      viewport.removeEventListener("scroll", scheduleFlush);
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [viewport]);

  return ids;
}

/**
 * Returns `(messageId) => void`, which scrolls that message to the top of
 * the thread viewport. An id with no rendered message is a no-op, as is
 * calling it outside a thread.
 */
export function useScrollToMessage(): (messageId: string) => void {
  const viewport = useContext(ThreadViewportElementContext);
  return useCallback(
    (messageId) => {
      const target = [...(viewport?.querySelectorAll(MESSAGE_SELECTOR) ?? [])].find(
        (el) => el.getAttribute("data-message-id") === messageId,
      );
      target?.scrollIntoView({ block: "start" });
    },
    [viewport],
  );
}

export type SearchableMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

/**
 * A plain `{ id, role, text }` list of a thread's messages for
 * `ConversationSearch` and `ConversationMap`: text parts only, joined by
 * newlines, system messages dropped. Pass `useAuiState((s) => s.thread.messages)`.
 */
export function messagesForSearch(
  messages: readonly ThreadMessage[],
): SearchableMessage[] {
  return messages.flatMap((message) =>
    message.role === "system"
      ? []
      : [
          {
            id: message.id,
            role: message.role,
            text: message.content
              .flatMap((part) => (part.type === "text" ? [part.text] : []))
              .join("\n"),
          },
        ],
  );
}

// The find box paints through the CSS Custom Highlight API, so marking a word
// costs no re-render of the message it sits in. A browser without the API shows
// the count and the stepping, with no marks.
const FIND_HIGHLIGHT = "thread-find";
const FIND_ACTIVE_HIGHLIGHT = "thread-find-active";

const ThreadFindBox: FC<{ find: ThreadFindOptions; target: HTMLElement | null }> = ({ find, target }) => {
  const [active, setActive] = useState(0);
  const [repaints, setRepaints] = useState(0);

  // Messages stream in and tool groups open while someone is looking for a word,
  // so the marks are rebuilt whenever the DOM moves.
  useEffect(() => {
    if (!target || typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => setRepaints((value) => value + 1));
    observer.observe(target, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [target]);

  const matches: readonly TextNodeMatch[] = useMemo(() => {
    // `repaints` moves every time the message DOM does, which is what makes this
    // walk run again over the new text.
    void repaints;
    return target ? collectTextMatches(target, find.query) : [];
  }, [target, find.query, repaints]);
  const total = matches.length;
  const current = total === 0 ? 0 : Math.min(active, total - 1);

  useEffect(() => {
    const registry = (globalThis as { CSS?: { highlights?: Map<string, unknown> } }).CSS?.highlights;
    const HighlightCtor = (globalThis as { Highlight?: new (...ranges: Range[]) => unknown }).Highlight;
    const clear = () => {
      registry?.delete(FIND_HIGHLIGHT);
      registry?.delete(FIND_ACTIVE_HIGHLIGHT);
    };
    if (!registry || !HighlightCtor) {
      clear();
      return;
    }
    const ranges = matches.map((match) => {
      const range = new Range();
      range.setStart(match.node, match.start);
      range.setEnd(match.node, match.end);
      return range;
    });
    if (ranges.length > 0) registry.set(FIND_HIGHLIGHT, new HighlightCtor(...ranges));
    else registry.delete(FIND_HIGHLIGHT);
    const now = ranges[current];
    if (now) registry.set(FIND_ACTIVE_HIGHLIGHT, new HighlightCtor(now));
    else registry.delete(FIND_ACTIVE_HIGHLIGHT);
  }, [matches, current]);

  // Keep the picked match on screen without fighting a person who scrolled away
  // on purpose: only move when it left the middle band of the viewport.
  useEffect(() => {
    const range = new Range();
    const match = matches[current];
    if (!match) return;
    range.setStart(match.node, match.start);
    range.setEnd(match.node, match.end);
    const rect = range.getBoundingClientRect();
    if (rect.height <= 0) return;
    if (rect.top < 140 || rect.bottom > window.innerHeight - 160) {
      match.node.parentElement?.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [matches, current]);

  const step = (delta: number) => {
    if (total === 0) return;
    setActive((((current + delta) % total) + total) % total);
  };

  return (
    <>
      {/* The Highlight API paints through these pseudo-elements, and tokens.css owns the
          article ones, so the find marks carry their own token-based rules. */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
::highlight(${FIND_HIGHLIGHT}) { background-color: color-mix(in oklab, var(--primary) 18%, transparent); color: inherit; }
::highlight(${FIND_ACTIVE_HIGHLIGHT}) { background-color: color-mix(in oklab, var(--primary) 34%, transparent); color: var(--foreground); }
`,
        }}
      />
    <div data-slot="aui_thread-find" className="border-border/60 bg-background sticky top-2 z-10 mb-3 flex items-center gap-2 rounded-full border px-3 py-1.5">
      <SearchIcon className="text-foreground/30 size-3.5 shrink-0" aria-hidden />
      <input
        value={find.query}
        onChange={(event) => find.onQueryChange?.(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") { event.preventDefault(); step(event.shiftKey ? -1 : 1); }
          else if (event.key === "Escape" && find.onClose) { event.preventDefault(); find.onClose(); }
        }}
        placeholder={i18n._({ id: "ui.Find in conversation", message: "Find in conversation" })}
        aria-label={i18n._({ id: "ui.Find in conversation", message: "Find in conversation" })}
        className="text-foreground/85 placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent text-[13px] outline-none"
      />
      <span className={cn(mono, "text-muted-foreground shrink-0 tabular-nums")}>
        {total === 0 || !find.query
          ? i18n._({ id: "ui.{count, plural, one {# match} other {# matches}}", message: "{count, plural, one {# match} other {# matches}}", values: { count: total } })
          : i18n._({ id: "ui.{current} of {total}", message: "{current} of {total}", values: { current: current + 1, total } })}
      </span>
      <span data-slot="aui_thread-find-status" role="status" className="sr-only">
        {total === 0
          ? i18n._({ id: "ui.No matches", message: "No matches" })
          : i18n._({ id: "ui.Match {current} of {total}", message: "Match {current} of {total}", values: { current: current + 1, total } })}
      </span>
      <button type="button" aria-label={i18n._({ id: "ui.Previous match", message: "Previous match" })} onClick={() => step(-1)} className={cn(ghostButton, "size-6 shrink-0")}>
        <ChevronUpIcon className="size-3.5" />
      </button>
      <button type="button" aria-label={i18n._({ id: "ui.Next match", message: "Next match" })} onClick={() => step(1)} className={cn(ghostButton, "size-6 shrink-0")}>
        <ChevronDownIcon className="size-3.5" />
      </button>
      {find.onClose ? (
        <button type="button" data-slot="aui_thread-find-done" onClick={find.onClose} className="text-primary shrink-0 px-1 text-[13px] font-medium">
          {i18n._({ id: "ui.Done", message: "Done" })}
        </button>
      ) : null}
    </div>
    </>
  );
};

const ThreadEarlier: FC<{ earlier: ThreadEarlierOptions; viewport: HTMLElement | null }> = ({ earlier, viewport }) => {
  const anchor = useRef<number | null>(null);
  const loaded = useAuiState((s) => s.thread.messages.length);

  // Older messages go on top and push everything down by their height. Measure
  // where the first message sat before the load, then put it back there.
  useEffect(() => {
    const first = viewport?.querySelector(MESSAGE_SELECTOR);
    if (anchor.current == null || !first) return;
    const shift = first.getBoundingClientRect().top - anchor.current;
    if (shift !== 0 && viewport) viewport.scrollTop += shift;
    anchor.current = null;
  }, [loaded, viewport]);

  return (
    <div data-slot="aui_thread-earlier" className="mb-3 flex justify-center">
      <button
        type="button"
        disabled={earlier.loading}
        aria-busy={earlier.loading}
        onClick={() => {
          anchor.current = viewport?.querySelector(MESSAGE_SELECTOR)?.getBoundingClientRect().top ?? null;
          earlier.onLoad();
        }}
        className={cn(
          ghostButton,
          "text-muted-foreground hover:text-foreground/90 rounded-full px-3 py-1 text-xs transition-colors disabled:opacity-60",
          earlier.loading && "animate-pulse motion-reduce:animate-none",
        )}
      >
        {i18n._({ id: "ui.Show earlier messages", message: "Show earlier messages" })}
      </button>
    </div>
  );
};

const ThreadMessage: FC = () => {
  const { MessageBefore } = useContext(ThreadComponentsContext);
  return (
    <>
      {MessageBefore ? <MessageBefore /> : null}
      <ThreadMessageBody />
    </>
  );
};

const ThreadMessageBody: FC = () => {
  const { AssistantMessage: AssistantMessageComponent = AssistantMessage } =
    useContext(ThreadComponentsContext);
  const role = useAuiState((s) => s.message.role);
  const isEditing = useAuiState((s) => s.message.composer.isEditing);
  const isSpoken = useAuiState((s) => s.message.metadata.modality === "voice");

  if (isEditing) return <EditComposer />;
  if (isSpoken) return <SpokenMessage />;
  if (role === "user") return <UserMessage />;
  return <AssistantMessageComponent />;
};

type VoiceRunPosition = "single" | "start" | "middle" | "end";

const useVoiceRunPosition = (): VoiceRunPosition =>
  useAuiState((s) => {
    const before =
      s.thread.messages[s.message.index - 1]?.metadata.modality === "voice";
    const after =
      s.thread.messages[s.message.index + 1]?.metadata.modality === "voice";
    if (before) return after ? "middle" : "end";
    return after ? "start" : "single";
  });

const SpokenText: TextMessagePartComponent = ({ text }) => (
  <p className="aui-spoken-message-text m-0">{text}</p>
);

const SpokenMessage: FC = () => {
  const role = useAuiState((s) => s.message.role);
  const position = useVoiceRunPosition();
  const isSpeaking = useAuiState(
    (s) =>
      s.message.role === "assistant" && s.message.status?.type === "running",
  );
  const opensExchange = position === "start" || position === "single";

  return (
    <MessagePrimitive.Root
      data-slot="aui_spoken-message-root"
      data-role={role}
      data-voice-run={position}
      className={cn(
        "aui-spoken-message bg-muted/40 mx-2 px-3 py-1.5 [contain-intrinsic-size:auto_48px] [content-visibility:auto]",
        position === "single" && "rounded-xl py-2",
        position === "start" && "rounded-t-xl pt-2",
        position === "middle" && "-mt-6",
        position === "end" && "-mt-6 rounded-b-xl pb-2",
      )}
    >
      {opensExchange && (
        <div
          data-slot="aui_spoken-exchange-header"
          className="text-muted-foreground mb-1.5 flex items-center gap-1.5 text-xs"
        >
          <PhoneIcon className="size-3" aria-hidden />
          <span>{i18n._({ id: "ui.Voice conversation", message: "Voice conversation" })}</span>
        </div>
      )}
      <div
        data-slot="aui_spoken-message-content"
        className="text-foreground flex items-start gap-2 text-sm leading-relaxed"
      >
        <span className="text-muted-foreground mt-1 shrink-0" aria-hidden>
          {role === "user" ? (
            <MicIcon className="size-3.5" />
          ) : (
            <AudioLinesIcon className="size-3.5" />
          )}
        </span>
        <span className="sr-only">
          {role === "user" ? i18n._({ id: "ui.You said", message: "You said" }) : i18n._({ id: "ui.Assistant said", message: "Assistant said" })}
        </span>
        <div className="min-w-0 flex-1 wrap-break-word">
          <MessagePrimitive.Parts components={{ Text: SpokenText }} />
          {isSpeaking && (
            <span
              data-slot="aui_spoken-message-indicator"
              role="status"
              className="text-muted-foreground ms-1 animate-pulse font-sans"
              aria-label={i18n._({ id: "ui.Assistant is speaking", message: "Assistant is speaking" })}
            >
              ●
            </span>
          )}
        </div>
        <SpokenActionBar />
      </div>
    </MessagePrimitive.Root>
  );
};

// Shared by every ActionBarPrimitive.Copy in this file (SpokenActionBar,
// AssistantActionBar, UserActionBar) - the identical checkmark/copy icon
// swap, kept in one place rather than hand-copied at each call site.
const CopyIconSwap: FC = () => (
  <>
    <AuiIf condition={(s) => s.message.isCopied}>
      <CheckIcon className="animate-in zoom-in-50 fade-in duration-200 ease-out" />
    </AuiIf>
    <AuiIf condition={(s) => !s.message.isCopied}>
      <CopyIcon className="animate-in zoom-in-75 fade-in duration-150" />
    </AuiIf>
  </>
);

const SpokenActionBar: FC = () => {
  return (
    <ActionBarPrimitive.Root
      hideWhenRunning
      autohide="always"
      className="aui-spoken-action-bar text-muted-foreground flex shrink-0 gap-1"
    >
      <ActionBarPrimitive.Copy asChild>
        <TooltipIconButton tooltip={i18n._({ id: "ui.Copy", message: "Copy" })} className="size-6">
          <CopyIconSwap />
        </TooltipIconButton>
      </ActionBarPrimitive.Copy>
    </ActionBarPrimitive.Root>
  );
};

const ThreadScrollToBottom: FC<{ visible: boolean; onJump: () => void }> = ({ visible, onJump }) => {
  // Not ThreadPrimitive.ScrollToBottom: its own scroll can move an ancestor. The jump scrolls the viewport element only.
  return (
    <button
      type="button"
      data-slot="aui_jump-to-latest"
      hidden={!visible}
      onClick={onJump}
      className="aui-thread-scroll-to-bottom border-border bg-background text-foreground hover:bg-accent absolute z-10 inline-flex min-h-11 max-w-[calc(100%-1.5rem)] items-center gap-2 self-center rounded-full border px-4 text-sm font-medium shadow-md transition-[opacity,display] transition-discrete duration-(--motion-duration-base) ease-(--motion-ease-enter,ease-out) starting:opacity-0 [&[hidden]]:opacity-0 motion-reduce:transition-none"
      style={{ top: `calc(-3.5rem - var(--thread-scroll-to-bottom-offset, 0px))` }}
    >
      <ArrowDownIcon className="size-4 shrink-0" aria-hidden />
      <span className="truncate">{i18n._({ id: "ui.Jump to latest", message: "Jump to latest" })}</span>
    </button>
  );
};

const ThreadWelcome: FC = () => {
  const { welcomeGreeting } = useContext(ThreadComponentsContext);
  return (
    <div className="aui-thread-welcome-root mb-6 flex flex-col px-2">
      <p className="aui-thread-welcome-message-inner fade-in slide-in-from-bottom-1 animate-in fill-mode-both text-2xl font-medium tracking-tight duration-200">
        {welcomeGreeting ?? i18n._({ id: "ui.How can I help you today?", message: "How can I help you today?" })}
      </p>
    </div>
  );
};

// Screen finding (a new-chat composer visibly dropping a few pixels the
// moment someone types the first character): this row used to unmount
// entirely the instant the composer stopped being empty (the AuiIf at
// its call site used to gate on `s.composer.isEmpty` too, not just
// `isNewChatView`). ViewportFooter above lays its children out with
// `gap-4`, and this row sits last - unmounting it removes both its own
// content height AND the one `gap-4` unit before it, shrinking the
// footer. The whole welcome block (heading, message group, footer) is
// vertically centered while `isNewChatView` (`justify-center` on the
// block's own parent), so a block that suddenly gets shorter
// re-centers, and every element in it - including the heading and the
// composer, both well above this row - shifts down by exactly half of
// whatever height disappeared. Even with zero suggestion chips actually
// configured (this row's own content is 0px, nothing visible ever
// changes), the vanishing gap-4 alone is 16px, so the whole block
// dropped 8px on the very first keystroke; a household with real
// suggestion chips configured would have dropped even further. Fixed
// by keeping this row mounted for the whole new-chat view (so the
// footer's own height, and the gap before this row, never changes) and
// hiding only its own visible content once the composer has text -
// `invisible` rather than `hidden`, so it keeps its layout footprint
// instead of collapsing it away again. Proven with a real headless
// Playwright capture (getBoundingClientRect() before and after the
// first keystroke, unchanged) - happy-dom computes no real layout, so
// this file's own test below only proves the DOM-structure half.
//
// The row's own entrance animation (ThreadSuggestionItem's fade-in
// slide-in-from-bottom-2) used to replay every time the composer was
// cleared back to empty, because clearing it used to remount the whole
// row. Keeping the row itself permanently mounted would otherwise
// silently drop that replay - `replayKey` remounts just
// ThreadPrimitive.Suggestions (not the outer wrapper this fix depends
// on staying stable) each time the composer transitions back to empty,
// so the animation still replays exactly as before.
const composerHasText = (s: AssistantState) => !s.composer.isEmpty;

const ThreadSuggestions: FC = () => {
  const hasText = useAuiState(composerHasText);
  const replayKey = useRef(0);
  const wasHasText = useRef(hasText);
  if (wasHasText.current && !hasText) {
    replayKey.current += 1;
  }
  wasHasText.current = hasText;

  return (
    <div
      className={cn(
        "aui-thread-welcome-suggestions flex w-full flex-col",
        hasText && "invisible",
      )}
    >
      <ThreadPrimitive.Suggestions key={replayKey.current}>
        {() => <ThreadSuggestionItem />}
      </ThreadPrimitive.Suggestions>
    </div>
  );
};

const ThreadSuggestionItem: FC = () => {
  const engine = useEngineDown();
  return (
    <div className="aui-thread-welcome-suggestion-display fade-in slide-in-from-bottom-2 animate-in fill-mode-both duration-200">
      <SuggestionPrimitive.Trigger send asChild>
        <button
          type="button"
          disabled={engine.down}
          className="aui-thread-welcome-suggestion group hover:bg-foreground/[0.03] focus-visible:ring-ring/50 flex w-full items-baseline gap-2.5 rounded-md px-2 py-2 text-start text-sm transition-colors outline-none focus-visible:ring-1 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none"
        >
          <span
            aria-hidden
            className="text-muted-foreground group-hover:text-foreground font-mono text-xs transition-colors motion-reduce:transition-none"
          >
            {">"}
          </span>
          <span className="min-w-0 flex-1 truncate">
            <SuggestionPrimitive.Title className="aui-thread-welcome-suggestion-text-1 text-foreground" />{" "}
            <SuggestionPrimitive.Description className="aui-thread-welcome-suggestion-text-2 text-muted-foreground empty:hidden" />
          </span>
          {engine.down ? <span className="sr-only">{engine.label(i18n._({ id: "ui.Unavailable", message: "Unavailable" }))}</span> : null}
        </button>
      </SuggestionPrimitive.Trigger>
    </div>
  );
};

// Compact density: an empty or one-line composer is one row; once the text
// wraps the shell is marked `data-multiline` and the text takes its own row
// above the controls. It returns to one row only when the text is cleared, so
// a line that fits the wider row never flips the layout back and forth.
function useMultiline(shell: RefObject<HTMLElement | null>, enabled: boolean): boolean {
  const text = useAuiState((s) => s.composer.text);
  const dictating = useAuiState((s) => s.composer.dictation != null);
  const [multiline, setMultiline] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    if (!text) {
      setMultiline(false);
      return;
    }
    const field = shell.current?.querySelector("textarea");
    if (!field) return;
    const lineHeight = parseFloat(getComputedStyle(field).lineHeight) || 22;
    if (text.includes("\n") || field.scrollHeight > lineHeight * 1.5 + 26) setMultiline(true);
  }, [text, dictating, enabled, shell]);
  return enabled && multiline;
}

/** The kit's own text field, for a caller whose `ComposerInputOverride` has to
 * render the real input (a draft restore, a waveform beside it) and keeps its
 * look: it carries the kit's classes, and the compact density sizes it. */
export const ComposerInputField: FC<ComponentProps<typeof ComposerPrimitive.Input>> = ({ className, placeholder, submitOnEnter: _submitOnEnter, ...props }) => {
  // ONE-COMPOSER: with `composerModes` the field is the unified panel's large borderless field, and the picked mode's placeholder wins
  // (also for a host `ComposerInputOverride` that renders this field, so the host never has to know the mode).
  const { composerModes, composerVariant, composerDensity, composerSuggestion, composerPasteCard } = useContext(ThreadComponentsContext);
  const aui = useAui();
  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    props.onPaste?.(event);
    if (!composerPasteCard || event.defaultPrevented || event.clipboardData.files.length > 0) return;
    const pasted = event.clipboardData.getData("text/plain");
    if (!isLongPaste(pasted)) return;
    event.preventDefault();
    void aui.composer().addAttachment(pastedTextAttachment(pasted));
  };
  const offered = useAuiState((s) => (composerSuggestion && !s.thread.isRunning && !s.thread.isEmpty ? s.thread.suggestions[0]?.prompt : undefined));
  const typed = useAuiState((s) => s.composer.text !== "" || s.composer.dictation != null);
  const [dismissed, setDismissed] = useState<string | undefined>(undefined);
  useEffect(() => { if (typed && offered) setDismissed(offered); }, [typed, offered]);
  const ghost = !typed && offered !== dismissed ? offered : undefined;
  const unified = Boolean(composerModes) && composerVariant !== "pill" && composerDensity !== "compact";
  const mode = composerModes && composerVariant !== "pill" ? (composerModes.modes.find((m) => m.id === composerModes.mode) ?? composerModes.modes[0]) : undefined;
  const shown = mode?.placeholder ?? placeholder;
  const fade = usePlaceholderFade(shown);
  const coarsePointer = useMediaQuery("(pointer: coarse)");
  const input = (
    <ComposerPrimitive.Input
      rows={1}
      enterKeyHint="send"
      submitMode={coarsePointer ? "none" : "enter"}
      aria-label={i18n._({ id: "ui.Message input", message: "Message input" })}
      {...props}
      onPaste={onPaste}
      placeholder={ghost ?? shown}
      data-placeholder-fade={fade}
      data-suggestion={ghost ? "" : undefined}
      onKeyDown={(event) => {
        props.onKeyDown?.(event);
        if (!ghost || event.defaultPrevented || event.key !== "ArrowRight" || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        aui.composer().setText(ghost);
      }}
      className={cn(
        composerSuggestion && "placeholder:overflow-hidden placeholder:text-ellipsis placeholder:whitespace-nowrap",
        "aui-composer-input caret-primary placeholder:text-muted-foreground max-h-48 min-h-10 w-full resize-none bg-transparent px-2.5 py-1 text-base leading-6 outline-none",
        unified && "min-h-[4.5rem] px-1 text-xl leading-8 md:text-xl",
        className,
      )}
    />
  );
  if (!composerSuggestion) return input;
  // The wrapper stays whether or not a suggestion shows, so the text field is never remounted under the person's cursor.
  return (
    <div data-slot="composer-field" className="relative flex min-w-0 flex-1">
      {input}
      {ghost && coarsePointer ? (
        <button type="button" data-slot="composer-suggestion" aria-label={i18n._({ id: "ui.Use suggestion: {text}", message: "Use suggestion: {text}", values: { text: ghost } })}
          className="absolute inset-y-0 left-0 max-w-full overflow-hidden px-2.5 text-base whitespace-nowrap opacity-0" onClick={() => aui.composer().setText(ghost)}>{ghost}</button>
      ) : null}
    </div>
  );
};

const Composer: FC<{ autoFocus: boolean; slashCommands?: readonly ThreadSlashCommand[] }> = ({ autoFocus, slashCommands }) => {
  const { ComposerInputOverride, ComposerQuotePreview, ComposerNotice, ComposerFooterEnd, ComposerFooterStart, ComposerFooterLead, sendHeld: sendHeldProp, composerDensity, composerControls, composerUnderRow, composerContext, composerVariant, composerNoticeLayout, composerNoticeReserve, composerPlaceholder, composerTourId, composerModes, dictationNote, ComposerHoldLine } = useContext(ThreadComponentsContext);
  const dictating = useAuiState((st) => st.composer.dictation != null);
  const aui = useAui();
  const text = useAuiState((st) => st.composer.text);
  const currentMode = composerModes ? (composerModes.modes.find((m) => m.id === composerModes.mode) ?? composerModes.modes[0]) : undefined;
  const slots = currentMode?.references ?? [];
  const chips = currentMode?.chips ?? [];
  const presets = currentMode?.presets;
  const rowOpen = slots.length > 0 || chips.length > 0 || Boolean(presets?.chips.length);
  const tools = currentMode?.tools ?? [];
  const engineDownNow = useEngineDown().down;
  const sendHeld = sendHeldProp || engineDownNow;
  const shellRef = useRef<HTMLDivElement>(null);
  const [aboveInputRegion, setAboveInputRegion] = useState<HTMLDivElement | null>(null);
  const multiline = useMultiline(shellRef, composerDensity === "compact");
  // The unified panel (large field, 30px radius) is the default look with modes; compact density wins over it and keeps the modes' chips in the one slim row.
  const unified = Boolean(composerModes) && composerVariant !== "pill" && composerDensity !== "compact";
  return (
    <ComposerPrimitive.Unstable_TriggerPopoverRoot>
    <ComposerPrimitive.Root data-tour={composerTourId} className="aui-composer-root relative flex w-full flex-col">
      {slashCommands?.length ? <ComposerSlashCommands commands={slashCommands} removeOnExecute /> : null}
      {(composerUnderRow || (composerModes?.placement === "footer" && composerModes.footerAlign === "split")) && ComposerNotice ? (
        <div data-slot="aui_composer-notice" data-place="above" className="text-muted-foreground w-full whitespace-normal px-2.5 pb-1.5 text-xs leading-5 empty:hidden"><ComposerNotice /></div>
      ) : null}
      <ComposerPrimitive.AttachmentDropzone asChild>
        <DraftRestoreRegionContext.Provider value={aboveInputRegion}>
          <div
            ref={shellRef}
            data-slot="aui_composer-shell"
            data-density={composerDensity}
            data-controls={composerControls}
            data-composer-variant={composerVariant}
            data-unified={unified ? "true" : undefined}
            style={unified ? ({ "--composer-radius": "var(--composer-unified-radius, 30px)", "--composer-padding": "20px" } as CSSProperties) : undefined}
            data-multiline={multiline ? "" : undefined}
            className={cn(unified ? "surface-float [--elev-2-radius:var(--composer-unified-radius,30px)] flex w-full cursor-text flex-col gap-2 p-(--composer-padding) transition-[border-color] data-[dragging=true]:border-ring" : cn("border-foreground/10 focus-within:border-foreground/25 data-[dragging=true]:border-ring flex w-full cursor-text border bg-(--composer-bg) transition-[border-color]", composerVariant === "pill" ? "items-center gap-1 rounded-full p-1" : "flex-col gap-2 rounded-(--composer-radius) p-(--composer-padding)"), "data-[dragging=true]:border-dashed data-[dragging=true]:bg-[color-mix(in_oklab,var(--color-accent)_50%,var(--color-background))]")}
          >
            {composerVariant !== "pill" ? <ComposerAttachments /> : null}
            {composerVariant !== "pill" && ComposerQuotePreview ? <ComposerQuotePreview /> : null}
            <div
              ref={setAboveInputRegion}
              data-slot="composer-above-input"
              aria-live="polite"
            />
            {composerVariant === "pill" ? <>
              <AuiIf condition={(s) => s.composer.dictation == null}>
                <ComposerPrimitive.Dictate asChild>
                <TooltipIconButton tooltip={i18n._({ id: "ui.Voice input", message: "Voice input" })} side="top" type="button" variant="ghost" size="icon" className="size-9 shrink-0 rounded-full" aria-label={i18n._({ id: "ui.Start voice input", message: "Start voice input" })}><MicIcon aria-hidden="true" className="size-4" /></TooltipIconButton>
                </ComposerPrimitive.Dictate>
              </AuiIf>
              <AuiIf condition={(s) => s.composer.dictation != null}>
                <ComposerPrimitive.StopDictation asChild><TooltipIconButton tooltip={i18n._({ id: "ui.Stop dictation", message: "Stop dictation" })} side="top" type="button" variant="ghost" size="icon" className="size-9 shrink-0 rounded-full" aria-label={i18n._({ id: "ui.Stop dictation", message: "Stop dictation" })}><SquareIcon aria-hidden="true" className="size-4" /></TooltipIconButton></ComposerPrimitive.StopDictation>
              </AuiIf>
            </> : null}
            {composerModes && composerVariant !== "pill" && composerModes.modes.some((m) => (m.references?.length ?? 0) > 0 || m.presets) ? (
              <ComposerModeZone modeId={currentMode?.id ?? ""} open={rowOpen} className="data-[open=false]:-mb-5">
                <div data-slot="composer-mode-row" className="flex min-w-0 flex-wrap items-center gap-2">
                  <ComposerSlots slots={slots} />
                  {presets ? <div className="ml-auto shrink-0"><ComposerPresetsButton presets={presets} /></div> : null}
                </div>
              </ComposerModeZone>
            ) : null}
            {composerModes && composerVariant !== "pill" ? (
              <div data-slot="composer-input-row" className="flex min-w-0 items-start gap-1">
                <div className="min-w-0 flex-1">
                  {ComposerInputOverride ? <ComposerInputOverride /> : (
                    <ComposerInputField
                      placeholder={composerPlaceholder ?? i18n._({ id: "ui.Send a message...", message: "Send a message..." })}
                      autoFocus={autoFocus}
                      submitMode={sendHeld ? "none" : undefined}
                    />
                  )}
                </div>
                <ComposerFieldTools tools={tools} hasText={text.trim() !== ""} reasons={currentMode?.toolDisabledReasons} onTool={(tool) => { if (composerModes.onTool) composerModes.onTool(tool, currentMode!.id); else if (tool === "clear") aui.composer().setText(""); }} />
              </div>
            ) : ComposerInputOverride && composerVariant !== "pill" ? (
              <ComposerInputOverride />
            ) : (
              <ComposerInputField
                placeholder={composerPlaceholder ?? i18n._({ id: "ui.Send a message...", message: "Send a message..." })}
                autoFocus={autoFocus}
                submitMode={sendHeld ? "none" : undefined}
                className={composerVariant === "pill" ? "min-h-9 flex-1 px-2 text-sm" : undefined}
              />
            )}
            <ComposerAction pill={composerVariant === "pill"} />
          </div>
        </DraftRestoreRegionContext.Provider>
      </ComposerPrimitive.AttachmentDropzone>
      {dictating && dictationNote ? <p data-slot="composer-dictation-note" role="status" className="text-muted-foreground px-2.5 pt-1 text-xs">{dictationNote}</p> : null}
      {composerUnderRow || (composerModes?.placement === "footer" && composerModes.footerAlign === "split") ? (
        <div data-slot="aui_composer-footer" data-align="split" data-row={composerUnderRow ? "under" : undefined} className="text-muted-foreground flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-0 px-1.5 text-xs leading-6">
          <div data-slot="aui_composer-footer-start" className="flex min-w-0 flex-wrap items-center gap-x-3">{ComposerFooterStart ? <ComposerFooterStart /> : null}</div>
          <div data-slot="aui_composer-footer-end" className="flex min-w-0 flex-wrap items-center justify-end gap-x-2">
            {ComposerFooterLead ? <ComposerFooterLead /> : null}
            {composerModes ? <ComposerFooterControls composerModes={composerModes} split /> : null}
            {ComposerFooterEnd ? <ComposerFooterEnd /> : null}
            {composerUnderRow && composerContext ? <ContextBar used={composerContext.used} window={composerContext.window} /> : null}
          </div>
        </div>
      ) : composerModes?.placement === "footer" && composerModes.footerAlign === "center" ? (
        <>
          {ComposerNotice ? <div data-slot="aui_composer-notice" className="text-muted-foreground w-full whitespace-normal px-2.5 text-center text-xs leading-5"><ComposerNotice /></div> : null}
          <div data-slot="aui_composer-footer" data-align="center" className="text-muted-foreground flex w-full flex-wrap items-center justify-center gap-x-1.5 gap-y-0 px-2.5 text-xs leading-6">
            {ComposerFooterStart ? <><ComposerFooterStart /><FooterDot /></> : null}
            <ComposerFooterControls composerModes={composerModes} dots />
            {ComposerFooterEnd ? <><FooterDot /><ComposerFooterEnd /></> : null}
          </div>
        </>
      ) : composerModes?.placement === "footer" ? (
        <div data-slot="aui_composer-footer" className="text-muted-foreground flex w-full flex-wrap items-center justify-end gap-x-3 gap-y-0 px-2.5 text-xs leading-6">
          {ComposerNotice ? <span data-slot="aui_composer-notice" className="min-w-0 flex-1 basis-0 truncate"><ComposerNotice /></span> : null}
          {ComposerFooterStart ? <ComposerFooterStart /> : null}
          <ComposerFooterControls composerModes={composerModes} />
          {ComposerFooterEnd ? <ComposerFooterEnd /> : null}
        </div>
      ) : (ComposerNotice || composerNoticeReserve) && (
        <div
          data-slot="aui_composer-notice"
          className={cn(
            "text-muted-foreground w-full px-2.5 text-xs",
            composerNoticeReserve
              ? composerNoticeLayout === "wrap" ? "min-h-6 whitespace-normal leading-5" : "h-6 truncate leading-6"
              : cn("leading-5", composerNoticeLayout === "wrap" ? "whitespace-normal" : "truncate"),
          )}
        >
          {ComposerNotice && <ComposerNotice />}
        </div>
      )}
      {ComposerHoldLine ? <div data-slot="aui_composer-hold" className="text-muted-foreground w-full px-2.5 pt-1 text-center text-xs leading-5 empty:hidden"><ComposerHoldLine /></div> : null}
    </ComposerPrimitive.Root>
    </ComposerPrimitive.Unstable_TriggerPopoverRoot>
  );
};

/** The quiet footer form of the mode pill and the Quality chip (`composerModes.placement: "footer"`). */
const ComposerFooterControls: FC<{ composerModes: ThreadComposerModes; dots?: boolean; split?: boolean }> = ({ composerModes, dots = false, split = false }) => {
  const mode = composerModes.modes.find((m) => m.id === composerModes.mode) ?? composerModes.modes[0];
  const pill = composerModes.modes.length > 1;
  if (split) {
    // The split row: the level first, then the mode. One level on offer is no choice, so it shows as plain words; one mode likewise.
    const quality = composerModes.quality;
    const single = quality && quality.options.length === 1 ? quality.options[0] : undefined;
    return (
      <>
        {single ? <span data-slot="composer-quality-text" className="px-1.5">{single.label}</span> : quality ? <ComposerChips quiet chips={mode?.chips ?? []} quality={qualityChipFor(quality)} /> : <ComposerChips quiet chips={mode?.chips ?? []} />}
        {pill ? <ComposerModePill quiet modes={composerModes.modes} mode={composerModes.mode} onModeChange={composerModes.onModeChange} /> : mode?.label ? <span data-slot="composer-mode-text" className="px-1.5">{mode.label}</span> : null}
      </>
    );
  }
  const chips = (mode?.chips?.length ?? 0) > 0 || composerModes.quality !== undefined;
  const facts = composerModes.facts && composerModes.facts.length > 0;
  return (
    <>
      {pill ? <ComposerModePill quiet modes={composerModes.modes} mode={composerModes.mode} onModeChange={composerModes.onModeChange} /> : null}
      {dots && pill && chips ? <FooterDot /> : null}
      <ComposerChips quiet chips={mode?.chips ?? []} quality={qualityChipFor(composerModes.quality)} />
      {dots && facts && (pill || chips) ? <FooterDot /> : null}
      {facts ? (
        <span data-slot="composer-facts" className="text-supporting text-muted-foreground">
          {composerModes.facts!.join(" \u00b7 ")}
        </span>
      ) : null}
    </>
  );
};

/** The quiet separator between the pieces of a centred footer line. */
const FooterDot: FC = () => <span aria-hidden="true" data-slot="aui_composer-footer-dot" className="text-muted-foreground">{"\u00b7"}</span>;

/** The mode pill and the mode's chips, in the leading group after "+": one bottom row, the chips scrolling sideways on a phone. */
const ComposerModeLeading: FC<{ composerModes: ThreadComposerModes }> = ({ composerModes }) => {
  const mode = composerModes.modes.find((m) => m.id === composerModes.mode) ?? composerModes.modes[0];
  return (
    <>
      {composerModes.modes.length > 1 ? <ComposerModePill modes={composerModes.modes} mode={composerModes.mode} onModeChange={composerModes.onModeChange} /> : null}
      <div key={mode?.id} className="motion-fade min-w-0 flex-1 sm:flex-none">
        <ComposerChips chips={mode?.chips ?? []} quality={qualityChipFor(composerModes.quality)} />
      </div>
    </>
  );
};

/** Cancel or send a running dictation. Both stop it first, so the last words arrive: cancel then puts the earlier text back, send then sends. */
function useDictationFinish() {
  const aui = useAui();
  const dictating = useAuiState((s) => s.composer.dictation != null);
  const before = useRef("");
  const next = useRef<"cancel" | "send" | null>(null);
  useEffect(() => {
    if (dictating) { before.current = aui.composer().getState().text; next.current = null; return; }
    const wanted = next.current;
    next.current = null;
    if (wanted === "cancel") aui.composer().setText(before.current);
    else if (wanted === "send") aui.composer().send();
  }, [dictating, aui]);
  const finish = (how: "cancel" | "send") => () => { next.current = how; aui.composer().stopDictation(); };
  return { cancel: finish("cancel"), send: finish("send") };
}

const ComposerAction: FC<{ pill?: boolean }> = ({ pill = false }) => {
  const { ComposerExtra, ComposerAddAttachmentOverride, ComposerExtraEnd, composerModes, sendHeld: sendHeldProp, sendButtonTourId, composerUnderRow } = useContext(ThreadComponentsContext);
  const engineDownNow = useEngineDown().down;
  const sendHeld = sendHeldProp || engineDownNow;
  const dictation = useDictationFinish();
  if (pill) return <div className="flex shrink-0 items-center gap-1">
    <AuiIf condition={(s) => !s.thread.isRunning || s.thread.voice !== undefined}>
      {sendHeld ? <TooltipIconButton tooltip={i18n._({ id: "ui.Send message", message: "Send message" })} side="top" type="button" variant="default" size="icon" className="size-9 rounded-full" data-tour={sendButtonTourId} aria-label={i18n._({ id: "ui.Send message", message: "Send message" })} disabled><ArrowUpIcon aria-hidden="true" className="size-4" /></TooltipIconButton> : <ComposerPrimitive.Send asChild><TooltipIconButton tooltip={i18n._({ id: "ui.Send message", message: "Send message" })} side="top" type="button" variant="default" size="icon" className="size-9 rounded-full" data-tour={sendButtonTourId} aria-label={i18n._({ id: "ui.Send message", message: "Send message" })}><ArrowUpIcon aria-hidden="true" className="size-4" /></TooltipIconButton></ComposerPrimitive.Send>}
    </AuiIf>
    <AuiIf condition={(s) => s.thread.isRunning && s.thread.voice === undefined}>
      <ComposerPrimitive.Cancel asChild><Button type="button" variant="default" size="icon" className="size-9 rounded-full" aria-label={i18n._({ id: "ui.Stop generating", message: "Stop generating" })}><SquareIcon aria-hidden="true" className="size-4 fill-current" /></Button></ComposerPrimitive.Cancel>
    </AuiIf>
  </div>;
  return (
    <div className="aui-composer-action-wrapper relative flex min-w-0 items-center justify-between gap-2">
      <div className={cn("flex items-center gap-1.5", composerModes && "min-w-0 flex-1")}>
        {ComposerAddAttachmentOverride ? <ComposerAddAttachmentOverride /> : <ComposerAddAttachment />}
        {composerModes && composerModes.placement !== "footer" && !composerUnderRow ? <ComposerModeLeading composerModes={composerModes} /> : null}
        {ComposerExtra && <ComposerExtra />}
      </div>
      <div className="flex items-center gap-1.5">
        {ComposerExtraEnd && <ComposerExtraEnd />}
        <AuiIf condition={(s) => s.thread.capabilities.dictation}>
          <AuiIf condition={(s) => s.composer.dictation == null}>
            <ComposerPrimitive.Dictate asChild>
              <TooltipIconButton
                tooltip={i18n._({ id: "ui.Voice input", message: "Voice input" })}
                side="bottom"
                type="button"
                variant="ghost"
                size="icon"
                className="aui-composer-dictate text-muted-foreground hover:text-foreground size-7 rounded-full"
                aria-label={i18n._({ id: "ui.Start voice input", message: "Start voice input" })}
                aria-pressed={false}
              >
                <MicIcon className="aui-composer-dictate-icon size-4" />
              </TooltipIconButton>
            </ComposerPrimitive.Dictate>
          </AuiIf>
          <AuiIf condition={(s) => s.composer.dictation != null}>
            <TooltipIconButton tooltip={i18n._({ id: "ui.Cancel dictation", message: "Cancel dictation" })} side="bottom" type="button" variant="ghost" size="icon" className="aui-composer-cancel-dictation text-muted-foreground size-7 rounded-full" aria-label={i18n._({ id: "ui.Cancel dictation", message: "Cancel dictation" })} onClick={dictation.cancel}>
              <XIcon aria-hidden="true" className="size-4" />
            </TooltipIconButton>
            <ComposerPrimitive.StopDictation asChild>
              <TooltipIconButton
                tooltip={i18n._({ id: "ui.Stop dictation", message: "Stop dictation" })}
                side="bottom"
                type="button"
                variant="default"
                size="icon"
                className="aui-composer-stop-dictation size-7 rounded-full"
                aria-label={i18n._({ id: "ui.Stop voice input", message: "Stop voice input" })}
                aria-pressed={true}
              >
                <SquareIcon className="aui-composer-stop-dictation-icon size-3.5 animate-pulse fill-current" />
              </TooltipIconButton>
            </ComposerPrimitive.StopDictation>
          </AuiIf>
        </AuiIf>
        <AuiIf condition={(s) => s.composer.dictation != null && !s.thread.isRunning}>
          <TooltipIconButton tooltip={i18n._({ id: "ui.Send dictation", message: "Send dictation" })} side="bottom" type="button" variant="default" size="icon" className="aui-composer-send size-7 rounded-full" aria-label={i18n._({ id: "ui.Send dictation", message: "Send dictation" })} disabled={sendHeld} onClick={dictation.send}>
            <ArrowUpIcon aria-hidden="true" className="aui-composer-send-icon size-4" />
          </TooltipIconButton>
        </AuiIf>
        <AuiIf
          condition={(s) => s.composer.dictation == null && (!s.thread.isRunning || s.thread.voice !== undefined)}
        >
          {sendHeld ? (
            <TooltipIconButton
              tooltip={i18n._({ id: "ui.Send message", message: "Send message" })}
              side="bottom"
              type="button"
              variant="default"
              size="icon"
              className="aui-composer-send size-7 rounded-full"
              data-tour={sendButtonTourId}
              aria-label={i18n._({ id: "ui.Send message", message: "Send message" })}
              disabled
            >
              <ArrowUpIcon className="aui-composer-send-icon size-4" />
            </TooltipIconButton>
          ) : (
            <ComposerPrimitive.Send asChild>
              <TooltipIconButton
                tooltip={i18n._({ id: "ui.Send message", message: "Send message" })}
                side="bottom"
                type="button"
                variant="default"
                size="icon"
                className="aui-composer-send size-7 rounded-full"
                data-tour={sendButtonTourId}
                aria-label={i18n._({ id: "ui.Send message", message: "Send message" })}
              >
                <ArrowUpIcon className="aui-composer-send-icon size-4" />
              </TooltipIconButton>
            </ComposerPrimitive.Send>
          )}
        </AuiIf>
        <AuiIf
          condition={(s) => s.thread.isRunning && s.thread.voice === undefined}
        >
          <ComposerPrimitive.Cancel asChild>
            <Button
              type="button"
              variant="default"
              size="icon"
              className="aui-composer-cancel size-7 rounded-full"
              aria-label={i18n._({ id: "ui.Stop generating", message: "Stop generating" })}
            >
              <SquareIcon className="aui-composer-cancel-icon size-3.5 fill-current" />
            </Button>
          </ComposerPrimitive.Cancel>
        </AuiIf>
      </div>
    </div>
  );
};

const DefaultMessageError: FC = () => {
  return (
    <MessagePrimitive.Error>
      <ErrorPrimitive.Root className="aui-message-error-root border-destructive bg-destructive/10 text-destructive dark:bg-destructive/5 mt-2 rounded-md border p-3 text-sm">
        <ErrorPrimitive.Message className="aui-message-error-message line-clamp-2" />
      </ErrorPrimitive.Root>
    </MessagePrimitive.Error>
  );
};

const MessageError: FC = () => {
  const { MessageError: Custom } = useContext(ThreadComponentsContext);
  return Custom ? <Custom /> : <DefaultMessageError />;
};

const AssistantMessage: FC = () => {
  const messageParts = useAuiState((s) => s.message.parts) as readonly { type: string; toolName?: string }[];
  const {
    markdown,
    ToolFallback: ToolFallbackComponent = ToolFallback,
    ToolGroup,
    ReasoningGroup,
    TaskGroup: TaskGroupComponent,
    ungroupedTools,
    toolGroupLabel,
    AssistantMessageFooterExtra,
    Indicator,
    speakerMarker,
    replyFace,
  } = useContext(ThreadComponentsContext);
  const speaker = useAuiState((s) => s.message.metadata.custom?.answered_by as SpeakerMarkerAnsweredBy | null | undefined);
  const marker = useAuiState((s) => {
    const current = s.message.metadata.custom?.answered_by as SpeakerMarkerAnsweredBy | null | undefined;
    if ((!speakerMarker && !replyFace) || !current) return false;
    const previous = s.thread.messages.slice(0, s.message.index).reverse().find((message) => message.role === "assistant")?.metadata.custom?.answered_by as SpeakerMarkerAnsweredBy | null | undefined;
    return current.via === "mention" || (previous ? previous.companion_id !== current.companion_id : !speakerMarker?.changesOnly && current.companion_id !== "default");
  });
  const messageStatus = useAuiState((s) => s.message.status);
  const messageId = useAuiState((s) => s.message.id);
  const lastRunningAssistantId = useAuiState((s) => [...s.thread.messages].reverse().find((message) => message.role === "assistant" && message.status?.type === "running")?.id);
  const clips = speaker && replyFace?.clips?.(speaker);
  const live = !!replyFace && messageStatus?.type === "running" && messageId === lastRunningAssistantId && !!clips;
  const [reducedMotion, setReducedMotion] = useState(false);
  const [clipFailed, setClipFailed] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);
  const portrait = speaker && replyFace?.portrait(speaker);
  const plainGroupBy = useMemo(() => withMemoKey(groupByFor(ungroupedTools), `groupByFor:${JSON.stringify(ungroupedTools ?? [])}`), [ungroupedTools]);
  const taskGroupBy = useMemo(() => {
    const fn = (part: Parameters<typeof messageGroupBy>[0], context?: Parameters<typeof messageGroupBy>[1]): readonly ThreadGroupKey[] => {
      const path = plainGroupBy(part, context);
      return part.type === "tool-call" &&
        part.messages !== undefined &&
        path.length > 0 &&
        !context?.toolUIs?.[part.toolName]?.length
        ? TASK_GROUP_PATH
        : path;
    };
    return withMemoKey(fn, `taskAwareGroupBy:${JSON.stringify(ungroupedTools ?? [])}`);
  }, [plainGroupBy, ungroupedTools]);
  const groupBy = TaskGroupComponent ? taskGroupBy : plainGroupBy;

  const ACTION_BAR_PT = "pt-1.5";
  // Keep the action bar inside the contained root's paint box, then cancel its reserved space in flow.
  const ACTION_BAR_HEIGHT = `min-h-7.5 ${ACTION_BAR_PT}`;

  return (
    <MessagePrimitive.Root
      data-slot="aui_assistant-message-root"
      data-role="assistant"
      className="fade-in slide-in-from-bottom-1 animate-in relative -mb-7.5 pb-7.5 duration-150 [contain-intrinsic-size:auto_200px] [content-visibility:auto]"
    >
      {replyFace && speaker ? <>
        {marker ? <div data-slot="aui_reply-face-divider" className="border-border mx-2 mb-2 border-t pt-2 text-muted-foreground text-xs">
          {speaker.via === "mention" ? replyFace.joinedLabel(speaker.name) : null}
        </div> : null}
        <div data-slot="aui_reply-face-row" className="flex items-center gap-2 px-2 pb-1 text-sm">
          {live && !reducedMotion && !clipFailed ? <CompanionAvatar name={speaker.name} clips={clips!} size="xs" wanted={{ thinking: true, speaking: replyFace.speakingMessageId === messageId }} onFail={() => setClipFailed(true)} /> : <ReplyPortrait speaker={speaker} portrait={portrait || undefined} />}
          <span className="font-medium text-foreground">{speaker.name}</span>
        </div>
      </> : marker && speaker && speakerMarker ? (
        <SpeakerMarker speaker={speaker} joinedLabel={speaker.via === "mention" ? speakerMarker!.joinedLabel(speaker.name) : undefined} fallbackPoster={speakerMarker!.fallbackPoster?.(speaker)} />
      ) : null}
      <div
        data-slot="aui_assistant-message-content"
        className="text-foreground px-2 text-[length:var(--aui-message-font-size,inherit)] leading-[var(--aui-message-line-height,1.625)] wrap-break-word"
      >
        <MessagePrimitive.GroupedParts groupBy={groupBy}>
          {({ part, children }) => {
            switch (part.type) {
              case "group-chainOfThought":
                return <div data-slot="aui_chain-of-thought">{children}</div>;
              case "group-task":
                return TaskGroupComponent ? (
                  <TaskGroupComponent group={part} />
                ) : null;
              case "group-tool":
                if (ToolGroup) {
                  return <ToolGroup group={part}>{children}</ToolGroup>;
                }
                return (
                  <ToolGroupRoot variant="ghost">
                    <ToolGroupTrigger
                      count={part.indices.length}
                      active={part.status.type === "running"}
                      label={toolGroupLabel?.(part, part.indices.map((i) => messageParts[i]).filter((p): p is { type: string; toolName?: string } => p !== undefined))}
                    />
                    <ToolGroupContent>{children}</ToolGroupContent>
                  </ToolGroupRoot>
                );
              case "group-reasoning": {
                if (ReasoningGroup) {
                  return (
                    <ReasoningGroup group={part}>{children}</ReasoningGroup>
                  );
                }
                const running = part.status.type === "running";
                return (
                  <ReasoningRoot streaming={running}>
                    <ReasoningTrigger active={running} />
                    <ReasoningContent aria-busy={running}>
                      <ReasoningText>{children}</ReasoningText>
                    </ReasoningContent>
                  </ReasoningRoot>
                );
              }
              case "text": {
                return <MarkdownText {...markdown} />;
              }
              case "reasoning":
                return <Reasoning {...part} />;
              case "tool-call":
                return part.toolUI ?? <ToolFallbackComponent {...part} />;
              case "data":
                return part.dataRendererUI;
              case "file":
                return (
                  <div data-slot="aui_assistant-message-file" className="py-1">
                    <File {...part} />
                  </div>
                );
              case "image":
                return (
                  <div data-slot="aui_assistant-message-image" className="py-1">
                    <Image {...part} />
                  </div>
                );
              case "indicator":
                return Indicator ? (
                  <Indicator />
                ) : (
                  <ThinkingIndicator
                    data-slot="aui_assistant-message-indicator"
                    role="status"
                    aria-live="polite"
                    label={i18n._({ id: "ui.Thinking…", message: "Thinking…" })}
                  />
                );
              default:
                return null;
            }
          }}
        </MessagePrimitive.GroupedParts>
        <MessageError />
      </div>

      <div
        data-slot="aui_assistant-message-footer"
        className={cn("ms-2 flex items-center last:mb-[calc(-1*var(--aui-message-action-bar-overlap,0px))]", ACTION_BAR_HEIGHT)}
      >
        <BranchPicker />
        <AssistantListen />
        <AssistantActionBar />
      </div>
      {AssistantMessageFooterExtra ? <AssistantMessageFooterExtra /> : null}
    </MessagePrimitive.Root>
  );
};

/** PHONE-VARIANTS-01: the quiet always-visible "Listen" under an answer. Only drawn when the host sets `assistantListen: "always"`. */
const AssistantListen: FC = () => {
  const { assistantListen } = useContext(ThreadComponentsContext);
  if (assistantListen !== "always") return null;
  const cls = "aui-assistant-listen text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 me-2 inline-flex items-center gap-1 rounded-md px-1 text-xs outline-none focus-visible:ring-1";
  return (
    <AuiIf condition={(s) => s.thread.capabilities.speech}>
      <AuiIf condition={(s) => s.message.speech == null}>
        <ActionBarPrimitive.Speak asChild>
          <button type="button" data-slot="aui_assistant-listen" className={cls}>{i18n._({ id: "ui.Listen", message: "Listen" })}</button>
        </ActionBarPrimitive.Speak>
      </AuiIf>
      <AuiIf condition={(s) => s.message.speech != null}>
        <ActionBarPrimitive.StopSpeaking asChild>
          <button type="button" data-slot="aui_assistant-listen" data-speaking="" className={cls}>{i18n._({ id: "ui.Stop listening", message: "Stop listening" })}</button>
        </ActionBarPrimitive.StopSpeaking>
      </AuiIf>
    </AuiIf>
  );
};

const INLINE_LISTEN = "aui-assistant-listen-inline text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-xs outline-none focus-visible:ring-1";

const MORE_MENU_CONTENT_CLASS =
  "aui-action-bar-more-content bg-popover text-popover-foreground data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=closed]:animate-out data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-50 min-w-[8rem] overflow-hidden rounded-xl border p-1.5";

const AssistantActionBar: FC = () => {
  const { AssistantMoreItems, AssistantActionBarExtra, assistantActionBarAutohide = "not-last", assistantListen } = useContext(
    ThreadComponentsContext,
  );
  const engine = useEngineDown();
  return (
    <ActionBarPrimitive.Root
      hideWhenRunning
      autohide={assistantActionBarAutohide}
      className="aui-assistant-action-bar-root text-muted-foreground min-h-[var(--aui-assistant-action-bar-min-height,auto)] animate-in fade-in col-start-3 row-start-2 -ms-1 flex gap-1 duration-200"
    >
      <ActionBarPrimitive.Copy asChild>
        <TooltipIconButton tooltip={i18n._({ id: "ui.Copy", message: "Copy" })}>
          <CopyIconSwap />
        </TooltipIconButton>
      </ActionBarPrimitive.Copy>
      {assistantListen === "inline" ? (
        <AuiIf condition={(s) => s.thread.capabilities.speech && s.message.content.some((part) => part.type === "text" && part.text.trim() !== "")}>
          <AuiIf condition={(s) => s.message.speech == null}>
            <ActionBarPrimitive.Speak asChild>
              <button type="button" data-slot="aui_assistant-listen-inline" className={INLINE_LISTEN}><Volume2Icon aria-hidden className="size-4" />{i18n._({ id: "ui.Listen", message: "Listen" })}</button>
            </ActionBarPrimitive.Speak>
          </AuiIf>
          <AuiIf condition={(s) => s.message.speech != null}>
            <ActionBarPrimitive.StopSpeaking asChild>
              <button type="button" data-slot="aui_assistant-listen-inline" data-speaking="" className={INLINE_LISTEN}><SquareIcon aria-hidden className="size-3.5 fill-current" />{i18n._({ id: "ui.Stop listening", message: "Stop listening" })}</button>
            </ActionBarPrimitive.StopSpeaking>
          </AuiIf>
        </AuiIf>
      ) : null}
      <AuiIf condition={(s) => s.thread.capabilities.speech && assistantListen !== "always" && assistantListen !== "inline"}>
        <AuiIf condition={(s) => s.message.speech == null}>
          <ActionBarPrimitive.Speak asChild>
            <TooltipIconButton tooltip={i18n._({ id: "ui.Read aloud", message: "Read aloud" })}>
              <Volume2Icon />
            </TooltipIconButton>
          </ActionBarPrimitive.Speak>
        </AuiIf>
        <AuiIf condition={(s) => s.message.speech != null}>
          <ActionBarPrimitive.StopSpeaking asChild>
            <TooltipIconButton tooltip={i18n._({ id: "ui.Stop reading", message: "Stop reading" })}>
              <SquareIcon className="fill-current" />
            </TooltipIconButton>
          </ActionBarPrimitive.StopSpeaking>
        </AuiIf>
      </AuiIf>
      <AuiIf condition={(s) => s.thread.capabilities.feedback}>
        <ActionBarPrimitive.FeedbackPositive asChild>
          <TooltipIconButton
            tooltip={i18n._({ id: "ui.Helpful", message: "Helpful" })}
            className="data-[submitted=true]:bg-accent data-[submitted=true]:text-accent-foreground"
          >
            <ThumbsUpIcon />
          </TooltipIconButton>
        </ActionBarPrimitive.FeedbackPositive>
        <ActionBarPrimitive.FeedbackNegative asChild>
          <TooltipIconButton
            tooltip={i18n._({ id: "ui.Not helpful", message: "Not helpful" })}
            className="data-[submitted=true]:bg-accent data-[submitted=true]:text-accent-foreground"
          >
            <ThumbsDownIcon />
          </TooltipIconButton>
        </ActionBarPrimitive.FeedbackNegative>
      </AuiIf>
      <ActionBarPrimitive.Reload asChild disabled={engine.down}>
        <TooltipIconButton tooltip={engine.label(i18n._({ id: "ui.Refresh", message: "Refresh" }))}>
          <RefreshCwIcon />
        </TooltipIconButton>
      </ActionBarPrimitive.Reload>
      <ActionBarMorePrimitive.Root>
        <ActionBarMorePrimitive.Trigger asChild>
          <TooltipIconButton
            tooltip={i18n._({ id: "ui.More", message: "More" })}
            className="data-[state=open]:bg-accent"
          >
            <MoreHorizontalIcon />
          </TooltipIconButton>
        </ActionBarMorePrimitive.Trigger>
        <ActionBarMorePrimitive.Content
          side="bottom"
          align="start"
          sideOffset={6}
          className={MORE_MENU_CONTENT_CLASS}
        >
          <ActionBarPrimitive.ExportMarkdown asChild>
            <ActionBarMorePrimitive.Item className="aui-action-bar-more-item hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm outline-none select-none">
              <DownloadIcon className="size-4" />
              {i18n._({ id: "ui.Export as Markdown", message: "Export as Markdown" })}
            </ActionBarMorePrimitive.Item>
          </ActionBarPrimitive.ExportMarkdown>
          {AssistantMoreItems ? <AssistantMoreItems /> : null}
        </ActionBarMorePrimitive.Content>
      </ActionBarMorePrimitive.Root>
      {AssistantActionBarExtra ? <AssistantActionBarExtra /> : null}
    </ActionBarPrimitive.Root>
  );
};

const UserFilePart: FileMessagePartComponent = (part) => (
  <div data-slot="aui_user-message-file" className="py-1">
    <File {...part} />
  </div>
);

const UserImagePart: ImageMessagePartComponent = (part) => (
  <div data-slot="aui_user-message-image" className="py-1">
    <Image {...part} />
  </div>
);

const UserMessage: FC = () => {
  const { SelectionToolbar, userBubble } = useContext(ThreadComponentsContext);
  return (
    <MessagePrimitive.Root
      data-slot="aui_user-message-root"
      className="fade-in slide-in-from-bottom-1 animate-in grid auto-rows-auto grid-cols-[minmax(72px,1fr)_auto] content-start gap-y-2 px-2 duration-150 [contain-intrinsic-size:auto_200px] [content-visibility:auto] [&:where(>*)]:col-start-2 mb-[calc(-1*var(--aui-message-action-bar-overlap,0px))]"
      data-role="user"
    >
      <UserMessageAttachments />

      <MessagePrimitive.Quote>
        {(quote) => (
          <div data-slot="aui_user-message-quote" className="col-start-2 flex min-w-0 justify-end">
            <QuoteBlock.Root><QuoteBlock.Icon /><QuoteBlock.Text>{quote.text}</QuoteBlock.Text></QuoteBlock.Root>
          </div>
        )}
      </MessagePrimitive.Quote>

      <div className="aui-user-message-content-wrapper relative col-start-2 min-w-0">
        {/* CHAT-FIND-0923-04: `w-fit` (found live, home) - this div and
            the action-bar wrapper below are siblings inside this
            wrapper, which has no width of its own; it sizes to its own
            content's max-content width, and CSS Grid's `auto` column
            sizing (this file's own MessagePrimitive.Root above,
            `grid-cols-[minmax(72px,1fr)_auto]`) considers every
            currently-laid-out child, not just the visible one at rest.
            The action bar (`ActionBarPrimitive.Root`'s own `autohide`)
            genuinely unmounts at rest, so only the bubble counts then -
            a tight pill. On hover it mounts, and if its own row (a
            timestamp plus several icon buttons) measures wider than the
            bubble's own text, the wrapper's `auto` column widens to fit
            it, stretching this plain block-level div along - the
            bubble visibly grows and its own left-aligned text jumps
            away from the trailing edge it was flush against a moment
            before. `w-fit` (`width: fit-content`, still bounded by the
            grid row's own overall available width, so a genuinely long
            message still wraps exactly as before) makes the bubble's
            own width depend only on its own content, never a sibling's. */}
        <div
          data-variant={userBubble}
          className={cn(
            "aui-user-message-content peer rounded-(--composer-radius) w-fit px-4 py-2 text-[length:var(--aui-message-font-size,inherit)] leading-[var(--aui-message-line-height,inherit)] wrap-break-word empty:hidden",
            userBubble === "accent" ? "bg-(--user-bubble-bg,var(--primary)) text-(--user-bubble-fg,var(--primary-foreground)) ms-auto" : "bg-muted text-foreground",
          )}
        >
          <MessagePrimitive.Parts
            components={{ File: UserFilePart, Image: UserImagePart }}
          />
        </div>
        {SelectionToolbar && <SelectionToolbar />}
        {/* CHAT-UI-03 (5): `ActionBarPrimitive.Root`'s own `autohide`
            (`ActionBarRoot.tsx`: `if (hideAndfloatStatus === Hidden)
            return null`) genuinely unmounts, not just CSS-hides, so
            this wrapper collapsed to zero height between hovers,
            shifting every message below it - the assistant message's
            own footer already reserves its own space the identical way
            (`ACTION_BAR_HEIGHT` a few lines up: `min-h-7.5 pt-1.5`),
            this just gives the user message's own wrapper the same
            fixed floor instead of a fresh, second number. */}
        <div className="aui-user-action-bar-wrapper flex min-h-7.5 items-center justify-end pt-1.5 peer-empty:hidden">
          <UserActionBar />
        </div>
      </div>

      <BranchPicker
        data-slot="aui_user-branch-picker"
        className="col-span-full col-start-1 row-start-3 -me-1 justify-end"
      />
    </MessagePrimitive.Root>
  );
};

const UserMessageTimestamp: FC = () => {
  const createdAt = useAuiState((s) => s.message.createdAt);
  return (
    <time
      className="aui-user-message-timestamp text-muted-foreground px-1 text-xs"
      dateTime={createdAt.toISOString()}
    >
      {formatRelative(createdAt.toISOString())}
    </time>
  );
};

// ActionBarPrimitive.Reload's own disabled gate (assistant-ui core,
// actionBarReloadDisabled) hard-codes `s.message.role !== "assistant"` -
// a product choice the primitive bakes in, not a limitation of the
// underlying reload itself (thread-message-client.ts's own `reload()`
// just calls the thread's onReload for whatever message it's scoped to,
// role-agnostic). Retrying from a user's own message - "same question,
// try again" - is real, asked-for UX the shipped button can't reach, so
// this calls the identical runtime method (`useAui().message.reload()`,
// the same public hook every other action bar entry in this file uses).
// `aui.message.reload()` (a review, 2026-09-22, caught this) is NOT that
// call: @assistant-ui/core's MessageRuntime.reload() throws "Can only
// reload assistant messages" for any non-assistant role - a real check
// in the runtime itself, not just the primitive's own disabled gate this
// comment originally (wrongly) called the only restriction. The actual
// shipped, tested mechanism for "same message, try again" is the edit
// flow's own composer: `beginEdit()` prefills the composer from the
// message's own text (assistant-ui's own test suite: "prefills the edit
// composer from the message on beginEdit"), and `send()` right after, in
// the same tick, resubmits it unchanged ("dispatches a same-tick
// beginEdit + setText + send sequence" - setText is optional; omitting
// it is exactly a same-text resend). This is the identical sequence
// ActionBarPrimitive.Edit + ComposerPrimitive.Send already drive through
// EditComposer, just triggered from one button instead of two.
const UserRetryButton: FC = () => {
  const aui = useAui();
  const engine = useEngineDown();
  const canReload = useAuiState(
    (s) =>
      s.thread.capabilities.reload &&
      !s.thread.isRunning &&
      !s.thread.isDisabled,
  );
  if (!canReload) return null;
  return (
    <TooltipIconButton
      tooltip={engine.label(i18n._({ id: "ui.Retry", message: "Retry" }))}
      disabled={engine.down}
      className="aui-user-action-retry"
      onClick={() => {
        aui.composer.beginEdit();
        aui.composer.send();
      }}
    >
      <RefreshCwIcon />
    </TooltipIconButton>
  );
};

const UserActionBar: FC = () => {
  const engine = useEngineDown();
  const { UserMoreItems } = useContext(ThreadComponentsContext);
  return (
    <ActionBarPrimitive.Root
      hideWhenRunning
      autohide="not-last"
      className="aui-user-action-bar-root flex items-center gap-0.5"
    >
      <UserMessageTimestamp />
      <UserRetryButton />
      <ActionBarPrimitive.Edit asChild disabled={engine.down}>
        <TooltipIconButton tooltip={engine.label(i18n._({ id: "ui.Edit", message: "Edit" }))} className="aui-user-action-edit">
          <PencilIcon />
        </TooltipIconButton>
      </ActionBarPrimitive.Edit>
      <ActionBarPrimitive.Copy asChild>
        <TooltipIconButton tooltip={i18n._({ id: "ui.Copy", message: "Copy" })} className="aui-user-action-copy">
          <CopyIconSwap />
        </TooltipIconButton>
      </ActionBarPrimitive.Copy>
      {UserMoreItems ? (
        <ActionBarMorePrimitive.Root>
          <ActionBarMorePrimitive.Trigger asChild>
            <TooltipIconButton
              tooltip={i18n._({ id: "ui.More", message: "More" })}
              className="data-[state=open]:bg-accent"
            >
              <MoreHorizontalIcon />
            </TooltipIconButton>
          </ActionBarMorePrimitive.Trigger>
          <ActionBarMorePrimitive.Content side="bottom" align="end" sideOffset={6} className={MORE_MENU_CONTENT_CLASS}>
            <UserMoreItems />
          </ActionBarMorePrimitive.Content>
        </ActionBarMorePrimitive.Root>
      ) : null}
    </ActionBarPrimitive.Root>
  );
};

const EditComposer: FC = () => {
  const { onEditSend } = useContext(ThreadComponentsContext);
  const engine = useEngineDown();
  const messageId = useAuiState((s) => s.message.id);
  const messages = useAuiState((s) => s.thread.messages);
  const messageIndex = messages.findIndex((message) => message.id === messageId);
  const followingMessage = messageIndex >= 0 ? messages[messageIndex + 1] : undefined;
  const turnId = followingMessage?.role === "assistant"
    ? (followingMessage.metadata?.custom?.turnId as string | undefined)
    : undefined;
  return (
    <MessagePrimitive.Root
      data-slot="aui_edit-composer-wrapper"
      className="flex flex-col px-2 [contain-intrinsic-size:auto_200px] [content-visibility:auto]"
    >
      <ComposerPrimitive.Root className="aui-edit-composer-root border-foreground/10 focus-within:border-foreground/25 ms-auto flex w-full max-w-[85%] cursor-text flex-col rounded-(--composer-radius) border bg-(--composer-bg) transition-[border-color]">
        <ComposerPrimitive.Input
          className="aui-edit-composer-input text-foreground min-h-14 w-full resize-none bg-transparent px-4 pt-3 pb-1 text-base outline-none"
          autoFocus
        />
        <div className="aui-edit-composer-footer mx-2.5 mb-2.5 flex items-center gap-1.5 self-end">
          <ComposerPrimitive.Cancel asChild>
            <Button variant="ghost" size="sm" className="h-8 px-3">
              {i18n._({ id: "ui.Cancel", message: "Cancel" })}
            </Button>
          </ComposerPrimitive.Cancel>
          <ComposerPrimitive.Send asChild disabled={engine.down}>
            <Button
              size="sm"
              className="h-8 px-3"
              onClick={() => onEditSend?.(messageId, turnId)}
            >
              {engine.label(i18n._({ id: "ui.Update", message: "Update" }))}
            </Button>
          </ComposerPrimitive.Send>
        </div>
      </ComposerPrimitive.Root>
    </MessagePrimitive.Root>
  );
};

const BranchPicker: FC<BranchPickerPrimitive.Root.Props> = ({
  className,
  ...rest
}) => {
  return (
    <BranchPickerPrimitive.Root
      hideWhenSingleBranch
      className={cn(
        "aui-branch-picker-root text-muted-foreground -ms-2 me-2 inline-flex items-center text-xs",
        className,
      )}
      {...rest}
    >
      <BranchPickerPrimitive.Previous asChild>
        <TooltipIconButton tooltip={i18n._({ id: "ui.Previous", message: "Previous" })}>
          <ChevronLeftIcon />
        </TooltipIconButton>
      </BranchPickerPrimitive.Previous>
      <span className="aui-branch-picker-state font-medium">
        <BranchPickerPrimitive.Number /> / <BranchPickerPrimitive.Count />
      </span>
      <BranchPickerPrimitive.Next asChild>
        <TooltipIconButton tooltip={i18n._({ id: "ui.Next", message: "Next" })}>
          <ChevronRightIcon />
        </TooltipIconButton>
      </BranchPickerPrimitive.Next>
    </BranchPickerPrimitive.Root>
  );
};
