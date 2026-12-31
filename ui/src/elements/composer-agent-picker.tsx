"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/kit/utils";
import { i18n } from "@/kit/i18n";
import { getIcon } from "../icons";
import { ComposerMenu, ComposerMenuItem, ComposerMenuLabel, ComposerModelTrigger } from "./composer";
import { ComposerAgentPanel, type ComposerPickerPanel } from "./composer-agent-panel";

export type { ComposerPickerPanel, ComposerPanelProvider, ComposerPanelRow, ComposerPanelSegments, ComposerPanelMeter } from "./composer-agent-panel";

const LockIcon = getIcon("lock");
const SubmenuIcon = getIcon("chevron-right");
const BackIcon = getIcon("chevron-left");
const CheckIcon = getIcon("check-plain");

/** One row of a submenu. A leaf is a choice (checked when `selected`); a row with `rows` shows `value` and opens one level more. */
export interface ComposerPickerRow { id: string; label: string; detail?: string; selected?: boolean; value?: string; rows?: readonly ComposerPickerRow[]; onSelect?: () => void; /** Shown, but cannot be chosen (for example a provider that is out of usage). */ disabled?: boolean }
/** One read-only line under a side menu's rows, for example "5 hour limit" and "100% used, resets 3:40 PM". */
export interface ComposerPickerNote { id: string; label: string; value?: string }
export interface ComposerPickerSubmenu { rows: readonly ComposerPickerRow[]; notes?: readonly ComposerPickerNote[] }

export interface ComposerPickerOption { value: string; label: string; /** A short phrase at the end of the row, for example "most capable". */ detail?: string }

export interface ComposerPickerSection {
  id: string;
  /** For example "Model" or "Effort". */
  label: string;
  /** "list" draws one row per option (with its detail); "segmented" draws one joined strip. Default "list". */
  style?: "list" | "segmented";
  value: string;
  options: readonly ComposerPickerOption[];
  onChange: (value: string) => void;
}

export interface ComposerPickerMeter { id: string; label: string; /** For example "41% used". */ value: string; /** 0 to 100 draws a bar. */ percent?: number }

/** What the right side shows for one worker: its name, one plain line, its choices and its usage. */
export interface ComposerPickerDetail { title: string; note?: string; sections?: readonly ComposerPickerSection[]; meters?: readonly ComposerPickerMeter[] }

export interface ComposerPickerItem {
  id: string;
  name: string;
  /** An icon name from the kit's icon set, drawn first in the row. */
  icon?: string;
  /** One muted line after the name, for example "fast". Truncates, never wraps. */
  description?: string;
  /** Right-aligned at the end of the row (a usage figure such as "41% used"). */
  meta?: string;
  /** The meta in full words, for the tooltip and screen readers, for example "41% of weekly limit used". */
  metaHint?: string;
  selected?: boolean;
  /** A row that cannot be chosen yet: it shows this word (for example "Set up") and pressing it calls `onAction`. */
  actionLabel?: string;
  detail?: ComposerPickerDetail;
  /** A side menu of its own (beside the list; on a phone, one level at a time) instead of the detail panel. */
  submenu?: ComposerPickerSubmenu;
}

export interface ComposerPickerGroup { id: string; /** Omit for the first, unlabelled group. */ label?: string; items: readonly ComposerPickerItem[] }

export interface ComposerAgentPickerProps {
  /** The closed control's words, for example "Claude Code · Sonnet 5.5 · high". */
  label: string;
  ariaLabel: string;
  menuLabel: string;
  groups: readonly ComposerPickerGroup[];
  onSelect: (id: string) => void;
  onAction?: (id: string) => void;
  /** The left side is fixed (a started session keeps its worker): the chosen row shows a lock, the others cannot be chosen, the right side still works. */
  locked?: boolean;
  /** Tooltip for the lock, for example "This session stays with Claude Code". */
  lockedHint?: string;
  /** Controlled open state (a slash command can open it); leave out for the menu to manage itself. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: "start" | "end";
  /** Keep the closed control on one line: the worker name (before the first " · ") is always kept whole and the rest (level, model) gets the ellipsis first. Default draws the label as given. */
  truncate?: boolean;
  /** Leave out the detail panel's title row (a panel whose title repeats the chosen row); an empty `detail.title` collapses it too. */
  hideTitle?: boolean;
  /** Where the menu hangs from. "trigger" (default) keeps today's placement. "composer" lets the menu hang from the nearest positioned ancestor (the composer root), so its end edge matches the composer box and it opens upward. */
  anchor?: "trigger" | "composer";
  /** Width of the menu when there is no detail panel. "default" keeps w-72; "wide" is as wide as its rows need (icon, name, one-line description, meta), up to the composer width. A phone sheet is unchanged. */
  menuWidth?: "default" | "wide";
  /** "below" opens under the control when at least 160px fit there, so it leaves what is above (a greeting) uncovered; else as "auto". A phone sheet is unchanged. */
  side?: "auto" | "below";
  /** One narrow panel instead of the list and side menus: `groups` and `onSelect` are then not used. */
  panel?: ComposerPickerPanel | undefined;
}

/** Room kept clear above the control for the page header, and below it for the screen edge. */
const HEADER_ROOM = 72;
/** Below this viewport width (the `sm` breakpoint) the menu is a full-width bottom sheet. */
const PHONE_WIDTH = 640;
const EDGE_ROOM = 12;
/** Widths of a side menu (w-56), a level under it (w-44), and the list's own width when it cannot be measured (w-60). */
const SIDE_WIDTH = 224;
const DEEP_WIDTH = 176;
const LIST_WIDTH = 240;
/** Menu padding and borders around the columns. */
const CHROME = 16;
/** The one-panel layout (w-80). */
const PANEL_WIDTH = 320;

function Section({ section }: { section: ComposerPickerSection }) {
  return (
    <div data-section={section.id} className="flex flex-col gap-0.5">
      <p className="text-muted-foreground px-2 pt-2 pb-1 text-[11px]">{section.label}</p>
      {section.style === "segmented" ? (
        <div role="radiogroup" aria-label={section.label} className="border-border flex w-full min-w-0 overflow-hidden rounded-md border">
          {section.options.map((option) => (
            <button key={option.value} type="button" role="radio" data-slot="composer-menu-item" aria-checked={option.value === section.value} onClick={() => section.onChange(option.value)}
              className={cn("border-border min-h-8 min-w-0 flex-auto truncate border-e px-2 text-center text-[12.5px] last:border-e-0", option.value === section.value ? "bg-foreground text-background" : "text-muted-foreground hover:bg-foreground/[0.06]")}>{option.label}</button>
          ))}
        </div>
      ) : (
        <div role="radiogroup" aria-label={section.label} className="flex flex-col gap-0.5">
          {section.options.map((option) => (
            <button key={option.value} type="button" role="radio" data-slot="composer-menu-item" aria-checked={option.value === section.value} onClick={() => section.onChange(option.value)}
              className={cn("flex min-h-8 items-center gap-2 rounded-md px-2 text-start text-[13px]", option.value === section.value ? "bg-foreground/[0.08]" : "hover:bg-foreground/[0.04]")}>
              <span className="flex-1">{option.label}</span>
              {option.detail ? <span className="text-muted-foreground text-[11px]">{option.detail}</span> : null}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Detail({ detail, hideTitle }: { detail: ComposerPickerDetail; hideTitle?: boolean }) {
  return (
    <div data-slot="composer-agent-detail" className="flex min-w-0 flex-col gap-0.5 p-2">
      {hideTitle || !detail.title ? null : <p className="text-[13.5px] font-medium">{detail.title}</p>}
      {detail.note ? <p className="text-muted-foreground text-[11px]">{detail.note}</p> : null}
      {detail.sections?.map((section) => <Section key={section.id} section={section} />)}
      {detail.meters?.length ? (
        <div className="border-border mt-3 flex flex-col gap-2 border-t pt-2.5" data-slot="composer-agent-meters">
          {detail.meters.map((meter) => (
            <div key={meter.id} className="text-muted-foreground flex flex-col gap-1 text-[11px]">
              <div className="flex justify-between gap-2"><span>{meter.label}</span><span className="tabular-nums">{meter.value}</span></div>
              {meter.percent !== undefined ? (
                <span role="progressbar" aria-label={meter.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(meter.percent)} className="bg-border block h-[3px] overflow-hidden rounded-full">
                  <span className="bg-muted-foreground block h-full" style={{ width: `${Math.max(0, Math.min(100, meter.percent))}%` }} />
                </span>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

// Compact rows where a picker has submenus; a phone keeps a full touch target.
const COMPACT = "min-h-7 gap-2 py-0.5 text-[13px] max-sm:min-h-11";

/** One open level of a submenu: its own menu of rows. */
function Level({ label, rows, notes, deep, onLeaf, onOpen, onBack, wide }: { label: string; rows: readonly ComposerPickerRow[]; notes?: readonly ComposerPickerNote[] | undefined; deep: boolean; onLeaf: (row: ComposerPickerRow) => void; onOpen: (row: ComposerPickerRow | null) => void; onBack?: () => void; wide: boolean }) {
  return (
    <div role="menu" aria-label={label} data-slot="composer-agent-submenu" className={cn("flex min-w-0 flex-col content-start gap-0.5 sm:shrink-0 sm:px-1", deep ? "sm:w-44" : "sm:w-56")}>
      {onBack ? (
        <ComposerMenuItem role="menuitem" className={COMPACT} onClick={onBack}><BackIcon aria-hidden="true" className="size-4" />{i18n._({ id: "ui.Back", message: "Back" })}</ComposerMenuItem>
      ) : null}
      {rows.map((row) => row.rows ? (
        <ComposerMenuItem key={row.id} role="menuitem" aria-haspopup="menu" disabled={row.disabled} className={cn(COMPACT, row.disabled && "opacity-50")} onMouseEnter={() => { if (wide) onOpen(row); }} onClick={() => onOpen(row)} onKeyDown={(event) => { if (event.key === "ArrowRight") onOpen(row); }}>
          <span className="flex-1 text-start">{row.label}</span>
          {row.value ? <span className="text-muted-foreground text-[11px]">{row.value}</span> : null}
          <SubmenuIcon aria-hidden="true" className="text-muted-foreground size-4" />
        </ComposerMenuItem>
      ) : (
        <ComposerMenuItem key={row.id} role="menuitemradio" aria-checked={Boolean(row.selected)} disabled={row.disabled} className={cn(COMPACT, row.disabled && "opacity-50")} onMouseEnter={() => { if (wide) onOpen(null); }} onClick={() => onLeaf(row)}>
          <span className="flex-1 text-start">{row.label}</span>
          {row.detail ? <span className="text-muted-foreground text-[11px]">{row.detail}</span> : null}
          <span className="flex size-4 items-center">{row.selected ? <CheckIcon aria-hidden="true" className="size-4" /> : null}</span>
        </ComposerMenuItem>
      ))}
      {notes?.length ? (
        <dl data-slot="composer-agent-notes" className="border-border text-muted-foreground mt-1 flex flex-col gap-1 border-t px-2.5 pt-2 pb-1 text-[11px]">
          {notes.map((note) => (
            <div key={note.id} className="flex flex-col">
              <dt>{note.label}</dt>
              {note.value ? <dd className="tabular-nums">{note.value}</dd> : null}
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  );
}

/**
 * One small composer control that says who answers. Opened it has two sides: the workers on the left (each with its usage beside it, a "Set up"
 * row for one the person has no account for) and, on the right, the chosen or pointed-at worker's model list, effort strip and usage meters.
 * Narrow screens stack the right side under the left. Built from the composer's own trigger, menu and model-row parts; theme tokens only.
 */
const LABEL_SPLIT = " · ";
function splitLabel(label: string) {
  const at = label.indexOf(LABEL_SPLIT);
  if (at < 0) return <span data-slot="composer-agent-primary" className="shrink-0">{label}</span>;
  return <>
    <span data-slot="composer-agent-primary" className="shrink-0">{label.slice(0, at)}</span>
    <span data-slot="composer-agent-secondary" className="min-w-0 truncate">{label.slice(at)}</span>
  </>;
}

export function ComposerAgentPicker({ label, ariaLabel, menuLabel, groups, onSelect, onAction, locked = false, lockedHint, open: openProp, onOpenChange, align = "end", truncate = false, hideTitle = false, anchor = "trigger", menuWidth = "default", side = "auto", panel }: ComposerAgentPickerProps) {
  const root = useRef<HTMLDivElement>(null);
  const [inner, setInner] = useState(false);
  const [pointed, setPointed] = useState<string | undefined>();
  // `left` is set where the side menus fit to the right of the list; null keeps the align anchoring, and `flip` opens them leftward.
  const [fit, setFit] = useState<{ below: boolean; maxHeight: number; left: number | null; maxWidth: number; flip: boolean } | null>(null);
  // The open submenu levels, outermost first: an item id, then row ids.
  const [path, setPath] = useState<readonly string[]>([]);
  const depth = useRef(0);
  depth.current = path.length;
  const open = openProp ?? inner;
  useEffect(() => { if (!open) setPath([]); }, [open]);
  const onePanel = Boolean(panel);
  const hasSide = groups.some((group) => group.items.some((item) => item.submenu));
  const hasDeep = groups.some((group) => group.items.some((item) => item.submenu?.rows.some((row) => row.rows)));
  const setOpen = (next: boolean) => { setInner(next); onOpenChange?.(next); };
  // Stay inside the viewport: open upward when there is room above the control (below the header), else downward; the menu scrolls inside what is left.
  useEffect(() => {
    if (!open || !root.current) { setFit(null); return; }
    const place = () => {
      // A phone draws the menu as a bottom sheet (CSS below), so there is nothing to fit.
      if (window.innerWidth < PHONE_WIDTH) { setFit(null); return; }
      const rect = root.current!.getBoundingClientRect();
      const above = rect.top - HEADER_ROOM;
      const below = window.innerHeight - rect.bottom - EDGE_ROOM;
      const wanted = 18 * 16;
      const down = (above < wanted && below > above) || (side === "below" && below >= 160);
      // A cascading menu opens to the right: hang the list from the control's start edge, moved left only as far as the side menus need.
      let left: number | null = null;
      let maxWidth = 0;
      let flip = false;
      if (onePanel) {
        const trigger = root.current!.querySelector('[data-slot="model-selector-trigger"]')?.getBoundingClientRect() ?? rect;
        const x = Math.max(EDGE_ROOM, Math.min(trigger.left, window.innerWidth - EDGE_ROOM - PANEL_WIDTH));
        const menu = root.current!.querySelector<HTMLElement>('[data-slot="composer-menu"]');
        left = x - (menu?.offsetParent?.getBoundingClientRect().left ?? 0);
        maxWidth = PANEL_WIDTH;
      } else if (hasSide) {
        const list = root.current!.querySelector('[data-slot="composer-agent-workers"]')?.getBoundingClientRect().width || LIST_WIDTH;
        const room = list + SIDE_WIDTH + (hasDeep ? DEEP_WIDTH : 0) + CHROME;
        if (room > window.innerWidth - 2 * EDGE_ROOM) flip = true;
        else {
          const trigger = root.current!.querySelector('[data-slot="model-selector-trigger"]')?.getBoundingClientRect() ?? rect;
          const x = Math.max(EDGE_ROOM, Math.min(trigger.left, window.innerWidth - EDGE_ROOM - room));
          const menu = root.current!.querySelector<HTMLElement>('[data-slot="composer-menu"]');
          left = x - (menu?.offsetParent?.getBoundingClientRect().left ?? 0);
          maxWidth = window.innerWidth - EDGE_ROOM - x;
        }
      }
      setFit({ below: down, maxHeight: Math.max(160, Math.floor(down ? below : above)), left, maxWidth, flip });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open, side, hasSide, hasDeep, onePanel]);
  useEffect(() => {
    if (!open) return;
    const away = (event: Event) => { if (root.current && event.target instanceof Node && !root.current.contains(event.target)) { setInner(false); onOpenChange?.(false); } };
    // Escape and the left arrow close one submenu level first; Escape then closes the menu.
    const escape = (event: KeyboardEvent) => {
      if ((event.key === "Escape" || event.key === "ArrowLeft") && depth.current > 0) { setPath((current) => current.slice(0, -1)); return; }
      if (event.key === "Escape") { setInner(false); onOpenChange?.(false); }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", escape); };
  }, [open, onOpenChange]);
  const all = groups.flatMap((group) => group.items);
  const chosen = all.find((item) => item.selected);
  const shown = (locked ? chosen : all.find((item) => item.id === pointed)) ?? chosen;
  const detail = shown?.detail;
  const nested = all.some((item) => item.submenu);
  const wide = typeof window === "undefined" || window.innerWidth >= PHONE_WIDTH;
  const levels: { key: string; label: string; rows: readonly ComposerPickerRow[]; notes?: readonly ComposerPickerNote[] | undefined }[] = [];
  const top = all.find((item) => item.id === path[0]);
  if (top?.submenu) {
    levels.push({ key: top.id, label: top.name, rows: top.submenu.rows, notes: top.submenu.notes });
    for (const id of path.slice(1)) {
      const next = levels[levels.length - 1]!.rows.find((row) => row.id === id);
      if (!next?.rows) break;
      levels.push({ key: `${levels.length}:${next.id}`, label: next.label, rows: next.rows });
    }
  }
  const leaf = (row: ComposerPickerRow) => { setPath([]); setOpen(false); row.onSelect?.(); };
  const Row = (item: ComposerPickerItem) => {
    const fixed = locked && !item.selected;
    const Icon = item.icon ? getIcon(item.icon) : null;
    const cells = (end: ReactNode) => (
      <>
        <span className="flex size-4 items-center justify-start" data-slot="composer-agent-icon">{Icon ? <Icon aria-hidden="true" className="size-4" /> : null}</span>
        <span className="truncate text-start" data-slot="composer-agent-name">{item.name}</span>
        <span className="text-muted-foreground min-w-0 truncate whitespace-nowrap text-start text-[11px] leading-snug" data-slot="composer-agent-description">{item.description ?? ""}</span>
        <span className="text-muted-foreground flex items-center justify-end text-[11px] tabular-nums" data-slot="composer-agent-meta" title={item.metaHint}>{end}</span>
      </>
    );
    const rowClass = cn("col-span-4 grid grid-cols-subgrid items-center gap-x-2 text-start", nested && COMPACT);
    if (item.actionLabel) {
      return (
        <ComposerMenuItem key={item.id} role="menuitem" data-action={item.id} disabled={locked} className={rowClass} onMouseEnter={() => { setPointed(item.id); setPath([]); }} onClick={() => { setOpen(false); onAction?.(item.id); }}>
          {cells(<span className="text-primary">{item.actionLabel}</span>)}
        </ComposerMenuItem>
      );
    }
    const lock = locked && item.selected ? <span title={lockedHint} data-slot="composer-agent-lock"><LockIcon aria-label={lockedHint ?? i18n._({ id: "ui.Fixed for this session", message: "Fixed for this session" })} className="size-3.5" /></span> : null;
    if (item.submenu) {
      const show = () => { if (!fixed) setPath([item.id]); };
      return (
        <ComposerMenuItem key={item.id} role="menuitem" aria-haspopup="menu" aria-expanded={path[0] === item.id} aria-current={item.selected ? "true" : undefined} active={Boolean(item.selected) && !locked} disabled={fixed} className={cn(rowClass, fixed && "opacity-50")}
          onMouseEnter={() => { if (wide) show(); }} onClick={show} onKeyDown={(event) => { if (event.key === "ArrowRight") show(); }}>
          {cells(<>{lock ?? item.meta}<SubmenuIcon aria-hidden="true" className="size-4" /></>)}
        </ComposerMenuItem>
      );
    }
    return (
      <ComposerMenuItem key={item.id} role="menuitemradio" aria-checked={Boolean(item.selected)} active={Boolean(item.selected) && !locked} disabled={fixed} aria-label={item.metaHint ? `${item.name}, ${item.metaHint}` : undefined} className={cn(rowClass, fixed && "opacity-50")}
        onMouseEnter={() => { if (!locked) setPointed(item.id); }} onClick={() => { onSelect(item.id); setPointed(item.id); }}>
        {cells(lock ?? item.meta ?? (nested && item.selected ? <CheckIcon aria-hidden="true" className="size-4" /> : null))}
      </ComposerMenuItem>
    );
  };
  return (
    <div ref={root} data-slot="composer-agent-picker" data-anchor={anchor} className={anchor === "composer" ? "static" : undefined}>
      <ComposerModelTrigger model={truncate ? splitLabel(label) : label} className={truncate ? "min-w-0 max-w-full whitespace-nowrap" : undefined} open={open} data-slot="model-selector-trigger" aria-label={ariaLabel} title={ariaLabel} aria-haspopup="menu" onClick={() => setOpen(!open)} />
      <ComposerMenu open={open} align={align} role="menu" aria-label={menuLabel} style={fit ? { maxHeight: fit.maxHeight, ...(fit.left === null ? {} : { left: fit.left, right: "auto", maxWidth: fit.maxWidth }) } : undefined} className={cn("overflow-y-auto overflow-x-hidden", !nested && !panel && "@container", !fit && "max-h-[70dvh]", "max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:top-auto max-sm:mb-0 max-sm:max-h-[80dvh] max-sm:w-auto max-sm:max-w-none max-sm:rounded-b-none max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))]", fit?.below && "top-full bottom-auto mt-2 mb-0 origin-top-right", panel ? "w-80" : detail ? "w-full max-w-[44rem]" : nested ? "w-max max-w-full" : menuWidth === "wide" && "sm:w-max sm:min-w-72 sm:max-w-full")}>
        {panel ? (open ? <ComposerAgentPanel panel={panel} locked={locked} lockedHint={lockedHint} onDone={() => setOpen(false)} /> : null) : (
        /* Side menus open to the right of the list; leftward only when the window has no room for them. */
        <div className={cn(nested ? cn("flex items-start gap-1 max-sm:flex-col max-sm:items-stretch", fit?.flip && "sm:flex-row-reverse") : "grid gap-1", detail ? "@xl:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]" : "")}>
          <div className={cn(nested && levels.length > 0 && "sm:border-border sm:border-e sm:pe-1", "grid grid-cols-[var(--composer-agent-icon-col,1.5rem)_max-content_minmax(0,1fr)_auto] content-start gap-x-2 gap-y-0.5 @xl:border-border @xl:border-e @xl:pe-1", nested && "sm:w-max sm:min-w-60 sm:max-w-80 sm:shrink-0", nested && !wide && levels.length > 0 && "hidden")} data-slot="composer-agent-workers">
            {(nested && !wide && levels.length > 0 ? [] : groups).map((group) => (
              <div key={group.id} data-group={group.id} className="col-span-4 grid grid-cols-subgrid gap-y-0.5">
                {group.label ? <div className="col-span-4"><ComposerMenuLabel>{group.label}</ComposerMenuLabel></div> : null}
                {group.items.map(Row)}
              </div>
            ))}
          </div>
          {detail ? <Detail detail={detail} hideTitle={hideTitle} /> : null}
          {(wide ? levels : levels.slice(-1)).map((level) => {
            const at = levels.indexOf(level);
            return <Level key={level.key} label={level.label} rows={level.rows} notes={level.notes} deep={at > 0} wide={wide} onLeaf={leaf} onBack={wide ? undefined : () => setPath(path.slice(0, at))}
              onOpen={(row) => setPath(row ? [...path.slice(0, at + 1), row.id] : path.slice(0, at + 1))} />;
          })}
        </div>
        )}
      </ComposerMenu>
    </div>
  );
}
