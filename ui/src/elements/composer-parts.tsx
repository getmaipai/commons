"use client";

// ONE-COMPOSER-2026-11-13 (COMPOSER-01 and COMPOSER-02): the parts of the one composer, defined once. `PromptBar` (Create pages, the Home
// ask box) and the chat `Thread` both draw these; neither keeps a second copy. Every part is data in, events out: the host decides what
// a mode means, the kit draws it. Motion comes from the MOTION-01 tokens only (`motion-fade`, `--motion-collapse-*`), so reduced motion
// and the calm setting already zero it.

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Box, ChevronDown, Film, Image as ImageIcon, MapPin, Music, Plus, Sparkles, Trash2, User, Wand2, X, Eraser, SlidersHorizontal } from "lucide-react";
import { cn } from "cn";
import { hitArea } from "../utils";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "../ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { useIsPhoneLayout } from "../hooks/useIsPhoneLayout";
import { SafeImage } from "../primitives/SafeImage";
import { OptionCards, type LockedOptionCard, type OptionCard } from "./option-cards";
import { i18n } from "@/kit/i18n";
import { getIcon, type IconName } from "../icons";

/** The band the host reports for the signed-in person. Anything but `adult` is treated as restricted. */
export type ComposerBand = "child" | "teen" | "adult";

export type ComposerTool = "clear" | "improve" | "lyrics";

export interface ComposerSlotData {
  id: string;
  label: string;
  kind: "picture" | "character" | "place" | "prop" | "audio" | "video";
  /** The most files this slot takes (shown in the accessible name of an empty slot when above one). */
  max?: number;
  /** The chosen file id; empty or absent while the slot is empty. */
  value?: string | null;
  /** Resolved thumbnail addresses, aligned with comma-separated ids in value. */
  thumbs?: readonly (string | undefined)[];
  /** A resolved address for the thumbnail of a filled slot. */
  thumb?: string;
  onPick?: () => void;
  onRemove?: (id?: string) => void;
  /** Set when the slot cannot be filled right now; the plain reason shows as its tooltip and accessible description. */
  disabledReason?: string;
}

export interface ComposerChipOptionData {
  value: string | number;
  label: string;
  icon?: IconName;
  /** One plain line under the label in the popover (for Quality: "Fast", "More detail", "Best quality"). */
  detail?: string;
}

/** One value the person chooses. Chips with the same `group` open one popover. `disabledReason` draws the chip disabled with the reason. */
export interface ComposerChipData {
  id: string;
  label: string;
  group?: string;
  options: readonly ComposerChipOptionData[];
  value: string | number;
  onValueChange: (value: string | number) => void;
  disabledReason?: string;
  /** COMPOSER-03: `cards` draws the options as picture cards (a Look or Camera loop) inside the group's one popover, with `cardOptions`
   * (which may end in one locked tile). Plain `options` still name the choice in the trigger's words. */
  variant?: "cards";
  cardOptions?: readonly (OptionCard | LockedOptionCard)[];
  /** COMPOSER-03: while this value is chosen the chip adds nothing to the trigger's words (an "Auto" or "No style" default). */
  quietValue?: string | number;
  /** COMPOSER-03: one plain line under the options while the chip is open. */
  note?: string;
  /** The chip's small icon (a name from the kit's icon set). A group shows the first icon any of its chips sets, else a sliders icon. */
  icon?: IconName;
  /** Draw only the selected option icon in the grouped trigger; its accessible name still identifies the choice. */
  iconOnly?: boolean;
  size?: "default" | "compact";
}

/** The Presets button: one popover over chips the host already has (templates, styles, formats). */
export interface ComposerPresetsData {
  label?: string;
  chips: readonly ComposerChipData[];
}

export interface ComposerPrimaryData {
  label: string;
  /** A time, never a price (VIDEO-UI-03). Shown as the button's description. */
  detail?: string;
}

/** One mode of the one composer. Data only: the host owns what a mode does. */
export interface ComposerModeData {
  id: string;
  label: string;
  icon: IconName;
  /** Cross-faded into the field when this mode is picked. */
  placeholder?: string;
  /** One line of help, shown under the label in the mode menu. */
  description?: string;
  references?: readonly ComposerSlotData[];
  chips?: readonly ComposerChipData[];
  presets?: ComposerPresetsData;
  tools?: readonly ComposerTool[];
  /** Why a tool is unavailable right now (a plain line), by tool. */
  toolDisabledReasons?: Partial<Record<ComposerTool, string>>;
  primary?: ComposerPrimaryData;
  /** "risky": the quiet footer pill shows this mode's name in the attention colour while it is picked (a mode that acts without asking). */
  tone?: "risky" | undefined;
  /** A mode that can run on its chips alone ("make a sound"): the primary button is on with no words. Default off. */
  allowEmpty?: boolean;
  /** The round "+" at the start of the top row (the attach menu). Drawn only when given. */
  onAdd?: () => void;
  /** Draws the "+" disabled, with this plain line as its reason. */
  addDisabledReason?: string;
}

export type ComposerQualityKind = "tier" | "thinking" | "model";

export interface ComposerQualityOption {
  value: string;
  label: string;
  detail?: string;
  /** `tier` (Standard, Boost, Max) is offered to everyone. `thinking` and `model` are offered to adults only. Default `tier`. */
  kind?: ComposerQualityKind;
}

/** The one Quality chip (Standard, Boost, Max), in the same place in chat and in Create. */
export interface ComposerQualityData {
  value: string;
  onValueChange: (value: string) => void;
  options: readonly ComposerQualityOption[];
  /** The band comes in as data. Missing counts as restricted: no Thinking and no model choice. */
  band?: ComposerBand;
  label?: string;
  disabledReason?: string;
}

/** What the kit shows of a Quality chip for this band. A child or teen never sees Thinking or a model choice. */
export function qualityChipFor(quality: ComposerQualityData | undefined): ComposerChipData | null {
  if (!quality) return null;
  const adult = quality.band === "adult";
  const options = quality.options.filter((o) => adult || (o.kind ?? "tier") === "tier");
  if (options.length === 0) return null;
  const value = options.some((o) => o.value === quality.value) ? quality.value : options[0]!.value;
  return {
    id: "quality",
    label: quality.label ?? i18n._({ id: "ui.Quality", message: "Quality" }),
    options: options.map(({ value: v, label, detail }) => ({ value: v, label, detail })),
    value,
    onValueChange: (next) => quality.onValueChange(String(next)),
    disabledReason: quality.disabledReason,
  };
}

/** The value of `data-placeholder-fade`: it flips between two names when the placeholder changes, which restarts the CSS cross-fade
 * (tokens.css) without remounting the field, so focus and the caret stay put. Undefined until the first change. */
export function usePlaceholderFade(placeholder: string | undefined): "a" | "b" | undefined {
  const [flip, setFlip] = useState<"a" | "b" | undefined>(undefined);
  const previous = useRef(placeholder);
  useEffect(() => {
    if (previous.current === placeholder) return;
    previous.current = placeholder;
    setFlip((f) => (f === "a" ? "b" : "a"));
  }, [placeholder]);
  return flip;
}

const SLOT_ICON = { picture: ImageIcon, character: User, place: MapPin, prop: Box, audio: Music, video: Film } as const;

// One look for every control in the panel: plain text-and-icon buttons with a small chevron, no box, no select border. Only the mode pill
// (a raised surface) and the Presets pill (a soft fill) are drawn as shapes.
const CHIP = `flex min-h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-[var(--chip-fill)] px-4 text-base text-foreground transition-colors hover:bg-[var(--chip-hover)] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-expanded:bg-[var(--chip-hover)] disabled:opacity-50 ${hitArea(1)}`;
const RAISED = `flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-[var(--surface-1)] px-4 text-base font-medium text-foreground shadow-sm ring-1 ring-inset ring-[var(--hairline)] transition-colors hover:bg-foreground/5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${hitArea(1)}`;
const QUIET = `flex min-h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-1.5 text-xs font-medium leading-6 text-muted-foreground transition-colors hover:text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50`;
const SOFT = `flex min-h-12 shrink-0 whitespace-nowrap items-center gap-2 rounded-full bg-foreground/5 px-4 text-base text-foreground transition-colors hover:bg-foreground/10 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${hitArea(1)}`;

function chosenLabel(chip: ComposerChipData): string {
  if (chip.quietValue !== undefined && String(chip.quietValue) === String(chip.value)) return "";
  return chip.options.find((o) => String(o.value) === String(chip.value))?.label ?? "";
}

/** The mode pill: an icon and the mode's words, opening the list of modes. A listbox with arrow keys, Enter and Escape. */
export function ComposerModePill({ modes, mode, onModeChange, onChosen, quiet = false }: {
  /** The footer look: small muted text and a chevron, no fill or ring; the list opens upward from its right edge. */
  quiet?: boolean;
  modes: readonly ComposerModeData[];
  mode: string;
  onModeChange: (id: string) => void;
  /** Called around the change so a host can keep the field's focus and caret. */
  onChosen?: (change: () => void) => void;
}) {
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  // The list opens upward from the pill; where the box sits high on the screen (a short window, an empty chat) there is no room above, so it opens downward instead.
  const [below, setBelow] = useState(false);
  const button = useRef<HTMLButtonElement | null>(null);
  const list = useRef<HTMLDivElement | null>(null);
  const current = modes.find((m) => m.id === mode) ?? modes[0];
  if (!current) return null;
  const Icon = getIcon(current.icon);
  const indexOfCurrent = () => Math.max(0, modes.findIndex((m) => m.id === current.id));
  const choose = (id: string) => {
    const change = () => onModeChange(id);
    if (onChosen) onChosen(change); else change();
    setOpen(false);
    if (!onChosen) requestAnimationFrame(() => button.current?.focus({ preventScroll: true }));
  };
  const openList = () => { const rect = button.current?.getBoundingClientRect(); if (rect) { const need = modes.length * 40 + 24; setBelow(rect.top < need && window.innerHeight - rect.bottom > rect.top); } setOpen(true); setHighlighted(indexOfCurrent()); requestAnimationFrame(() => list.current?.focus()); };
  return (
    <div data-slot="composer-mode-pill" className="relative shrink-0" onKeyDown={(e) => { if (e.key === "Escape" && open) { e.stopPropagation(); setOpen(false); button.current?.focus(); } }}>
      <button
        ref={button}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={i18n._({ id: "ui.Mode: {label}", message: "Mode: {label}", values: { label: current.label } })}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); openList(); } }}
        className={quiet ? cn(QUIET, current.tone === "risky" && "text-[var(--status-attention-ink)] hover:text-[var(--status-attention-ink)]") : RAISED}
        data-tone={current.tone}
      >
        {quiet ? null : <Icon className="size-4" aria-hidden="true" />}<span>{current.label}</span><ChevronDown className={quiet ? "size-3.5" : "size-4"} aria-hidden="true" />
      </button>
      {open ? (
        <div
          ref={list}
          role="listbox"
          aria-label={i18n._({ id: "ui.Composer modes", message: "Composer modes" })}
          tabIndex={-1}
          data-side={below ? "bottom" : "top"} className={cn("absolute z-50 min-w-44 motion-reveal surface-menu p-1.5 text-popover-foreground max-h-[60dvh] overflow-y-auto", below ? "top-full mt-2" : "bottom-full mb-2", quiet ? "right-0 w-max text-sm" : "left-0")}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setHighlighted((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + modes.length) % modes.length); }
            if (e.key === "Enter") { e.preventDefault(); const chosen = modes[highlighted]; if (chosen) choose(chosen.id); }
          }}
        >
          {modes.map((item, index) => {
            const ItemIcon = getIcon(item.icon);
            return (
              <button key={item.id} role="option" aria-selected={item.id === current.id} type="button" onMouseEnter={() => setHighlighted(index)} onClick={() => choose(item.id)} className={cn("flex min-h-12 w-full items-center gap-2 rounded-lg px-3 text-left text-sm transition-colors hover:bg-muted", index === highlighted && "bg-muted")}>
                <ItemIcon className="size-4 shrink-0" aria-hidden="true" />
                {item.description ? (
                  <span className="flex min-w-0 flex-col">
                    <span>{item.label}</span>
                    <span className="text-xs text-muted-foreground">{item.description}</span>
                  </span>
                ) : <span>{item.label}</span>}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

/** The round "+" at the start of the top row. */
export function ComposerAddButton({ onAdd, disabledReason }: { onAdd: () => void; disabledReason?: string }) {
  return (
    <button type="button" data-slot="composer-add" aria-label={i18n._({ id: "ui.Add files", message: "Add files" })} disabled={Boolean(disabledReason)} title={disabledReason} onClick={onAdd} className={cn("flex size-12 shrink-0 items-center justify-center rounded-full bg-foreground/5 text-foreground outline-none transition-colors hover:bg-foreground/10 focus-visible:ring-[3px] focus-visible:ring-ring/50", hitArea(1))}>
      <Plus className="size-5" aria-hidden="true" />
    </button>
  );
}

/** The reference slots of the current mode: a dashed add button per empty slot, a named thumbnail with a remove control per filled one. */
export function ComposerSlots({ slots }: { slots: readonly ComposerSlotData[] }) {
  if (slots.length === 0) return null;
  return (
    <div data-slot="composer-slots" role="group" aria-label={i18n._({ id: "ui.References", message: "References" })} className="contents">
      {slots.map((slot) => {
        const Icon = SLOT_ICON[slot.kind];
        const ids = slot.value ? slot.value.split(",").filter(Boolean) : [];
        if (ids.length && (slot.max ?? 1) > 1) {
          return <span key={slot.id} className="contents">{ids.map((id, index) => (
            <span key={`${slot.id}-${id}`} data-slot-id={slot.id} className="flex min-w-0 items-center gap-2 rounded-2xl bg-foreground/5 p-1">
              <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                {slot.thumbs?.[index] ? <SafeImage src={slot.thumbs[index]!} alt={slot.label} className="size-full object-cover" /> : <Icon className="size-4 text-muted-foreground" aria-hidden="true" />}
              </span>
              <span className="min-w-0 max-w-32 truncate text-sm">{slot.label}</span>
              <button type="button" aria-label={i18n._({ id: "ui.Remove {label} {n}", message: "Remove {label} {n}", values: { label: slot.label, n: index + 1 } })} onClick={() => slot.onRemove?.(id)} className="flex size-12 shrink-0 items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50">
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </span>
          ))}{ids.length < (slot.max ?? 1) ? <button key={`${slot.id}-add`} type="button" data-slot-id={slot.id} aria-label={i18n._({ id: "ui.Add {label}", message: "Add {label}", values: { label: slot.label } })} title={slot.disabledReason} aria-disabled={slot.disabledReason ? true : undefined} onClick={() => { if (!slot.disabledReason) slot.onPick?.(); }} className={cn("flex min-h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-dashed border-border bg-foreground/5 px-4 text-base text-muted-foreground outline-none transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50", slot.disabledReason && "opacity-60", hitArea(1))}><Icon className="size-5" aria-hidden="true" /><span>{slot.label}</span></button> : null}</span>;
        }
        if (ids.length) {
          return (
            <span key={slot.id} data-slot-id={slot.id} className="flex min-w-0 items-center gap-2 rounded-2xl bg-foreground/5 p-1">
              <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                {(slot.thumbs?.[0] ?? slot.thumb) ? <SafeImage src={(slot.thumbs?.[0] ?? slot.thumb)!} alt={slot.label} className="size-full object-cover" /> : <Icon className="size-4 text-muted-foreground" aria-hidden="true" />}
              </span>
              <span className="min-w-0 max-w-32 truncate text-sm">{slot.label}</span>
              <button type="button" aria-label={i18n._({ id: "ui.Remove {label}", message: "Remove {label}", values: { label: slot.label } })} onClick={() => slot.onRemove?.()} className="flex size-12 shrink-0 items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50">
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </span>
          );
        }
        const reason = slot.disabledReason;
        return (
          <button
            key={slot.id}
            type="button"
            data-slot-id={slot.id}
            aria-label={i18n._({ id: "ui.Add {label}", message: "Add {label}", values: { label: slot.label } })}
            title={reason}
            aria-disabled={reason ? true : undefined}
            onClick={() => { if (!reason) slot.onPick?.(); }}
            className={cn("flex min-h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-foreground/5 px-4 text-base text-muted-foreground outline-none transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50", (slot.max ?? 1) > 1 && "border border-dashed border-border", reason && "opacity-60", hitArea(1))}
          >
            <Icon className="size-5" aria-hidden="true" /><span>{slot.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** One chip's options as a radio group with roving focus: arrows move and choose, Home and End jump. */
function OptionRadios({ chip }: { chip: ComposerChipData }) {
  const disabled = Boolean(chip.disabledReason);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const index = Math.max(0, chip.options.findIndex((o) => String(o.value) === String(chip.value)));
  if (chip.variant === "cards" && chip.cardOptions) {
    return (
      <div data-slot="composer-chip-section" data-chip={chip.id} className="flex min-w-0 flex-col gap-1.5">
        <span className="text-sm font-medium text-muted-foreground">{chip.label}</span>
        <OptionCards label={chip.label} chipId={chip.id} options={chip.cardOptions} value={chip.value} onValueChange={chip.onValueChange} disabled={disabled} columns="three" />
        {chip.disabledReason ? <p role="status" data-slot="composer-chip-reason" className="text-sm text-muted-foreground">{chip.disabledReason}</p> : chip.note ? <p data-slot="composer-chip-note" className="text-sm text-muted-foreground">{chip.note}</p> : null}
      </div>
    );
  }
  const move = (next: number) => {
    const target = chip.options[(next + chip.options.length) % chip.options.length];
    if (!target) return;
    chip.onValueChange(target.value);
    requestAnimationFrame(() => refs.current[(next + chip.options.length) % chip.options.length]?.focus());
  };
  const onKey = (e: KeyboardEvent) => {
    if (disabled) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); move(index + 1); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); move(index - 1); }
    else if (e.key === "Home") { e.preventDefault(); move(0); }
    else if (e.key === "End") { e.preventDefault(); move(chip.options.length - 1); }
  };
  return (
    <div data-slot="composer-chip-section" data-chip={chip.id} className="flex min-w-0 flex-col gap-1.5">
      <span id={`composer-chip-${chip.id}`} className="text-sm font-medium text-muted-foreground">{chip.label}</span>
      <div role="radiogroup" tabIndex={-1} aria-labelledby={`composer-chip-${chip.id}`} aria-disabled={disabled || undefined} onKeyDown={onKey} className="flex min-w-0 flex-wrap gap-1.5">
        {chip.options.map((o, i) => {
          const on = String(o.value) === String(chip.value);
          return (
            <button
              key={String(o.value)}
              ref={(el) => { refs.current[i] = el; }}
              type="button"
              role="radio"
              aria-checked={on}
              aria-disabled={disabled || undefined}
              tabIndex={on || (index === i) ? 0 : -1}
              onClick={() => { if (!disabled) chip.onValueChange(o.value); }}
              className={cn("flex min-h-12 min-w-20 flex-col items-start justify-center rounded-xl border px-3 text-left text-sm outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50", on ? "border-primary bg-primary/10 text-foreground" : "border-border bg-background hover:bg-muted", disabled && "opacity-60")}
            >
              <span className="font-medium">{o.label}</span>
              {o.detail ? <span className="text-xs text-muted-foreground">{o.detail}</span> : null}
            </button>
          );
        })}
      </div>
      {chip.disabledReason ? <p role="status" data-slot="composer-chip-reason" className="text-sm text-muted-foreground">{chip.disabledReason}</p> : null}
    </div>
  );
}

function GroupIcon({ chips }: { chips: readonly ComposerChipData[] }) {
  const Icon = getIcon(chips.find((c) => c.icon)?.icon ?? "sliders-horizontal");
  return <Icon className="size-5 shrink-0" aria-hidden="true" />;
}

function chosenOption(chip: ComposerChipData) {
  return chip.options.find((o) => String(o.value) === String(chip.value));
}

/** Three or more chip families in one popover (Look, Light, Angle, Format) open as tabs, one section at a time, each scrolling inside the
 * popover. Arrows, Home and End move between the tabs. */
function ChipTabs({ chips }: { chips: readonly ComposerChipData[] }) {
  const [activeId, setActiveId] = useState(chips[0]!.id);
  const active = chips.find((c) => c.id === activeId) ?? chips[0]!;
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const index = chips.indexOf(active);
  const go = (next: number) => {
    const i = (next + chips.length) % chips.length;
    setActiveId(chips[i]!.id);
    requestAnimationFrame(() => refs.current[i]?.focus());
  };
  return (
    <div data-slot="composer-chip-tabs" className="flex min-w-0 flex-col gap-3">
      <div role="tablist" tabIndex={-1} aria-label={i18n._({ id: "ui.Settings sections", message: "Settings sections" })} className="flex min-w-0 touch-pan-x flex-nowrap gap-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") { e.preventDefault(); go(index + 1); }
          else if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1); }
          else if (e.key === "Home") { e.preventDefault(); go(0); }
          else if (e.key === "End") { e.preventDefault(); go(chips.length - 1); }
        }}>
        {chips.map((c, i) => {
          const on = c.id === active.id;
          const chosen = chosenLabel(c);
          return (
            <button key={c.id} ref={(el) => { refs.current[i] = el; }} type="button" role="tab" id={`composer-tab-${c.id}`} aria-selected={on} aria-controls={`composer-panel-${c.id}`} tabIndex={on ? 0 : -1} onClick={() => setActiveId(c.id)}
              className={cn("flex min-h-11 shrink-0 flex-col items-start justify-center whitespace-nowrap rounded-xl px-3 text-left text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50", on ? "bg-foreground/10 font-medium text-foreground" : "text-muted-foreground hover:bg-foreground/5")}>
              <span>{c.label}</span>
              {chosen ? <span className="text-xs font-normal text-muted-foreground">{chosen}</span> : null}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id={`composer-panel-${active.id}`} aria-labelledby={`composer-tab-${active.id}`} className="min-w-0">
        <OptionRadios chip={active} />
      </div>
    </div>
  );
}

/** Chips that share a `group` fold into one trigger and one popover (a bottom sheet on a phone). The trigger shows the chosen words. */
export function ComposerChipPopover({ name, chips, icon, slot = "composer-chip-group", align = "start", showSummary = true, variant = "plain", iconOnlyTrigger = false, triggerLabel }: {
  variant?: "plain" | "soft" | "quiet";
  /** Draw only the supplied icon and chevron, keeping the trigger fully named for assistive technology. */
  iconOnlyTrigger?: boolean;
  triggerLabel?: string;
  name: string;
  /** False keeps the trigger reading as the name (the Presets button), not the chosen words. */
  showSummary?: boolean;
  chips: readonly ComposerChipData[];
  icon?: ReactNode;
  slot?: string;
  align?: "start" | "end";
}) {
  const phone = useIsPhoneLayout();
  const [open, setOpen] = useState(false);
  const summary = showSummary ? chips.map(chosenLabel).filter(Boolean).join(" · ") : "";
  const iconOnlyChip = chips.find((chip) => chip.iconOnly);
  const iconOnlyOption = iconOnlyChip ? chosenOption(iconOnlyChip) : undefined;
  const iconOnlyName = iconOnlyChip && iconOnlyOption ? (chips.length > 1 ? `${chips.map((c) => c.label).join(" · ")}: ${chips.map(chosenLabel).filter(Boolean).join(" · ")}` : `${iconOnlyChip.label}: ${iconOnlyOption.label}`) : undefined;
  const IconOnly = iconOnlyOption?.icon ?? iconOnlyChip?.icon ?? chips.find((chip) => chip.icon)?.icon ?? "sliders-horizontal";
  const ChosenIcon = IconOnly ? getIcon(IconOnly) : undefined;
  const unavailable = chips.every((c) => Boolean(c.disabledReason));
  const reason = chips.find((c) => c.disabledReason)?.disabledReason;
  const accessibleName = triggerLabel ?? iconOnlyName ?? (summary ? i18n._({ id: "ui.{name}: {summary}", message: "{name}: {summary}", values: { name, summary } }) : name);
  const trigger = (
    <button
      type="button"
      data-slot={slot}
      data-group={name}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-label={accessibleName}
      title={unavailable ? reason : (iconOnlyTrigger ? accessibleName : iconOnlyName)}
      onClick={phone ? () => setOpen(true) : undefined}
      className={cn(variant === "soft" ? SOFT : variant === "quiet" ? QUIET : CHIP, unavailable && "opacity-60")}
    >
      {variant === "quiet" ? null : iconOnlyTrigger ? icon ?? <GroupIcon chips={chips} /> : iconOnlyChip ? (ChosenIcon ? <ChosenIcon className="size-5 shrink-0" aria-hidden="true" /> : icon ?? <GroupIcon chips={chips} />) : icon ?? <GroupIcon chips={chips} />}{(iconOnlyTrigger || iconOnlyChip) && variant !== "quiet" ? null : <span className="min-w-0 truncate">{summary || name}</span>}<ChevronDown className={cn("shrink-0 text-muted-foreground", variant === "quiet" ? "size-3.5" : "size-4")} aria-hidden="true" />
    </button>
  );
  const body = chips.length >= 3 ? <ChipTabs chips={chips} /> : <div className="flex min-w-0 flex-col gap-4">{chips.map((c) => <OptionRadios key={c.id} chip={c} />)}</div>;
  if (phone) {
    return (
      <>
        {trigger}
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerContent aria-describedby={undefined}>
            <DrawerHeader><DrawerTitle>{name}</DrawerTitle></DrawerHeader>
            <div className="flex max-h-[70dvh] min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 pb-4">{body}</div>
          </DrawerContent>
        </Drawer>
      </>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align={align} side="top" className="max-h-[min(var(--radix-popover-content-available-height),28rem)] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain">{body}</PopoverContent>
    </Popover>
  );
}

/** Groups in the order of their first member; a chip with no group is its own group. */
export function groupComposerChips(chips: readonly ComposerChipData[]): { name: string; chips: ComposerChipData[] }[] {
  const groups: { name: string; chips: ComposerChipData[] }[] = [];
  for (const chip of chips) {
    const name = chip.group ?? chip.label;
    const found = groups.find((g) => g.name === name);
    if (found) found.chips.push(chip); else groups.push({ name, chips: [chip] });
  }
  return groups;
}

/** At most this many combined chips show; the rest fold into one "More" chip so the bottom row never grows. */
const MAX_VISIBLE_GROUPS = 3;

/** Sets `data-overflow` on the chip row while it scrolls, so a fade shows at its right edge (never a second row). */
function useOverflowFade() {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const more = el.scrollWidth - el.clientWidth - el.scrollLeft > 4;
      if (more) el.setAttribute("data-overflow", "true"); else el.removeAttribute("data-overflow");
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    ro?.observe(el);
    return () => { el.removeEventListener("scroll", update); ro?.disconnect(); };
  });
  return ref;
}

/** The mode's combined chips (each group one popover trigger, at most three, the rest under "More"), then the Quality chip. It is one
 * line: when it is wider than its room it scrolls with a fade at the edge. */
export function ComposerChips({ chips, quality, quiet = false, layout = "default" }: { chips: readonly ComposerChipData[]; quality?: ComposerChipData | null; /** The footer look (muted words, no icons or fills). */ quiet?: boolean; /** A single snapped chip row for narrow composers. */ layout?: "default" | "scroll-row" }) {
  const row = useOverflowFade();
  const groups = groupComposerChips(chips);
  // A single group over the cap is drawn as itself (its own name, icon and words); "More" is only for two or more extra groups.
  const overflow = groups.length - MAX_VISIBLE_GROUPS;
  const shown = layout === "scroll-row" ? groups : overflow === 1 ? groups : groups.slice(0, MAX_VISIBLE_GROUPS);
  const rest = layout === "scroll-row" ? [] : overflow >= 2 ? groups.slice(MAX_VISIBLE_GROUPS).flatMap((g) => g.chips) : [];
  if (groups.length === 0 && !quality) return null;
  return (
    <div ref={row} data-slot="composer-chips" data-layout={layout} className="flex min-w-0 touch-pan-x flex-nowrap snap-x snap-mandatory items-center gap-1.5 overflow-x-auto overflow-y-hidden [scrollbar-width:none] data-[overflow=true]:[mask-image:linear-gradient(to_right,black_calc(100%-var(--chip-scroll-fade,28px)),transparent)] [&::-webkit-scrollbar]:hidden">
      {shown.map((g) => <div key={g.name} className={layout === "scroll-row" ? "shrink-0 snap-start" : "shrink-0"}><ComposerChipPopover name={g.name} chips={g.chips} {...(quiet ? { variant: "quiet" as const } : {})} /></div>)}
      {rest.length > 0 ? <div className={layout === "scroll-row" ? "shrink-0 snap-start" : "shrink-0"}><ComposerChipPopover name={i18n._({ id: "ui.More", message: "More" })} chips={rest} showSummary={false} slot="composer-more" /></div> : null}
      {quality ? <div className={layout === "scroll-row" ? "shrink-0 snap-start" : "shrink-0"}><ComposerChipPopover name={quality.label} chips={[quality]} slot="composer-quality" icon={<Sparkles className="size-5 shrink-0" aria-hidden="true" />} iconOnlyTrigger={!quiet} {...(quiet ? { variant: "quiet" as const } : {})} triggerLabel={`${quality.label}: ${chosenOption(quality)?.label ?? quality.label}`} /></div> : null}
    </div>
  );
}

/** The Presets button at the right of the top row. */
export function ComposerPresetsButton({ presets }: { presets: ComposerPresetsData }) {
  if (presets.chips.length === 0) return null;
  const name = presets.label ?? i18n._({ id: "ui.Presets", message: "Presets" });
  return <ComposerChipPopover name={name} chips={presets.chips} slot="composer-presets" showSummary={false} variant="soft" icon={<SlidersHorizontal className="size-5 shrink-0" aria-hidden="true" />} iconOnlyTrigger triggerLabel={name} align="end" />;
}

/** The field-end tools: clear, improve, lyrics. Each is an icon button with a name; a tool the engine cannot run is drawn disabled with its reason. */
export function ComposerFieldTools({ tools, hasText, reasons, onTool }: {
  tools: readonly ComposerTool[];
  hasText: boolean;
  reasons?: Partial<Record<ComposerTool, string>>;
  onTool: (tool: ComposerTool) => void;
}) {
  if (tools.length === 0) return null;
  const meta: Record<ComposerTool, { label: string; Icon: typeof X }> = {
    clear: { label: i18n._({ id: "ui.Clear", message: "Clear" }), Icon: Eraser },
    improve: { label: i18n._({ id: "ui.Improve", message: "Improve" }), Icon: Wand2 },
    lyrics: { label: i18n._({ id: "ui.Write lyrics", message: "Write lyrics" }), Icon: Music },
  };
  return (
    <div data-slot="composer-field-tools" className="flex shrink-0 items-center gap-0.5">
      {tools.map((tool) => {
        const { label, Icon } = meta[tool];
        const reason = reasons?.[tool];
        const off = tool === "clear" ? !hasText : Boolean(reason);
        return (
          <button
            key={tool}
            type="button"
            data-tool={tool}
            aria-label={label}
            title={reason ?? label}
            aria-disabled={off || undefined}
            onClick={() => { if (!off) onTool(tool); }}
            className={cn("flex size-12 items-center justify-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50", off && "opacity-50")}
          >
            <Icon className="size-5" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}

/** Wraps the parts that change with the mode. The slot row opens and closes on the collapse tokens (a grid row from 0fr to 1fr), so the
 * field below it never jumps; the content cross-fades on the fade tokens, keyed by mode. Reduced motion zeroes both (tokens.css). */
export function ComposerModeZone({ modeId, open, children, className }: { modeId: string; open: boolean; children: ReactNode; className?: string }) {
  return (
    <div
      data-slot="composer-mode-zone"
      data-open={open ? "true" : "false"}
      aria-hidden={open ? undefined : true}
      inert={open ? undefined : true}
      className={cn("grid grid-cols-[minmax(0,1fr)] transition-[grid-template-rows,opacity] duration-[var(--motion-collapse-in)] ease-[var(--motion-ease-out)]", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0 duration-[var(--motion-collapse-out)]", className)}
    >
      <div className="min-h-0 min-w-0 overflow-hidden">
        <div key={modeId} className="motion-fade min-w-0">{children}</div>
      </div>
    </div>
  );
}
