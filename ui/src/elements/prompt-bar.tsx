"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Film, Image as ImageIcon, Mic, Plus, SlidersHorizontal, Trash2, ArrowUp, X, CircleAlert, RotateCcw, MoreHorizontal, LoaderCircle, Shuffle, Sparkles } from "lucide-react";
import { cn } from "cn";
import { FOCUS_RING_INSET, hitArea } from "../utils";
import { Button } from "../ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible";
import { Drawer, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle } from "../ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../ui/dropdown-menu";
import { Textarea } from "../ui/textarea";
import { Input } from "../ui/input";
import { useIsPhoneLayout } from "../hooks/useIsPhoneLayout";
import { useSplitViewLayout } from "../primitives/SplitView";
import { OptionCards, OptionThumb, isLockedOption, type LockedOptionCard } from "./option-cards";
import { SafeImage } from "../primitives/SafeImage";
import { TierSegment, type TierId, type TierOptionDef } from "./tier-segment";
import { i18n } from "@/kit/i18n"
import { getIcon, type IconName } from "../icons";
import { ComposerAddButton, ComposerChips, ComposerFieldTools, ComposerModePill, ComposerModeZone, ComposerPresetsButton, ComposerSlots, qualityChipFor, usePlaceholderFade, type ComposerModeData, type ComposerQualityData, type ComposerTool } from "./composer-parts";

export interface PromptBarModeOption {
  id: string;
  label: string;
  icon?: IconName;
  choices: readonly { value: string; label: string }[];
  value?: string;
  onValueChange?: (value: string) => void;
}

export interface PromptBarMode extends Omit<ComposerModeData, "references"> {
  references?: readonly { id: string; label: string; kind: PromptBarReference["kind"]; max?: number; value?: string | null; thumbs?: readonly (string | undefined)[]; thumb?: string; disabledReason?: string; onPick?: () => void; onRemove?: (id?: string) => void }[];
  options?: readonly PromptBarModeOption[];
  primaryLabel: string;
  /** COMPOSER-01: called with a field tool (`improve`, `lyrics`, or `clear`). Without it `clear` empties the field. */
  onTool?: (tool: ComposerTool) => void;
}

export interface PromptBarOption {
  value: string | number;
  label: string;
  /** Cards variant only: a resolved address of a short silent mp4 loop or an image. Absent: a plain tile. */
  media?: string;
  /** VIDEO-LORA-09: one plain line shown under the chip's cards while this option is chosen. */
  note?: string;
  /** VIDEO-COMPOSER-03: an optional compact icon in dropdown choices, resolved from the kit's Lucide icon set. */
  icon?: string;
  badge?: string;
  meta?: string;
  status?: string;
  disabledReason?: string;
  category?: string;
}

/** VIDEO-CREATE-02: one file slot under the prompt box. VIDEO-UI-03 adds the `audio` and `video` kinds and the in-field placement. */
export interface PromptBarReference {
  /** The key the chosen file id is reported under. */
  id: string;
  label: string;
  kind: "picture" | "character" | "place" | "prop" | "audio" | "video";
  /** `row` (default) draws a dashed square under the box. `in_field` draws the chosen file inside the prompt box as a named thumbnail
   * with a remove control, and the empty slot as a small add button in the box's foot. Only a picture, character or place. */
  placement?: "row" | "in_field" | "tile" | "grid";
  mention?: string;
  switchGroup?: readonly [string, string];
  saveLabel?: string;
  onSave?: () => void;
  /** VIDEO-UI-12: `tile` draws the empty slot as a full-width dashed tile in the box (an icon, the label and `hint`), and the chosen file
   * as the named thumbnail with a remove control, as `in_field` does. Only a picture, character or place; shares the one in-field place
   * with `in_field`. */
  hint?: string;
  /** Maximum selected references in this slot. Defaults to one. */
  max?: number;
  /** The chosen file id; empty or absent while the slot is empty. */
  value?: string | null;
  /** A resolved address for the thumbnail of a filled slot. */
  thumb?: string;
  /** Resolved thumbnail addresses for comma-separated multi-choice values. */
  thumbs?: readonly (string | undefined)[];
  /** Called when an empty slot is clicked: the host opens its media picker and sets the value. */
  onPick: () => void;
  /** True when the host has no media picker, so an empty slot cannot be filled. */
  disabled?: boolean;
  disabledReason?: string;
  onRemove: (id?: string) => void;
}

export interface PromptBarChip {
  /** The key this chip's value is reported under. */
  id: string;
  /** The chip's accessible name (for example "Shape", "Length", "Camera move"). */
  label: string;
  /** ADULT-LOCK-01: a `{ locked: true, making? }` entry (cards variant) is one lock tile for every locked choice; it has no value or label and is never a choice or shown in a dropdown. */
  options: readonly (PromptBarOption | LockedOptionCard)[];
  /** `cards` draws the options as a grid of picture cards (one choice) instead of a dropdown. Default `dropdown`. */
  variant?: "dropdown" | "cards" | "tiles" | "models";
  value: string | number;
  onValueChange: (value: string | number) => void;
  /** VIDEO-UI-03: `popover` shows the chip as one trigger that opens its options in a popover (a sheet on a phone). Default `inline`. */
  presentation?: "inline" | "popover";
  /** VIDEO-UI-03: the visible name of a shared popover trigger. Chips with the same group open one popover. */
  group?: string;
  /** VIDEO-UI-03: listed under the collapsed "More settings" control. */
  fold?: boolean;
  /** VIDEO-UI-13: on a popover group, `banner` draws the shared trigger as a poster banner. Read from the first chip of the group that sets it. Default `default`. */
  trigger?: "default" | "banner" | "row";
  /** VIDEO-UI-13: on a popover group, `wide` opens a wider popover with six cards a row. Read from the first chip of the group that sets it. Default `default`. */
  popoverSize?: "default" | "wide";
  /** VIDEO-LORA-09: while set, the chip is drawn disabled and this plain line is shown under its cards instead of a choice's note (the host sets it when the chip cannot be used at the chosen level). */
  disabledReason?: string;
  /** VIDEO-LORA-09: while this value is chosen the chip adds nothing to its group's summary words and thumbnails (a "No style" or "Normal" default). */
  quietValue?: string | number;
  /** VIDEO-COMPOSER-03: put this compact control on the trailing side of the chat toolbar. */
  align?: "start" | "end";
  /** VIDEO-COMPOSER-03: keep the selected icon visible and the selected words in the accessible name/menu only. */
  iconOnly?: boolean;
  kind?: "select" | "slider";
  min?: number; max?: number; step?: number; iconStart?: string; iconEnd?: string;
  rowSpan?: "full" | "half";
  groupSummary?: string;
  categories?: readonly string[];
  selectedCategory?: string;
  onCategoryChange?: (category: string) => void;
  footerLabel?: string;
  onFooterAction?: () => void;
  loading?: boolean;
  emptyLabel?: string;
  emptyError?: boolean;
  size?: "default" | "compact";
}

export interface PromptBarTier {
  value: TierId;
  onValueChange: (tier: TierId) => void;
  tiers?: readonly TierOptionDef[];
  label?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** VIDEO-UI-12: `segment` (default) or `cards`. */
  presentation?: "segment" | "cards" | "dropdown";
  /** VIDEO-UI-12: cards only: the time words for each level, by id. */
  details?: Readonly<Record<string, string>>;
  facts?: string;
}

export interface PromptBarSuggestion {
  label: string;
  /** Put in the box when the chip is pressed. */
  text: string;
}

export interface PromptBarModeSelector {
  label: string;
  value: string;
  options: readonly PromptBarOption[];
  onValueChange: (value: string) => void;
}

/** STYLES-04: one suggested style or character shown as a removable chip under the prompt box. */
export interface PromptBarSuggestedStyle {
  id: string;
  name: string;
  kind: "style" | "character";
}

export interface PromptBarProps {
  /** Names the text box for assistive tech. */
  label: string;
  placeholder?: string;
  value: string;
  onValueChange: (text: string) => void;
  maxLength?: number;
  fields?: readonly { id: string; label: string; placeholder?: string; maxLength?: number; value: string; kind?: "text" | "number"; randomize?: boolean; onValueChange: (value: string) => void }[];
  chips?: readonly PromptBarChip[];
  /** VIDEO-COMPOSER-03: the media kind selector built into the same Chat-style composer toolbar. */
  modeSelector?: PromptBarModeSelector;
  /** One in-place composer with a mode menu and shared text field. */
  modes?: readonly PromptBarMode[];
  mode?: string;
  onModeChange?: (mode: string) => void;
  /** COMPOSER-01: the one Quality chip (Standard, Boost, Max), drawn in the mode row. For a child or teen the kit never offers Thinking or a model choice. */
  quality?: ComposerQualityData;
  /** Dashed square slots under the prompt box. */
  references?: readonly PromptBarReference[];
  tier?: PromptBarTier;
  /** VIDEO-UI-12: the prompt box's height. `default` is unchanged; `large` is about 140 px (five rows) in the panel and the inline bar;
   * the phone dock keeps its compact box. */
  fieldSize?: "default" | "large";
  /** VIDEO-UI-12: where `submitDetail` is drawn. `below` (default) is the line under the button; `in_button` is the second line inside it
   * (a 64 px button). */
  submitDetailPlacement?: "below" | "in_button";
  /** Words on the button. Default "Make". */
  submitLabel?: string;
  /** Allow submission when the prompt contains no text. */
  allowEmpty?: boolean;
  /** Called with Make or Cmd/Ctrl+Enter, only while the prompt is not empty and the bar is not disabled. */
  onSubmit: () => void;
  /** On a phone, a Make button that stays above the bottom navigation while the bar itself has scrolled out of view, so a long form under the bar can be submitted without scrolling back up. It mirrors the bar's own submit (label, disabled state) and presses it. Default off: Chat and every other host are unchanged. */
  stickySubmit?: boolean;
  /** True while a request is out: Make stays off so one tap makes one job. */
  busy?: boolean;
  /** Set when the bar cannot be used right now (for example the engine is not ready); shown under the box instead of an error. */
  disabledReason?: string;
  /** Room for a picture picker later (Start frame), drawn at the start of the chip row. */
  leading?: ReactNode;
  /** Shown under the bar after a failed request. */
  error?: string | null;
  className?: string;
  /** VIDEO-UI-03: `inline` (default) is a block in the page flow. `panel` is a control panel: inside a SplitView that is side by side
   * it is a pane that scrolls inside itself with the submit pinned at its foot, and inside one that is stacked it is a bottom dock
   * (the box, an Options button and a round submit) with the controls in a bottom sheet. The mode comes from the SplitView's layout
   * context; the bar runs no media query of its own. Outside a SplitView `panel` draws as `inline`. */
  placement?: "inline" | "panel" | "console";
  changedCountChip?: string;
  /** VIDEO-COMPOSER-02: `chat` adapts the compact Chat composer interaction for a make prompt and its inline choices. `composer` is the earlier grouped layout. */
  layout?: "block" | "composer" | "chat" | "panel";
  /** VIDEO-COMPOSER-03: distribute compact toolbar controls on either side like Grok Imagine. */
  chatDistribution?: "start_end";
  /** VIDEO-UI-03: up to 4 idea chips shown while the box is empty. */
  suggestions?: readonly PromptBarSuggestion[];
  /** VIDEO-UI-03: the small line under the submit button (a time, never credits). */
  submitDetail?: string;
  /** VIDEO-UI-03: words on the dock's button and the sheet's title. Default "Options". */
  optionsLabel?: string;
  /** VIDEO-UI-03: words on the fold. Default "More settings". */
  foldLabel?: string;
  /** STYLES-04: up to 2 chips drawn under the box as "Style: <name>" with a remove button. A chip left on is the person's yes; the host decides what that sends. */
  suggestedStyles?: readonly PromptBarSuggestedStyle[];
  /** STYLES-04: called with the id when the person removes a suggested chip. */
  onDismissSuggestion?: (id: string) => void;
  shape?: "default" | "pill";
  accent?: "create";
  status?: { state: "ready" | "loading" | "blocked"; text: string; remedyLabel?: string; onRemedy?: () => void };
  reset?: boolean;
  onReset?: () => void;
  menu?: readonly { label: string; icon?: string; onSelect: () => void }[];
  shortcut?: "mod+enter";
  /** WRITE-IT-01: "Write it for me". Draws a Write it for me button under the box; once the words were written it shows "Written for you" with Undo and Write another.
   * With a writer, pressing Make on an empty box calls `onWrite` instead of making anything, so the person reads the words first. */
  writer?: PromptBarWriter;
}

export interface PromptBarWriter {
  busy: boolean;
  /** True while the box holds words the writer wrote (until Undo). */
  written: boolean;
  error?: string | null;
  onWrite: (another: boolean) => void;
  onUndo: () => void;
}

type Mode = "inline" | "panel" | "dock" | "console";

/** The choices of a chip that are not locked. */
function openOptions(chip: PromptBarChip): PromptBarOption[] {
  return chip.options.filter((o): o is PromptBarOption => !isLockedOption(o));
}

function chosenLabel(chip: PromptBarChip): string {
  return openOptions(chip).find((o) => String(o.value) === String(chip.value))?.label ?? "";
}

/** VIDEO-LORA-09: the cards of one chip, then one plain line under them: why the chip is disabled, else the chosen option's note. */
function ChipCards({ chip, locked, columns }: { chip: PromptBarChip; locked: boolean; columns: "auto" | "three" | "six" }) {
  const note = chip.disabledReason ?? openOptions(chip).find((o) => String(o.value) === String(chip.value))?.note;
  return (
    <>
      <OptionCards chipId={chip.id} label={chip.label} options={chip.options} value={chip.value} disabled={locked || Boolean(chip.disabledReason)} columns={columns} onValueChange={chip.onValueChange} />
      {note ? <p role="status" data-slot="prompt-bar-chip-note" data-disabled={chip.disabledReason ? "true" : undefined} className="text-sm text-muted-foreground">{note}</p> : null}
    </>
  );
}

function CategoryChipCards({ chip, locked, columns }: { chip: PromptBarChip; locked: boolean; columns: "auto" | "three" | "six" }) {
  const categories = [...new Set(openOptions(chip).map((option) => option.category).filter((value): value is string => Boolean(value)))];
  const [category, setCategory] = useState("All");
  const filtered: PromptBarChip = { ...chip, options: category === "All" ? chip.options : chip.options.filter((option) => isLockedOption(option) || option.category === category) };
  return <div className="flex min-w-0 flex-col gap-3"><div className="flex min-w-0 gap-2 overflow-x-auto overflow-y-hidden">{["All", ...categories].map((item) => <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)} className={cn("min-h-12 shrink-0 rounded-full border px-4 text-sm", category === item ? "border-primary bg-primary/10" : "border-border text-muted-foreground")}>{item}</button>)}</div><ChipCards chip={filtered} locked={locked} columns={columns} /></div>;
}

/** WRITE-IT-01: the line under the box. Plain buttons, no new colours; the status line is read out when it changes. */
function WriterRow({ writer, hasText }: { writer: PromptBarWriter; hasText: boolean }) {
  return (
    <div data-slot="prompt-bar-writer" data-written={writer.written ? "true" : undefined} className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 px-1 text-sm text-muted-foreground">
      {writer.busy ? (
        <span role="status" className="inline-flex items-center gap-1.5"><LoaderCircle className="size-4 animate-spin" aria-hidden="true" />{i18n._({ id: "ui.Writing it for you…", message: "Writing it for you…" })}</span>
      ) : writer.written ? (
        <>
          <span role="status" data-slot="prompt-bar-written" className="inline-flex items-center gap-1.5 text-foreground"><Sparkles className="size-4" aria-hidden="true" />{i18n._({ id: "ui.Written for you", message: "Written for you" })}</span>
          <button type="button" onClick={writer.onUndo} className={cn("rounded-md px-1.5 py-0.5 underline-offset-2 hover:underline", FOCUS_RING_INSET, hitArea(1))}>{i18n._({ id: "ui.Undo", message: "Undo" })}</button>
          <button type="button" onClick={() => writer.onWrite(true)} className={cn("rounded-md px-1.5 py-0.5 underline-offset-2 hover:underline", FOCUS_RING_INSET, hitArea(1))}>{i18n._({ id: "ui.Write another", message: "Write another" })}</button>
        </>
      ) : (
        <button type="button" onClick={() => writer.onWrite(false)} className={cn("inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 hover:text-foreground", FOCUS_RING_INSET, hitArea(1))}>
          <Sparkles className="size-4" aria-hidden="true" />{hasText ? i18n._({ id: "ui.Write it better for me", message: "Write it better for me" }) : i18n._({ id: "ui.Write it for me", message: "Write it for me" })}
        </button>
      )}
      {writer.error ? <span role="alert" className="text-[var(--destructive)]">{writer.error}</span> : null}
    </div>
  );
}

/** The prompt box of a make flow: a text box, chips that each choose one value, the Standard, Boost, Max segment and one Make button.
 * It holds no state of its own. Videos Create draws it through the `prompt_bar` schema node and the chat video card draws it directly. */
/** The bar, plus (with `stickySubmit` on a phone) a fixed Make button while the bar is scrolled out of view. */
export function PromptBar(props: PromptBarProps) {
  const { stickySubmit = false, submitLabel = i18n._({ id: "ui.Make", message: "Make" }) } = props;
  const phone = useIsPhoneLayout();
  const box = useRef<HTMLDivElement | null>(null);
  const [away, setAway] = useState(false);
  const [disabled, setDisabled] = useState(true);
  useEffect(() => {
    const root = box.current;
    if (!stickySubmit || !root) return;
    const mirror = () => setDisabled(root.querySelector<HTMLButtonElement>('form[data-slot="prompt-bar"] button[type="submit"]')?.disabled ?? true);
    mirror();
    const watch = typeof MutationObserver === "undefined" ? null : new MutationObserver(mirror);
    watch?.observe(root, { subtree: true, attributes: true, attributeFilter: ["disabled"], childList: true });
    // The host wraps the bar from the first render (the form inside can appear later, after its choices load), so the host is what is watched.
    const look = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => setAway(!!entry && !entry.isIntersecting), { threshold: 0 });
    look?.observe(root);
    return () => { watch?.disconnect(); look?.disconnect(); };
  }, [stickySubmit]);
  if (!stickySubmit) return <PromptBarCore {...props} />;
  return (
    <div ref={box} data-slot="prompt-bar-sticky-host" className="min-w-0">
      <PromptBarCore {...props} />
      {phone && away && !disabled ? (
        <div data-slot="prompt-bar-sticky-submit" className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--phone-nav-offset,0px)+5rem)] z-40 flex justify-center px-4">
          <Button type="button" shape="pill" disabled={disabled} className="pointer-events-auto min-h-12 px-8 shadow-lg" onClick={() => box.current?.querySelector<HTMLFormElement>('form[data-slot="prompt-bar"]')?.requestSubmit()}>{submitLabel}</Button>
        </div>
      ) : null}
    </div>
  );
}

function PromptBarCore({ label, placeholder, value, onValueChange, maxLength, fields = [], chips = [], modeSelector, modes, mode: selectedMode, onModeChange, quality, references = [], tier, submitLabel = i18n._({ id: "ui.Make", message: "Make" }), allowEmpty = false, fieldSize = "default", submitDetailPlacement = "below", onSubmit, busy = false, disabledReason, leading, error, className, placement = "inline", changedCountChip, layout: barLayout = "block", chatDistribution, suggestions = [], submitDetail, optionsLabel = i18n._({ id: "ui.Options", message: "Options" }), foldLabel = i18n._({ id: "ui.More settings", message: "More settings" }), suggestedStyles = [], onDismissSuggestion, shape = "default", accent, status, reset, onReset, menu = [], shortcut, writer }: PromptBarProps) {
  const layout = useSplitViewLayout();
  const phone = useIsPhoneLayout();
  const mode: Mode = (placement === "panel" || placement === "console" || barLayout === "panel") && layout ? (layout === "side" ? placement === "console" ? "console" : "panel" : "dock") : placement === "console" ? "console" : "inline";
  const [sheetOpen, setSheetOpen] = useState(false);
  const [activeChoiceMenu, setActiveChoiceMenu] = useState<string | null>(null);
  const [modeChoices, setModeChoices] = useState<Record<string, string>>({});
  const field = useRef<HTMLTextAreaElement | null>(null);
  const consoleWrap = useRef<HTMLDivElement | null>(null);
  const composing = useRef(false);
  const detailId = useId();
  const blocked = busy || Boolean(disabledReason) || status?.state === "loading" || status?.state === "blocked";
  const empty = value.trim() === "";
  const emptyOk = Boolean((modes?.find((item) => item.id === selectedMode) ?? modes?.[0])?.allowEmpty);
  // A recipe (fields shown above the box) can be made from its examples alone, so the box may stay empty while a field is shown.
  const emptyAllowed = allowEmpty || emptyOk || fields.length > 0;
  const writeFirst = Boolean(writer) && empty && !emptyAllowed;
  const ready = !blocked && (!empty || emptyAllowed || Boolean(writer && !writer.busy));
  const canChatSubmit = !busy && (!empty || emptyAllowed);
  // Engine availability disables the submit action, not composition. People can draft words and
  // choose settings while an engine is stopped or being installed.
  const locked = false;
  const inComposer = mode === "inline" && (barLayout === "composer" || barLayout === "chat" || Boolean(modes?.length));
  const inChat = mode === "inline" && barLayout === "chat";
  const inField = references.find((r) => (r.placement === "in_field" || r.placement === "tile") && r.kind !== "audio" && r.kind !== "video");
  const rowRefs = references.filter((r) => r !== inField);
  const unfolded = chips.filter((c) => !c.fold);
  const folded = chips.filter((c) => c.fold);
  const shown = suggestions.slice(0, 4);
  const currentMode = modes?.find((item) => item.id === selectedMode) ?? modes?.[0];
  const modeSubmitLabel = currentMode?.primary?.label ?? currentMode?.primaryLabel ?? submitLabel;
  const moreChipLabel = i18n._({ id: "ui.More", message: "More" });
  const modeEnabled = Boolean(modes?.length && currentMode);
  const placeholderFade = usePlaceholderFade(currentMode?.placeholder ?? placeholder);

  useEffect(() => {
    if (mode !== "console" || !consoleWrap.current) return;
    const element = consoleWrap.current;
    const column = (element.closest('[data-slot="split-view"] > :first-child') ?? element.parentElement) as HTMLElement | null;
    if (!column) return;
    const update = () => column.style.setProperty("--prompt-bar-console-height", `${element.getBoundingClientRect().height + 16}px`);
    update();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(element);
    return () => { observer?.disconnect(); column.style.removeProperty("--prompt-bar-console-height"); };
  }, [mode, status?.text, chips.length, folded.length]);

  useEffect(() => {
    if (mode !== "console") return;
    const row = consoleWrap.current?.querySelector<HTMLElement>('[data-slot="prompt-bar-console-chips"]');
    if (!row) return;
    const update = () => {
      if (row.scrollWidth - row.clientWidth - row.scrollLeft > 4) row.setAttribute("data-overflow", "true");
      else row.removeAttribute("data-overflow");
    };
    update();
    row.addEventListener("scroll", update, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(row);
    return () => { row.removeEventListener("scroll", update); observer?.disconnect(); };
  }, [mode, chips.length, folded.length]);

  function trySubmit() { if (writeFirst) { if (ready) writer!.onWrite(false); return; } if (chatDistribution === "start_end" && inChat ? canChatSubmit : ready) onSubmit(); }

  const errorRow = (
    <>
      {error ? (
        // An in-flow status row (the status card's problem tokens), never floating text over the field.
        <p role="alert" data-slot="prompt-bar-error" data-status-kind="problem" className="flex w-full min-w-0 items-start gap-2 rounded-xl bg-[var(--tint-problem)] px-3 py-2 text-sm text-[var(--destructive)] ring-1 ring-inset ring-[var(--tint-problem-border)]">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span className="min-w-0 flex-1">{error}</span>
        </p>
      ) : null}
    </>
  );
  const disabledNote = disabledReason ? <p role="status" data-slot="prompt-bar-note" className="text-sm text-muted-foreground">{disabledReason}</p> : null;
  // The dock keeps both together above its field; the inline and panel placements draw the error above the field and the reason under it.
  const notes = <>{disabledNote}{errorRow}</>;

  const large = fieldSize === "large";
  const textbox = (rows: number, extra?: string) => {
    const bare = mode !== "inline" || Boolean(inField) || inComposer;
    return (
      <>
      <Textarea
        ref={field}
        shape={inChat ? "default" : "rounded"}
        maxRows={rows}
        rows={inChat ? 1 : undefined}
        value={value}
        aria-label={label}
        placeholder={currentMode?.placeholder ?? placeholder}
        data-placeholder-fade={placeholderFade}
        maxLength={maxLength}
        disabled={locked}
        className={cn(bare && "rounded-2xl border-0 bg-transparent shadow-none focus-visible:border-0 focus-visible:ring-0 dark:bg-transparent dark:disabled:bg-transparent", inChat && "aui-composer-input min-h-10 max-h-48 resize-none rounded-none px-2.5 py-1 text-base leading-6", extra, large && mode !== "dock" && "min-h-[calc(5lh+1.5rem)]")}
        onChange={(e) => onValueChange(e.target.value)}
        onKeyDown={(e) => {
          if (modeEnabled && e.key === "Enter" && !e.shiftKey && !e.metaKey && !e.ctrlKey) { e.preventDefault(); trySubmit(); return; }
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); trySubmit(); }
        }}
      />
      {writer ? <WriterRow writer={writer} hasText={!empty} /> : null}
      </>
    );
  };

  const suggestionRow = shown.length > 0 && empty && !locked ? (
    <div role="group" aria-label={i18n._({ id: "ui.Ideas", message: "Ideas" })} data-slot="prompt-bar-suggestions" className={cn("flex min-w-0 gap-2", mode === "dock" ? "flex-nowrap overflow-x-auto overflow-y-hidden" : "flex-wrap")}>
      {shown.map((s) => (
        <Button key={s.label} type="button" variant="outline" shape="pill" size="sm" className="shrink-0" onClick={() => { onValueChange(s.text); field.current?.focus(); }}>{s.label}</Button>
      ))}
    </div>
  ) : null;

  const suggested = suggestedStyles.slice(0, 2);
  const suggestedRow = suggested.length > 0 && !locked ? (
    <div role="group" aria-label={i18n._({ id: "ui.Suggested styles", message: "Suggested styles" })} data-slot="prompt-bar-suggested" className="flex min-w-0 flex-wrap items-center gap-2">
      {suggested.map((s) => {
        return (
          <span key={s.id} data-suggested={s.id} className="inline-flex min-h-9 max-w-full items-center gap-1 rounded-full border border-input bg-muted py-1 pl-3 pr-1 text-sm text-foreground">
            <span className="min-w-0 truncate">{s.kind === "character" ? i18n._({ id: "ui.Character: {name}", message: "Character: {name}", values: { name: s.name } }) : i18n._({ id: "ui.Style: {name}", message: "Style: {name}", values: { name: s.name } })}</span>
            <button type="button" aria-label={s.kind === "character" ? i18n._({ id: "ui.Remove character {name}", message: "Remove character {name}", values: { name: s.name } }) : i18n._({ id: "ui.Remove style {name}", message: "Remove style {name}", values: { name: s.name } })} onClick={() => onDismissSuggestion?.(s.id)} className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-background hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50">
              <X className="size-4" aria-hidden="true" />
            </button>
          </span>
        );
      })}
    </div>
  ) : null;

  const fieldBox = (rows: number, dock: boolean) => {
    if (mode === "inline" && !inField && !inComposer) return textbox(rows);
    if (inComposer && !inField) return textbox(rows);
    const filled = Boolean(inField?.value);
    return (
      <div data-slot="prompt-bar-field" className={cn("flex min-w-0 flex-1 flex-col border transition-colors", inComposer ? "rounded-xl border-0 bg-transparent p-0 shadow-none" : shape === "pill" ? "rounded-[28px] border-[var(--hairline)] bg-[var(--surface-2)] p-1" : "rounded-2xl border-input bg-transparent dark:bg-input/30", !inComposer && "focus-within:border-ring focus-within:ring-3", accent === "create" ? "focus-within:ring-[var(--accent-create)]/50" : "focus-within:ring-ring/50", shape === "default" && "") }>
        {inField && filled && !inChat ? <InFieldThumb reference={inField} locked={locked} compact={dock} /> : null}
        {textbox(rows, dock ? "min-h-12 resize-none py-3" : undefined)}
        {inField && !filled && !dock && !inChat && inField.placement === "tile" ? (
          <div className="flex px-3 pb-3"><ReferenceTile reference={inField} locked={locked} /></div>
        ) : null}
        {inField && !filled && !dock && !inChat && inField.placement !== "tile" ? (
          <div className="flex px-2 pb-2">
            <button type="button" aria-label={i18n._({ id: "ui.Add {label}", message: "Add {label}", values: { label: inField.label } })} disabled={locked || inField.disabled} onClick={inField.onPick} className="flex min-h-12 items-center gap-1.5 rounded-lg px-2 text-sm text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50">
              <ImageIcon className="size-4" aria-hidden="true" />
              <span>{inField.label}</span>
            </button>
          </div>
        ) : null}
      </div>
    );
  };

  const refsRow = (list: readonly PromptBarReference[]) => list.length > 0 ? (
    <div data-slot="prompt-bar-references" className="flex min-w-0 flex-wrap items-start gap-3">
      {list.map((ref) => ref.placement === "grid" ? <ReferenceGrid key={ref.id} reference={ref} locked={locked} /> : ref.placement === "tile" && !ref.value ? <ReferenceTile key={ref.id} reference={ref} locked={locked} /> : <ReferenceSlot key={ref.id} reference={ref} locked={locked} />)}
    </div>
  ) : null;

  const dropdown = (chip: PromptBarChip, compact = false) => {
    const selected = openOptions(chip).find((o) => String(o.value) === String(chip.value));
    const SelectedIcon = selected?.icon ? getIcon(selected.icon) : null;
    const control = <Select key={chip.id} value={String(chip.value)} disabled={locked || Boolean(chip.disabledReason)} onValueChange={(next) => {
      const picked = openOptions(chip).find((o) => String(o.value) === next);
      if (picked) chip.onValueChange(picked.value);
    }}>
      <SelectTrigger data-chip={chip.id} aria-label={chip.label} title={chip.iconOnly ? `${chip.label}: ${selected?.label ?? ""}` : undefined} shape="pill" className={cn("shrink-0", chip.iconOnly ? "gap-1 px-3 text-sm data-[size=default]:h-11 sm:data-[size=default]:h-9" : compact ? "px-3 text-sm data-[size=default]:h-11 sm:data-[size=default]:h-9" : "min-h-[48px]")}>
        {SelectedIcon ? <SelectedIcon className="size-4 shrink-0" aria-hidden="true" /> : null}{chip.iconOnly ? <span className="sr-only"><SelectValue>{selected?.label}</SelectValue></span> : <SelectValue placeholder={chip.label}>{selected?.label}</SelectValue>}
      </SelectTrigger>
      <SelectContent>
        {openOptions(chip).map((option) => {
          const Icon = option.icon ? getIcon(option.icon) : null;
          return <SelectItem key={String(option.value)} value={String(option.value)}><span className="flex min-w-0 items-center gap-2">{Icon ? <Icon className="size-4 shrink-0" aria-hidden="true" /> : null}<span>{option.label}</span>{option.meta ? <span className="ml-auto text-xs text-muted-foreground">{option.meta}</span> : null}{option.badge ? <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{option.badge}</span> : null}</span></SelectItem>;
        })}
      </SelectContent>
    </Select>;
    if (chip.kind === "slider") return <label key={chip.id} className="flex min-h-12 min-w-0 items-center gap-3"><span className="w-16 text-sm text-muted-foreground">{chip.label}</span>{chip.iconStart ? (() => { const Icon = getIcon(chip.iconStart!); return <Icon className="size-4 shrink-0" aria-hidden="true" />; })() : null}<input aria-label={chip.label} type="range" min={chip.min ?? 0} max={chip.max ?? 100} step={chip.step ?? 1} value={Number(chip.value)} disabled={locked || Boolean(chip.disabledReason)} onChange={(event) => chip.onValueChange(Number(event.currentTarget.value))} className="min-w-0 flex-1 accent-primary" />{chip.iconEnd ? (() => { const Icon = getIcon(chip.iconEnd!); return <Icon className="size-4 shrink-0" aria-hidden="true" />; })() : null}<output className="min-w-8 text-right text-sm tabular-nums">{chip.value}</output></label>;
    if (chip.trigger === "row") return <div key={chip.id} data-row-span={chip.rowSpan ?? "full"} className={cn("flex min-w-0 flex-col gap-1 rounded-xl border border-border px-3 py-2", chip.rowSpan === "half" ? "basis-[calc(50%-0.25rem)]" : "col-span-2")}><span className="text-xs text-muted-foreground">{chip.label}</span>{control}</div>;
    return control;
  };

  const consoleChip = (chip: PromptBarChip) => {
    const selected = openOptions(chip).find((option) => String(option.value) === String(chip.value));
    return <Select key={chip.id} value={String(chip.value)} disabled={locked || Boolean(chip.disabledReason)} onValueChange={(next) => { const picked = openOptions(chip).find((option) => String(option.value) === next); if (picked) chip.onValueChange(picked.value); }}>
      <SelectTrigger data-slot="prompt-bar-console-chip" data-chip={chip.id} aria-label={chip.label} title={chip.groupSummary ? `${chip.label}: ${chip.groupSummary}` : undefined} shape="pill" className={cn("min-h-[var(--ctl)] rounded-[var(--radius-pill)] bg-[var(--chip-fill)] px-3 text-[13px] font-medium text-foreground hover:bg-[var(--chip-hover)] aria-expanded:bg-[var(--chip-press)] aria-expanded:shadow-[inset_0_1px_0_var(--elevation-hairline)] data-[size=default]:h-auto", "[&_[data-slot=select-value]]:truncate", chip.size === "compact" && "min-h-[var(--ctl)]", "max-[719.98px]:min-h-[var(--ctl-touch)] [@media(pointer:coarse)]:min-h-[var(--ctl-touch)]")}>
        <span className="max-w-40 truncate">{chip.label}</span>{selected ? <span className="max-w-32 truncate text-[var(--foreground-3)] font-normal">{chip.groupSummary ?? selected.label}</span> : null}<ChevronDown className="size-3.5 shrink-0" aria-hidden="true" />
      </SelectTrigger><SelectContent>{openOptions(chip).map((option) => <SelectItem key={String(option.value)} value={String(option.value)}>{option.label}</SelectItem>)}</SelectContent>
    </Select>;
  };

  const modeControl = modeSelector ? (() => {
    return <Select value={modeSelector.value} onValueChange={(next) => modeSelector.onValueChange(next)}>
      <SelectTrigger data-slot="prompt-bar-mode" aria-label={modeSelector.label} shape="pill" className="shrink-0 px-3 text-sm data-[size=default]:h-11 sm:data-[size=default]:h-9">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>{modeSelector.options.map((option) => {
        const OptionIcon = option.icon ? getIcon(option.icon) : null;
        return <SelectItem key={String(option.value)} value={String(option.value)}><span className="flex items-center gap-2">{OptionIcon ? <OptionIcon className="size-4 shrink-0" aria-hidden="true" /> : null}{option.label}</span></SelectItem>;
      })}</SelectContent>
    </Select>;
  })() : null;

  const cardsSection = (chip: PromptBarChip, columns: "auto" | "three" = "auto") => (
    <div key={chip.id} data-slot="prompt-bar-cards" className="flex min-w-0 flex-col gap-1.5">
      <span className="text-sm font-medium text-muted-foreground">{chip.label}</span>
      {chip.loading ? <div role="status" className="flex min-h-12 items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" aria-hidden="true" />{i18n._({ id: "ui.Loading choices", message: "Loading choices" })}</div> : null}
      {!chip.loading && chip.variant === "models" && openOptions(chip).length === 0 ? <p role="status" className="text-sm text-muted-foreground">{chip.emptyError ? i18n._({ id: "ui.Cannot reach the maker. Try again.", message: "Cannot reach the maker. Try again." }) : i18n._({ id: "ui.No makers yet. Ask an admin to add one.", message: "No makers yet. Ask an admin to add one." })}</p> : null}
      {!chip.loading && chip.variant === "tiles" ? <div className="grid min-w-0 grid-cols-4 gap-2">{openOptions(chip).map((option) => { const Icon = option.icon ? getIcon(option.icon) : null; const chosen = String(option.value) === String(chip.value); return <button key={String(option.value)} type="button" aria-label={option.label} aria-pressed={chosen} disabled={locked || Boolean(option.disabledReason) || Boolean(chip.disabledReason)} title={option.disabledReason} onClick={() => chip.onValueChange(option.value)} className={cn("flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50", chosen ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:bg-muted")}>{Icon ? <Icon className="size-5" aria-hidden="true" /> : null}<span className="truncate">{option.label}</span></button>; })}</div> : !chip.loading && chip.variant === "models" ? <div className="flex min-w-0 flex-col gap-2">{openOptions(chip).map((option) => { const Icon = option.icon ? getIcon(option.icon) : null; const selected = String(option.value) === String(chip.value); return <button key={String(option.value)} type="button" aria-pressed={selected} disabled={locked || Boolean(option.disabledReason)} title={option.disabledReason} onClick={() => chip.onValueChange(option.value)} className={cn("flex min-h-12 min-w-0 items-start gap-3 rounded-xl border p-3 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50", selected ? "border-primary bg-primary/10" : "border-border hover:bg-muted")}>{Icon ? <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" /> : null}<span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2 font-medium">{option.label}{option.badge ? <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{option.badge}</span> : null}</span>{option.note ? <span className="block text-sm text-muted-foreground">{option.note}</span> : null}{option.meta ? <span className="block text-xs text-muted-foreground">{option.meta}</span> : null}{option.status ? <span className="block text-xs text-muted-foreground">{option.status}</span> : null}{option.disabledReason ? <span className="block text-xs text-muted-foreground">{option.disabledReason}</span> : null}</span></button>; })}{chip.footerLabel ? <Button type="button" variant="outline" className="min-h-12" onClick={chip.onFooterAction}>{chip.footerLabel}</Button> : null}</div> : !chip.loading && openOptions(chip).some((option) => option.category) ? <CategoryChipCards chip={chip} locked={locked} columns={columns} /> : !chip.loading && chip.variant !== "tiles" && chip.variant !== "models" ? <ChipCards chip={chip} locked={locked} columns={columns} /> : null}
    </div>
  );

  /** Chips drawn flat: cards as sections, dropdowns in a row. Used where there is room for everything (the sheet) and for folded chips. */
  const flatChips = (list: readonly PromptBarChip[], columns: "auto" | "three") => {
    const dropdowns = list.filter((c) => !["cards", "tiles", "models"].includes(c.variant ?? "dropdown"));
    return (
      <>
        {list.filter((c) => ["cards", "tiles", "models"].includes(c.variant ?? "dropdown")).map((c) => cardsSection(c, columns))}
        {dropdowns.length > 0 ? <div data-slot="prompt-bar-chips" className="flex min-w-0 flex-wrap items-center gap-2">{dropdowns.map((chip) => dropdown(chip))}</div> : null}
      </>
    );
  };

  /** Groups of popover chips, in the order of their first member. A popover chip with no group is its own group. */
  const groupsOf = (list: readonly PromptBarChip[]) => {
    const groups: { name: string; chips: PromptBarChip[] }[] = [];
    for (const chip of list.filter((c) => c.presentation === "popover")) {
      const name = chip.group ?? chip.label;
      const found = groups.find((g) => g.name === name);
      if (found) found.chips.push(chip); else groups.push({ name, chips: [chip] });
    }
    return groups;
  };

  const fold = folded.length > 0 ? (
    <Collapsible data-slot="prompt-bar-fold" className="flex min-w-0 flex-col">
      <CollapsibleTrigger asChild>
        <button type="button" className={cn("group flex min-h-12 w-full items-center justify-between gap-2 rounded-lg px-1 text-left text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50")}>
          <span>{foldLabel}</span>
          <ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent className="flex min-w-0 flex-col gap-4 pt-2">
        {flatChips(folded, mode === "dock" ? "three" : "auto")}
      </CollapsibleContent>
    </Collapsible>
  ) : null;

  const tierSegment = tier ? <TierSegment {...tier} density={inChat ? "compact" : undefined} /> : null;
  const toolbarChips = chatDistribution === "start_end" && inChat
    ? [...unfolded.filter((c) => c.align !== "end"), ...unfolded.filter((c) => c.align === "end")]
    : unfolded;
  const startChips = toolbarChips.filter((c) => c.align !== "end");
  const endChips = toolbarChips.filter((c) => c.align === "end");
  const renderChatChips = (list: readonly PromptBarChip[]) => {
    const groupsForList = groupsOf(list);
    return <>
      {groupsForList.map((g) => <StyleGroup key={g.name} name={g.name} chips={g.chips} locked={locked} sheet={phone} side="bottom" compact dropdown={(chip) => dropdown(chip, true)} cards={(c, wide) => <ChipCards chip={c} locked={locked} columns={wide ? "six" : "auto"} />} />)}
      {list.filter((c) => c.presentation !== "popover" && !["cards", "tiles", "models"].includes(c.variant ?? "dropdown")).map((chip) => dropdown(chip, true))}
      {list.filter((c) => c.presentation !== "popover" && ["cards", "tiles", "models"].includes(c.variant ?? "dropdown")).map((c) => cardsSection(c))}
    </>;
  };
  const inButton = submitDetailPlacement === "in_button" && Boolean(submitDetail);
  const fieldsRow = fields.length > 0 ? <div data-slot="prompt-bar-fields" className="flex min-w-0 flex-col gap-2">{fields.map((item) => <label key={item.id} className="flex min-w-0 flex-col gap-1 text-sm">{item.label}<span className="flex gap-2"><Input aria-label={item.label} type={item.kind === "number" ? "number" : "text"} placeholder={item.placeholder} maxLength={item.maxLength} value={item.value} onChange={(event) => item.onValueChange(event.currentTarget.value)} />{item.randomize ? <Button type="button" variant="outline" aria-label={i18n._({ id: "ui.Randomize {label}", message: "Randomize {label}", values: { label: item.label } })} className="size-12 shrink-0" onClick={() => item.onValueChange(String(Math.floor(Math.random() * 2147483647)))}><Shuffle className="size-5" aria-hidden="true" /></Button> : null}</span></label>)}</div> : null;

  // VIDEO-UI-12: the label and the time as two lines inside the button. The button keeps its own name (the label); the time is its description.
  const buttonFace = (
    <span className="flex min-w-0 flex-col items-center leading-tight">
      <span>{submitLabel}</span>
      {submitDetail ? <span id={detailId} data-slot="prompt-bar-detail" className="text-sm font-normal opacity-90">{submitDetail}</span> : null}
      {shortcut ? <span data-slot="prompt-bar-shortcut" className="text-xs font-normal opacity-70">{i18n._({ id: "ui.⌘/Ctrl + Return", message: "⌘/Ctrl + Return" })}</span> : null}
    </span>
  );
  const submitButton = (sheet: boolean) => (
    <Button
      type={sheet ? "button" : "submit"}
      size="lg"
      width="full"
      disabled={!ready}
      aria-describedby={submitDetail ? detailId : undefined}
      aria-label={inButton ? submitLabel : undefined}
      className={cn(inButton && "h-16")}
      onClick={sheet ? () => { if (ready) { setSheetOpen(false); onSubmit(); } } : undefined}
    >{inButton || shortcut ? buttonFace : submitLabel}</Button>
  );
  const detailLine = submitDetail && !inButton ? <p id={detailId} data-slot="prompt-bar-detail" className="text-center text-sm text-muted-foreground">{submitDetail}</p> : null;

  if (mode === "console") {
    const foldedChanged = folded.filter((chip) => chip.quietValue === undefined || String(chip.quietValue) !== String(chip.value)).length;
    const selectedCount = changedCountChip === "fold" ? foldedChanged : chips.filter((chip) => chip.id === changedCountChip && (chip.quietValue === undefined || String(chip.quietValue) !== String(chip.value))).length;
    const submitDisabled = !ready;
    const consoleContents = <div ref={consoleWrap} data-slot="prompt-bar-console-wrap" className={cn("fixed inset-x-0 bottom-[var(--phone-nav-offset,0px)] z-30 mx-auto w-[min(992px,calc(100%-32px))] pb-[env(safe-area-inset-bottom,0px)] lg:sticky lg:inset-x-auto lg:bottom-0 lg:pb-0", className)}>
      <form data-slot="prompt-bar" data-placement="console" data-mode="console" data-layout={barLayout} className="" onSubmit={(e) => { e.preventDefault(); trySubmit(); }} onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !composing.current) { e.preventDefault(); trySubmit(); } }}>
        {status ? <div role="status" data-status={status.state} className={cn("mb-2 flex min-h-7 w-fit max-w-full items-center gap-2 rounded-full bg-[var(--surface-1)] px-3 py-1 text-xs ring-1 ring-inset ring-[var(--hairline)]", status.state === "blocked" ? "text-[var(--color-status-warning-ink)]" : "text-muted-foreground")}><span className="min-w-0 flex-1 truncate">{status.text}</span>{status.remedyLabel ? <Button type="button" variant="outline" className="h-7 min-h-7" onClick={status.onRemedy}>{status.remedyLabel}</Button> : null}</div> : null}
        <div data-slot="prompt-bar-console-box" className="relative grid grid-cols-1 items-end gap-3 rounded-[var(--radius-console)] border border-[var(--elevation-hairline)] bg-[var(--surface-glass)] p-3 pl-4 shadow-[var(--shadow-glass)] backdrop-blur-[var(--glass-blur)] backdrop-saturate-[var(--glass-saturate)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-[var(--hairline-hi)] focus-within:border-[var(--accent-line)] lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-4">
          <div data-slot="prompt-bar-console-field" className="min-w-0 flex-1">
            <Textarea aria-label={label} placeholder={placeholder} value={value} maxLength={maxLength} onChange={(e) => onValueChange(e.target.value)} onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; }} onKeyDown={(e) => { if ((shortcut === "mod+enter" || !shortcut) && (e.metaKey || e.ctrlKey) && e.key === "Enter" && !composing.current) { e.preventDefault(); trySubmit(); } }} className="min-h-[68px] resize-none rounded-none border-0 bg-transparent p-0 text-[13px] leading-5 shadow-none placeholder:text-[var(--foreground-3)] focus-visible:ring-0" />
            {chips.length ? <div data-slot="prompt-bar-console-chips" className="-ml-2 mt-2 flex min-w-0 flex-nowrap snap-x snap-mandatory touch-pan-x items-center gap-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none] data-[overflow=true]:[mask-image:linear-gradient(to_right,black_calc(100%-var(--chip-scroll-fade,28px)),transparent)] [&::-webkit-scrollbar]:hidden lg:flex-wrap lg:overflow-visible lg:snap-none">
              {unfolded.map((chip) => <div key={chip.id} className="shrink-0 snap-start lg:snap-align-none">{consoleChip(chip)}</div>)}
              {folded.length ? <Collapsible data-slot="prompt-bar-console-more" className="flex shrink-0 snap-start lg:snap-align-none"><CollapsibleTrigger asChild><button type="button" className="flex min-h-[var(--ctl)] items-center gap-1 rounded-[var(--radius-pill)] bg-[var(--chip-fill)] px-3 text-[13px] font-medium hover:bg-[var(--chip-hover)]">{moreChipLabel}{selectedCount > 0 ? <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--accent-soft)] px-1 text-[11px]">{selectedCount}</span> : null}<ChevronDown className="size-3.5" aria-hidden="true" /></button></CollapsibleTrigger><CollapsibleContent className="absolute bottom-full mb-2 flex flex-wrap gap-1 rounded-xl bg-card p-2 shadow-lg">{folded.map(consoleChip)}</CollapsibleContent></Collapsible> : null}</div> : null}
          </div>
          <div className="flex w-full flex-col items-stretch gap-1 lg:w-auto lg:items-center">{submitDetail ? <span id={detailId} data-slot="prompt-bar-detail" className="text-center text-xs text-muted-foreground">{submitDetail}</span> : null}<button type="submit" aria-label={submitLabel} aria-disabled={submitDisabled} onClick={(e) => { if (submitDisabled) e.preventDefault(); }} className={cn("min-h-[var(--ctl-touch)] w-full rounded-[var(--radius-dock)] bg-primary px-5 text-base font-semibold text-primary-foreground shadow-[var(--elevation-accent)] active:scale-[var(--press-scale-large)] lg:w-auto", submitDisabled && "opacity-[var(--disabled-primary)]")}>{submitLabel}</button></div>
        </div>
      </form>
    </div>;
    return phone && typeof document !== "undefined" ? createPortal(consoleContents, document.body) : consoleContents;
  }

  // ---- inline: the original block, in its original order ----
  if (mode === "inline") {
    const groups = groupsOf(unfolded);
    const plainChips = unfolded.filter((c) => c.presentation !== "popover");
    if (inComposer) {
      if (modeEnabled && currentMode) {
        const preserveField = (action: () => void) => {
          const start = field.current?.selectionStart ?? value.length;
          const end = field.current?.selectionEnd ?? start;
          action();
          requestAnimationFrame(() => {
            field.current?.focus();
            field.current?.setSelectionRange(start, end);
          });
        };
        const slots = currentMode.references ?? [];
        const topRowOpen = slots.length > 0 || Boolean(currentMode.presets?.chips.length) || Boolean(currentMode.onAdd);
        const tools = currentMode.tools ?? [];
        const qualityChip = qualityChipFor(quality);
        const primary = currentMode.primary?.label ?? modeSubmitLabel;
        const primaryDetail = currentMode.primary?.detail;
        return (
          <form data-slot="prompt-bar" data-layout={barLayout} data-composer-modes="true" className="flex w-full min-w-0 flex-col gap-2" onSubmit={(e) => { e.preventDefault(); trySubmit(); }} onKeyDown={(e) => { if (e.key === "Escape") { setActiveChoiceMenu(null); } }}>
            {errorRow}
            <div data-slot="prompt-bar-composer" data-chat-input="true" data-unified="true" className="surface-float flex min-w-0 flex-col gap-3 p-4 transition-colors [--elev-2-radius:30px] focus-within:ring-3 focus-within:ring-ring/20 sm:p-6">
              <ComposerModeZone modeId={currentMode.id} open={topRowOpen}>
                <div data-slot="prompt-bar-mode-attachments" className="flex min-w-0 flex-wrap items-center gap-2 pb-3">
                  {currentMode.onAdd ? <ComposerAddButton onAdd={currentMode.onAdd} disabledReason={currentMode.addDisabledReason} /> : null}
                  <ComposerSlots slots={slots} />
                  {currentMode.presets ? <div className="ml-auto shrink-0"><ComposerPresetsButton presets={currentMode.presets} /></div> : null}
                </div>
              </ComposerModeZone>
              {fieldsRow}
              <div data-slot="prompt-bar-mode-field" data-mode={currentMode.id} className="flex min-w-0 items-start gap-1">
                <div className="min-w-0 flex-1">{textbox(5, "min-h-[4.5rem] resize-none px-1 text-xl leading-8 md:text-xl placeholder:text-muted-foreground")}</div>
                <ComposerFieldTools tools={tools} hasText={!empty} reasons={currentMode.toolDisabledReasons} onTool={(tool) => { if (currentMode.onTool) currentMode.onTool(tool); else if (tool === "clear") { onValueChange(""); field.current?.focus(); } }} />
              </div>
              <div data-slot="prompt-bar-composer-controls" className="flex min-w-0 flex-nowrap items-center gap-1 pt-1">
                {modes!.length > 1 ? <ComposerModePill modes={modes!} mode={currentMode.id} onModeChange={(id) => onModeChange?.(id)} onChosen={preserveField} /> : null}
                <ComposerModeZone modeId={currentMode.id} open className="min-w-0 flex-1">
                  <ComposerChips chips={currentMode.chips ?? []} quality={qualityChip} />
                </ComposerModeZone>
                {currentMode.options?.map((option) => {
                  const OptionIcon = option.icon ? getIcon(option.icon) : null;
                  const chosen = option.value ?? modeChoices[option.id] ?? option.choices[0]?.value;
                  const chosenText = option.choices.find((choice) => choice.value === chosen)?.label ?? option.label;
                  return <div key={option.id} className="relative">
                    <button type="button" aria-haspopup="listbox" aria-expanded={activeChoiceMenu === option.id} aria-label={`${option.label}: ${chosenText}`} onClick={() => setActiveChoiceMenu((id) => id === option.id ? null : option.id)} className={`flex min-h-12 items-center gap-1.5 rounded-full px-3 text-base text-foreground transition-colors hover:bg-foreground/5 ${hitArea(1)}`}>
                      {OptionIcon ? <OptionIcon className="size-5" aria-hidden="true" /> : null}<span>{chosenText}</span><ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
                    </button>
                    {activeChoiceMenu === option.id ? <div role="listbox" aria-label={option.label} className="absolute bottom-full left-0 z-50 mb-2 min-w-40 motion-reveal surface-menu p-1.5 text-popover-foreground">{option.choices.map((choice) => <button key={choice.value} type="button" role="option" aria-selected={choice.value === chosen} onClick={() => { setModeChoices((all) => ({ ...all, [option.id]: choice.value })); option.onValueChange?.(choice.value); setActiveChoiceMenu(null); }} className="flex min-h-12 w-full items-center rounded-lg px-3 text-left text-sm hover:bg-muted">{choice.label}</button>)}</div> : null}
                  </div>;
                })}
                {primaryDetail ? <span id={detailId} className="sr-only">{primaryDetail}</span> : null}
                <Button type="submit" size="lg" shape="pill" disabled={!ready} className={cn("ml-auto size-14 shrink-0 gap-2 bg-linear-to-br from-primary to-primary/80 px-0 sm:h-14 sm:w-auto sm:px-6", hitArea(1))} aria-label={primary} aria-describedby={primaryDetail ? detailId : undefined} title={primaryDetail ? `${primary} · ${primaryDetail}` : primary}><span className="hidden sm:inline">{primary}</span><ArrowUp className="size-5" aria-hidden="true" /></Button>
              </div>
            </div>
            {disabledNote}
          </form>
        );
      }
      return (
        <form data-slot="prompt-bar" data-layout={barLayout} className={cn("flex w-full min-w-0 flex-col gap-2", className)} onSubmit={(e) => { e.preventDefault(); trySubmit(); }}>
          {errorRow}
          <div data-slot="prompt-bar-composer" data-chat-input={inChat ? "true" : undefined} className={cn("flex min-w-0 flex-col rounded-2xl border border-input bg-background p-2 shadow-sm transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30", inChat ? "gap-1" : "gap-2")}>
            {fieldsRow}
            {refsRow(rowRefs)}
            {inChat && inField?.value ? <InFieldThumb reference={inField} locked={locked} compact /> : null}
            {fieldBox(5, false)}
            {suggestionRow}
            {suggestedRow}
            {inChat || leading || groups.length > 0 || plainChips.length > 0 || tierSegment ? (
              <div data-slot="prompt-bar-composer-controls" className={cn("flex min-w-0 flex-wrap items-center gap-1.5", inChat ? "pt-1" : "border-t border-border/70 pt-2")}>
                {inChat && inField && !inField.value && inField.placement !== "tile" ? (
                  <button type="button" aria-label={i18n._({ id: "ui.Add {label}", message: "Add {label}", values: { label: inField.label } })} title={inField.label} disabled={locked || inField.disabled} onClick={inField.onPick} className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 sm:size-9">
                    <Plus className="size-5" aria-hidden="true" />
                  </button>
                ) : null}
                {leading}
                {modeControl}
                {chatDistribution === "start_end" && inChat ? (
                  <>
                    {renderChatChips(startChips)}
                    <span className="flex-1" aria-hidden="true" />
                    {renderChatChips(endChips)}
                  </>
                ) : <>
                    {groups.map((g) => <StyleGroup key={g.name} name={g.name} chips={g.chips} locked={locked} sheet={phone} side="bottom" compact={inChat} dropdown={(chip) => dropdown(chip, inChat)} cards={(c, wide) => <ChipCards chip={c} locked={locked} columns={wide ? "six" : "auto"} />} />)}
                    {plainChips.filter((c) => !["cards", "tiles", "models"].includes(c.variant ?? "dropdown")).map((chip) => dropdown(chip, inChat))}
                    {plainChips.filter((c) => ["cards", "tiles", "models"].includes(c.variant ?? "dropdown")).map((c) => cardsSection(c))}
                  </>}
                {!(inChat && chatDistribution === "start_end") ? tierSegment : null}
                {inChat && submitDetail ? <span id={detailId} className="sr-only min-w-0 truncate px-1 text-xs text-muted-foreground lg:not-sr-only">{submitDetail}</span> : null}
                {inChat ? (
                  chatDistribution === "start_end" ? (
                    <div data-slot="prompt-bar-trailing-controls" className="ml-auto flex shrink-0 items-center gap-1">
                      {tierSegment}
                      <Button type="submit" size="icon" shape="pill" disabled={!canChatSubmit} className="size-11 shrink-0 sm:size-9" aria-describedby={submitDetail ? detailId : undefined} aria-label={submitLabel} title={submitDetail ? `${submitLabel} · ${submitDetail}` : submitLabel}>
                        <ArrowUp className="size-5" aria-hidden="true" />
                      </Button>
                    </div>
                  ) : <Button type="submit" size="icon" shape="pill" disabled={!ready} className="ml-auto size-11 shrink-0 sm:size-9" aria-describedby={submitDetail ? detailId : undefined} aria-label={submitLabel} title={submitDetail ? `${submitLabel} · ${submitDetail}` : submitLabel}>
                    <ArrowUp className="size-5" aria-hidden="true" />
                  </Button>
                ) : (
                  <Button type="submit" shape={shape === "pill" ? "pill" : undefined} disabled={!ready} className="ml-auto min-h-12 shrink-0 px-4" aria-describedby={submitDetail ? detailId : undefined} aria-label={inButton ? submitLabel : undefined}>
                    {inButton ? buttonFace : submitLabel}
                  </Button>
                )}
              </div>
            ) : null}
            {fold}
          </div>
          {detailLine}
          {disabledNote}
        </form>
      );
    }
    return (
      <form
        data-slot="prompt-bar"
        className={cn("flex w-full min-w-0 flex-col gap-3", className)}
        onSubmit={(e) => { e.preventDefault(); trySubmit(); }}
      >
        {errorRow}
        {fieldsRow}
        {fieldBox(8, false)}
        {suggestionRow}
        {suggestedRow}
        {refsRow(rowRefs)}
        {plainChips.filter((c) => ["cards", "tiles", "models"].includes(c.variant ?? "dropdown")).map((c) => cardsSection(c))}
        {leading || groups.length > 0 || plainChips.some((c) => !["cards", "tiles", "models"].includes(c.variant ?? "dropdown")) ? (
          <div data-slot="prompt-bar-chips" className="flex min-w-0 flex-nowrap touch-pan-x items-center gap-2 overflow-x-auto overflow-y-hidden sm:flex-wrap sm:overflow-visible">
            {leading}
            {groups.map((g) => <StyleGroup key={g.name} name={g.name} chips={g.chips} locked={locked} sheet={phone} side="bottom" dropdown={dropdown} cards={(c, wide) => <ChipCards chip={c} locked={locked} columns={wide ? "six" : "auto"} />} />)}
            {plainChips.filter((c) => !["cards", "tiles", "models"].includes(c.variant ?? "dropdown")).map((chip) => dropdown(chip))}
          </div>
        ) : null}
        {tierSegment}
        {fold}
        <div className="flex items-center gap-3">
          <Button type="submit" shape={shape === "pill" ? "pill" : undefined} disabled={!ready} className={cn("min-h-[48px] px-6", inButton && "h-16")} aria-describedby={submitDetail ? detailId : undefined} aria-label={inButton ? submitLabel : undefined}>{inButton ? buttonFace : submitLabel}</Button>
        </div>
        {detailLine}
        {disabledNote}
      </form>
    );
  }

  // ---- panel: a pane that scrolls inside itself, the submit pinned at its foot ----
  if (mode === "panel") {
    const groups = groupsOf(unfolded);
    const seen = new Set<string>();
    // Cards and popover groups in authored order; dropdown chips follow the tier.
    const ordered: ReactNode[] = [];
    for (const chip of unfolded) {
      if (chip.presentation === "popover") {
        const name = chip.group ?? chip.label;
        if (seen.has(name)) continue;
        seen.add(name);
        const g = groups.find((x) => x.name === name)!;
        ordered.push(<StyleGroup key={`g-${name}`} name={name} chips={g.chips} locked={locked} sheet={false} side="right" block dropdown={dropdown} cards={(c, wide) => <ChipCards chip={c} locked={locked} columns={wide ? "six" : "auto"} />} />);
      } else if (["cards", "tiles", "models"].includes(chip.variant ?? "dropdown")) ordered.push(cardsSection(chip));
    }
    const dropdowns = unfolded.filter((c) => c.presentation !== "popover" && !["cards", "tiles", "models"].includes(c.variant ?? "dropdown"));
    const settingRows = dropdowns.filter((chip) => chip.trigger === "row");
    const otherDropdowns = dropdowns.filter((chip) => chip.trigger !== "row");
    return (
      <form
        data-slot="prompt-bar"
        data-placement="panel"
        data-mode="panel"
        data-layout={barLayout}
        className={cn("flex min-h-0 w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground lg:sticky lg:top-4 lg:max-h-[calc(100dvh-var(--prompt-panel-offset))]", className)}
        onSubmit={(e) => { e.preventDefault(); trySubmit(); }}
      >
        {/* The words stay in view at the top and Reset and Generate stay at the foot; only what lies between them scrolls (SCROLL-PANES-01). */}
        <div data-slot="prompt-bar-head" className="flex min-w-0 shrink-0 flex-col gap-4 px-4 pt-4">
          {errorRow}
          {fieldBox(10, false)}
        </div>
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a keyboard-scrollable region, not a widget (DetailPane's own precedent). */}
        <div data-slot="prompt-bar-body" tabIndex={0} aria-label={optionsLabel} role="group" className={cn("flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4", FOCUS_RING_INSET)}>
          {suggestionRow}
          {suggestedRow}
          {refsRow(rowRefs)}
          {ordered}
          {tierSegment}
          {leading || otherDropdowns.length > 0 ? <div data-slot="prompt-bar-chips" className="flex min-w-0 flex-col gap-2">{leading}{otherDropdowns.map((chip) => dropdown(chip))}</div> : null}
          {settingRows.length > 0 ? <div data-slot="prompt-bar-setting-rows" className="grid min-w-0 grid-cols-2 gap-2">{settingRows.map((chip) => dropdown(chip))}</div> : null}
          {fold}
        </div>
        <div data-slot="prompt-bar-foot" className="flex shrink-0 flex-col gap-2 border-t border-border p-4">
          {status ? <div role="status" data-status={status.state} className="flex min-h-12 items-center gap-2 text-sm text-muted-foreground">{status.state === "loading" ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <span className={cn("size-2 rounded-full", status.state === "ready" ? "bg-primary" : "bg-destructive")} aria-hidden="true" />}<span className="min-w-0 flex-1">{status.text}</span>{status.remedyLabel ? <Button type="button" variant="outline" className="min-h-12" onClick={status.onRemedy}>{status.remedyLabel}</Button> : null}</div> : null}
          {reset || menu.length ? <div className="flex min-h-12 items-center gap-2">{reset ? <Button type="button" variant="ghost" className="min-h-12" onClick={onReset}><RotateCcw className="size-4" aria-hidden="true" />{i18n._({ id: "ui.Reset", message: "Reset" })}</Button> : null}{menu.length ? <DropdownFooterMenu items={menu} /> : null}</div> : null}
          {submitButton(false)}
          {detailLine}
          {disabledNote}
        </div>
      </form>
    );
  }

  // ---- dock: the box, Options and a round submit; everything else in a bottom sheet ----
  return (
    <>
      <div aria-hidden="true" data-slot="prompt-bar-dock-spacer" className="h-[calc(7rem+var(--phone-nav-offset,0px))] shrink-0" />
      <form
        data-slot="prompt-bar"
        data-placement="panel"
        data-mode="dock"
        className={cn("fixed inset-x-0 bottom-[var(--phone-nav-offset,0px)] z-30 flex min-w-0 flex-col gap-2 border-t border-border bg-background px-3 pt-3", className)}
        onSubmit={(e) => { e.preventDefault(); trySubmit(); }}
      >
        {suggestionRow}
        {suggestedRow}
        {disabledReason || error ? <div className="flex flex-col gap-1">{notes}</div> : null}
        <div className="flex min-w-0 items-end gap-2">
          {fieldBox(4, true)}
          <Button type="button" variant="outline" size="icon" shape="pill" aria-label={optionsLabel} aria-haspopup="dialog" aria-expanded={sheetOpen} disabled={locked} onClick={() => setSheetOpen(true)}>
            <SlidersHorizontal className="size-5" aria-hidden="true" />
          </Button>
          <Button type="submit" size="icon" shape="pill" aria-label={submitLabel} disabled={!ready}>
            <ArrowUp className="size-5" aria-hidden="true" />
          </Button>
        </div>
        {phone && unfolded.length ? <ComposerChips chips={unfolded.map((chip) => ({ id: chip.id, label: chip.label, group: chip.group, options: openOptions(chip).map((option) => ({ value: option.value, label: option.label, icon: option.icon as IconName | undefined })), value: chip.value, onValueChange: chip.onValueChange, quietValue: chip.quietValue as string | number | undefined }))} layout="scroll-row" quiet /> : null}
      </form>
      <Drawer open={sheetOpen} onOpenChange={setSheetOpen}>
        <DrawerContent aria-describedby={undefined}>
          <DrawerHeader><DrawerTitle>{optionsLabel}</DrawerTitle></DrawerHeader>
          {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a keyboard-scrollable region, not a widget. */}
          <div data-slot="prompt-bar-sheet-body" tabIndex={0} role="group" aria-label={optionsLabel} className={cn("flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4", FOCUS_RING_INSET)}>
            {refsRow([...(inField && !inField.value ? [inField] : []), ...rowRefs])}
            {flatChips(unfolded.filter((c) => c.variant === "cards"), "three")}
            {tierSegment}
            {flatChips(unfolded.filter((c) => c.variant !== "cards"), "three")}
            {fold}
          </div>
          <DrawerFooter className="border-t border-border">
            {status ? <div role="status" data-status={status.state} className="flex min-h-12 items-center gap-2 text-sm text-muted-foreground">{status.state === "loading" ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <span className={cn("size-2 rounded-full", status.state === "ready" ? "bg-primary" : "bg-destructive")} aria-hidden="true" />}<span className="min-w-0 flex-1">{status.text}</span>{status.remedyLabel ? <Button type="button" variant="outline" className="min-h-12" onClick={status.onRemedy}>{status.remedyLabel}</Button> : null}</div> : null}
            {reset || menu.length ? <div className="flex min-h-12 items-center gap-2">{reset ? <Button type="button" variant="ghost" className="min-h-12" onClick={onReset}><RotateCcw className="size-4" aria-hidden="true" />{i18n._({ id: "ui.Reset", message: "Reset" })}</Button> : null}{menu.length ? <DropdownFooterMenu items={menu} /> : null}</div> : null}
            {submitButton(true)}
            {detailLine}
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </>
  );
}

function DropdownFooterMenu({ items }: { items: readonly { label: string; icon?: string; onSelect: () => void }[] }) {
  return <DropdownMenu><DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon" aria-label={i18n._({ id: "ui.More options", message: "More options" })} className="size-12"><MoreHorizontal className="size-5" aria-hidden="true" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">{items.slice(0, 4).map((item) => { const Icon = item.icon ? getIcon(item.icon) : null; return <DropdownMenuItem key={item.label} onSelect={item.onSelect}>{Icon ? <Icon className="mr-2 size-4" aria-hidden="true" /> : null}{item.label}</DropdownMenuItem>; })}</DropdownMenuContent></DropdownMenu>;
}

function KindIcon({ kind, className }: { kind: PromptBarReference["kind"]; className?: string }) {
  if (kind === "audio") return <Mic className={className} aria-hidden="true" />;
  if (kind === "video") return <Film className={className} aria-hidden="true" />;
  return <ImageIcon className={className} aria-hidden="true" />;
}

function ReferenceGrid({ reference: ref, locked }: { reference: PromptBarReference; locked: boolean }) {
  const [group, setGroup] = useState(ref.switchGroup?.[0] ?? "");
  const ids = ref.value ? ref.value.split(",").filter(Boolean) : [];
  const limit = Math.min(8, ref.max ?? 8);
  return <section data-slot="prompt-bar-reference-grid" data-reference={ref.id} className="flex min-w-0 flex-col gap-2">
    {ref.switchGroup?.length === 2 ? <div role="group" aria-label={ref.label} className="flex min-h-12 w-full rounded-xl border border-border p-1">{ref.switchGroup.map((label) => <button key={label} type="button" aria-pressed={group === label} onClick={() => setGroup(label)} className={cn("min-h-10 flex-1 rounded-lg px-3 text-sm", group === label ? "bg-muted text-foreground" : "text-muted-foreground")}>{label}</button>)}</div> : null}
    <div className="flex min-w-0 flex-wrap items-start gap-2">
      {ids.length < limit ? <button type="button" aria-label={i18n._({ id: "ui.Add {label}", message: "Add {label}", values: { label: ref.label } })} disabled={locked || ref.disabled || Boolean(ref.disabledReason)} title={ref.disabledReason} onClick={ref.onPick} className="flex size-20 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border text-muted-foreground outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"><Plus className="size-5" aria-hidden="true" /><span className="max-w-full truncate px-1 text-xs">{i18n._({ id: "ui.Add", message: "Add" })}</span></button> : null}
      {ids.map((id, index) => <span key={id} className="group relative size-20 shrink-0 overflow-visible rounded-xl">
        <span className="flex size-20 overflow-hidden rounded-xl border bg-muted">{(ref.thumbs?.[index] ?? (index === 0 ? ref.thumb : undefined)) ? <SafeImage src={(ref.thumbs?.[index] ?? ref.thumb)!} alt={ref.label} className="size-full object-cover" /> : <KindIcon kind={ref.kind} className="m-auto size-5 text-muted-foreground" />}</span>
        <span className="pointer-events-none absolute bottom-full left-0 z-30 mb-2 hidden w-56 rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-xl group-hover:block group-focus-within:block">
          <span className="block aspect-square overflow-hidden rounded-lg bg-muted">{(ref.thumbs?.[index] ?? (index === 0 ? ref.thumb : undefined)) ? <SafeImage src={(ref.thumbs?.[index] ?? ref.thumb)!} alt="" className="size-full object-cover" /> : null}</span>
          <span className="mt-2 block text-sm font-medium">{(ref.mention ?? "@Image {n}").replace("{n}", String(index + 1))}</span>
          {ref.saveLabel ? <span className="pointer-events-auto mt-2 block"><Button type="button" variant="outline" className="min-h-12 w-full" onClick={ref.onSave}>{ref.saveLabel}</Button></span> : null}
        </span>
        <button type="button" aria-label={i18n._({ id: "ui.Remove {label} {n}", message: "Remove {label} {n}", values: { label: ref.label, n: index + 1 } })} disabled={locked} onClick={() => ref.onRemove(id)} className="absolute -right-2 -top-2 z-10 flex size-12 items-center justify-center rounded-full border bg-background text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"><X className="size-4" aria-hidden="true" /></button>
      </span>)}
      {ids.length ? <button type="button" aria-label={i18n._({ id: "ui.Clear {label}", message: "Clear {label}", values: { label: ref.label } })} disabled={locked} onClick={() => ref.onRemove()} className="flex size-20 shrink-0 items-center justify-center rounded-xl border border-border text-muted-foreground outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"><Trash2 className="size-5" aria-hidden="true" /></button> : null}
    </div>
    {ref.disabledReason ? <p className="text-sm text-muted-foreground">{ref.disabledReason}</p> : null}
  </section>;
}

/** One dashed slot of the reference row, or its filled thumbnail with a remove control. */
function ReferenceSlot({ reference: ref, locked }: { reference: PromptBarReference; locked: boolean }) {
  const ids = ref.value ? ref.value.split(",").filter(Boolean) : [];
  if ((ref.max ?? 1) > 1) return <div data-reference={ref.id} className="flex flex-wrap gap-2">{ids.map((id, index) => <span key={id} className="relative">
    <span className="flex size-20 items-center justify-center overflow-hidden rounded-lg border bg-muted">{(ref.thumbs?.[index] ?? (index === 0 ? ref.thumb : undefined)) ? <SafeImage src={(ref.thumbs?.[index] ?? ref.thumb)!} alt={ref.label} className="size-full object-cover" /> : <KindIcon kind={ref.kind} className="size-5 text-muted-foreground" />}</span>
    <button type="button" aria-label={i18n._({ id: "ui.Remove {label} {n}", message: "Remove {label} {n}", values: { label: ref.label, n: index + 1 } })} disabled={locked} onClick={() => ref.onRemove(id)} className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full border bg-background text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"><X className="size-3.5" aria-hidden="true" /></button>
  </span>)}{ids.length < ref.max! ? <button type="button" aria-label={i18n._({ id: "ui.Add {label}", message: "Add {label}", values: { label: ref.label } })} disabled={locked || ref.disabled || Boolean(ref.disabledReason)} title={ref.disabledReason} onClick={ref.onPick} className="flex size-20 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-border text-muted-foreground outline-none transition-colors hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"><Plus className="size-5" aria-hidden="true" /><span className="max-w-full truncate px-1 text-xs">{ref.label}</span></button> : null}</div>;
  return (
    <div data-reference={ref.id} className="relative">
      {ref.value ? (
        <>
          <div className="flex size-20 items-center justify-center overflow-hidden rounded-lg border bg-muted">
            {ref.thumb ? <SafeImage src={ref.thumb} alt={ref.label} className="size-full object-cover" /> : <span className="px-1 text-center text-xs text-muted-foreground">{ref.label}</span>}
          </div>
          <button type="button" aria-label={i18n._({ id: "ui.Remove {label}", message: "Remove {label}", values: { label: ref.label } })} disabled={locked} onClick={() => ref.onRemove()} className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full border bg-background text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50">
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </>
      ) : (
        <button type="button" aria-label={i18n._({ id: "ui.Add {label}", message: "Add {label}", values: { label: ref.label } })} disabled={locked || ref.disabled || Boolean(ref.disabledReason)} title={ref.disabledReason} onClick={ref.onPick} className="flex size-20 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-border text-muted-foreground outline-none transition-colors hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50">
          {ref.kind === "audio" || ref.kind === "video" ? <KindIcon kind={ref.kind} className="size-5" /> : <Plus className="size-5" aria-hidden="true" />}
          <span className="max-w-full truncate px-1 text-xs">{ref.label}</span>
        </button>
      )}
    </div>
  );
}

/** VIDEO-UI-12: the empty `tile` slot: a full-width dashed tile with an icon, the label and a one-line hint. */
function ReferenceTile({ reference: ref, locked }: { reference: PromptBarReference; locked: boolean }) {
  return (
    <button
      type="button"
      data-slot="prompt-bar-tile"
      data-reference={ref.id}
      aria-label={i18n._({ id: "ui.Add {label}", message: "Add {label}", values: { label: ref.label } })}
      disabled={locked || ref.disabled}
      onClick={ref.onPick}
      className="flex min-h-16 w-full min-w-0 items-center gap-3 rounded-xl border-2 border-dashed border-border p-3 text-left text-muted-foreground outline-none transition-colors hover:border-primary hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted"><Plus className="size-5" aria-hidden="true" /></span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-medium text-foreground">{ref.label}</span>
        {ref.hint ? <span className="text-sm text-muted-foreground">{ref.hint}</span> : null}
      </span>
    </button>
  );
}

/** The chosen in-field reference: a named thumbnail inside the prompt box with a trash control (reference 8). */
function InFieldThumb({ reference: ref, locked, compact }: { reference: PromptBarReference; locked: boolean; compact: boolean }) {
  return (
    <div data-slot="prompt-bar-infield" data-reference={ref.id} className={cn("flex min-w-0 items-center px-3", compact ? "pt-2" : "pt-3")}>
      <span className="flex min-w-0 items-center gap-2 rounded-xl border border-border bg-muted/50 p-1 pr-1">
        <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
          {ref.thumb ? <SafeImage src={ref.thumb} alt={ref.label} className="size-full object-cover" /> : <KindIcon kind={ref.kind} className="size-4 text-muted-foreground" />}
        </span>
        <span className="min-w-0 max-w-40 truncate text-sm">{ref.label}</span>
        <button type="button" aria-label={i18n._({ id: "ui.Remove {label}", message: "Remove {label}", values: { label: ref.label } })} disabled={locked} onClick={() => ref.onRemove()} className="flex size-12 shrink-0 items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50">
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      </span>
    </div>
  );
}

/** One trigger for several chips (Look, Camera, Sound): two small thumbnails and the chosen words, opening one popover, or a sheet
 * on a phone. A text chip may be in the group. */
function StyleGroup({ name, chips, locked, sheet, side, block, compact = false, dropdown, cards }: {
  name: string;
  chips: readonly PromptBarChip[];
  locked: boolean;
  sheet: boolean;
  side: "right" | "bottom";
  block?: boolean;
  compact?: boolean;
  dropdown: (chip: PromptBarChip) => ReactNode;
  cards: (chip: PromptBarChip, wide: boolean) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const banner = chips.find((c) => c.trigger !== undefined)?.trigger === "banner";
  const wide = chips.find((c) => c.popoverSize !== undefined)?.popoverSize === "wide";
  const cardChips = chips.filter((c) => ["cards", "tiles", "models"].includes(c.variant ?? "dropdown"));
  const shownChips = chips.filter((c) => c.quietValue === undefined || String(c.quietValue) !== String(c.value));
  const thumbs = shownChips.filter((c) => c.variant === "cards").map((c) => openOptions(c).find((o) => String(o.value) === String(c.value))?.media).filter((m): m is string => Boolean(m)).slice(0, 2);
  const defaults = (shownChips.length > 0 ? shownChips : chips.slice(0, 1)).map(chosenLabel).filter(Boolean).join(", ");
  const summaryTemplate = chips.find((chip) => chip.groupSummary)?.groupSummary;
  const summary = summaryTemplate ? summaryTemplate.replace(/\{([^}]+)\}/g, (_match, key: string) => chosenLabel(chips.find((chip) => chip.id === key || chip.label === key) ?? chips[0]!)) : defaults;
  const bannerSrc = cardChips.filter((c) => shownChips.includes(c)).map((c) => openOptions(c).find((o) => String(o.value) === String(c.value))?.media).find((m): m is string => Boolean(m));
  const bannerNames = cardChips.map((c) => c.label.toLowerCase());
  const bannerEyebrow = bannerNames.length > 1 ? i18n._({ id: "ui.{names} and {last}", message: "{names} and {last}", values: { names: bannerNames.slice(0, -1).join(", "), last: bannerNames[bannerNames.length - 1] } }) : (bannerNames[0] ?? name.toLowerCase());
  const bannerTrigger = (
    <button
      type="button"
      data-slot="prompt-bar-group"
      data-trigger="banner"
      data-group={name}
      disabled={locked}
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={sheet ? () => setOpen(true) : undefined}
      className="group/banner relative block aspect-[16/6] w-full min-w-0 overflow-hidden rounded-2xl border border-input bg-muted text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
    >
      {bannerSrc ? <span className="absolute inset-0"><OptionThumb src={bannerSrc} /></span> : null}
      <span aria-hidden="true" className="absolute inset-0 bg-[image:var(--art-scrim)]" />
      <span className="absolute inset-x-0 bottom-0 flex min-w-0 items-end justify-between gap-3 p-3 text-[var(--art-foreground)]">
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-xs uppercase tracking-wide">{bannerEyebrow}</span>
          <span className="truncate text-lg font-semibold">{summary}</span>
        </span>
        <span className="flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-[var(--art-overlay)] px-3 text-sm font-medium">
          {i18n._({ id: "ui.Change", message: "Change" })}
          <ChevronDown className="size-4" aria-hidden="true" />
        </span>
      </span>
    </button>
  );
  // The banner's visible name sits above it, outside the button, so the popover trigger stays the button itself.
  const labelled = (node: ReactNode) => banner ? (
    <div data-slot="prompt-bar-banner" className="flex min-w-0 flex-col gap-1.5">
      <span className="text-sm font-medium text-muted-foreground">{name}</span>
      {node}
    </div>
  ) : node;
  const trigger = banner ? bannerTrigger : (
    <button
      type="button"
      data-slot="prompt-bar-group"
      data-group={name}
      disabled={locked}
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={sheet ? () => setOpen(true) : undefined}
      aria-label={compact ? `${name}: ${summary}` : undefined}
      className={cn("flex min-w-0 items-center border border-input bg-transparent text-left outline-none transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50", compact ? "min-h-11 shrink-0 gap-1.5 rounded-full px-3 py-1 text-sm sm:min-h-9" : "min-h-12 gap-3 rounded-2xl p-2 pr-3", block ? "w-full" : "shrink-0")}
    >
      {!compact && thumbs.length > 0 ? (
        <span className="flex shrink-0 gap-1">
          {thumbs.map((src, i) => <span key={i} className="size-10 overflow-hidden rounded-lg bg-muted"><OptionThumb src={src} /></span>)}
        </span>
      ) : null}
      <span className={cn("flex min-w-0", compact ? "items-center" : "flex-1 flex-col")}>
        {!compact ? <span className="text-xs font-medium text-muted-foreground">{name}</span> : null}
        <span className={cn("truncate", compact ? "text-sm" : "text-sm")}>{compact ? `${name}: ${summary}` : summary}</span>
      </span>
      <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </button>
  );
  const wideCards = wide && !sheet;
  const section = (chip: PromptBarChip) => (
    <div key={chip.id} data-slot="prompt-bar-cards" className="flex min-w-0 flex-col gap-1.5">
      <span className="text-sm font-medium text-muted-foreground">{chip.label}</span>
      {cards(chip, wideCards)}
    </div>
  );
  const body = (
    <div data-slot="prompt-bar-group-body" data-size={wideCards ? "wide" : undefined} className="flex min-w-0 flex-col gap-4">
      {chips.map((chip) => ["cards", "tiles", "models"].includes(chip.variant ?? "dropdown") ? section(chip) : <div key={chip.id} className="flex min-w-0 flex-wrap gap-2">{dropdown({ ...chip, iconOnly: false })}</div>)}
      <Button type="button" variant="outline" width="full" onClick={() => setOpen(false)}>{i18n._({ id: "ui.Done", message: "Done" })}</Button>
    </div>
  );
  if (sheet) {
    return (
      <>
        {labelled(trigger)}
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerContent aria-describedby={undefined}>
            <DrawerHeader><DrawerTitle>{name}</DrawerTitle></DrawerHeader>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">{body}</div>
          </DrawerContent>
        </Drawer>
      </>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      {labelled(<PopoverTrigger asChild>{trigger}</PopoverTrigger>)}
      <PopoverContent width="auto" side={side} align="start" aria-label={name} className={cn("max-h-[min(70dvh,36rem)] overflow-y-auto", wide ? "w-[min(92vw,47.5rem,var(--radix-popper-available-width,92vw))]" : "w-[min(92vw,32rem,var(--radix-popper-available-width,92vw))]")}>
        {body}
      </PopoverContent>
    </Popover>
  );
}
