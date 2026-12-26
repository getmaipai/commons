"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/kit/utils";
import { i18n } from "@/kit/i18n";
import { getIcon } from "../icons";
import { ComposerMenu, ComposerMenuItem, ComposerMenuLabel, ComposerModelItem, ComposerModelTrigger } from "./composer";

const LockIcon = getIcon("lock");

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
  /** The small line at the end of the row (a usage figure, a short phrase). */
  meta?: string;
  selected?: boolean;
  /** A row that cannot be chosen yet: it shows this word (for example "Set up") and pressing it calls `onAction`. */
  actionLabel?: string;
  detail?: ComposerPickerDetail;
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
}

function Section({ section }: { section: ComposerPickerSection }) {
  return (
    <div data-section={section.id} className="flex flex-col gap-0.5">
      <p className="text-muted-foreground px-2 pt-2 pb-1 text-[11px]">{section.label}</p>
      {section.style === "segmented" ? (
        <div role="radiogroup" aria-label={section.label} className="border-border inline-flex self-start overflow-hidden rounded-md border">
          {section.options.map((option) => (
            <button key={option.value} type="button" role="radio" data-slot="composer-menu-item" aria-checked={option.value === section.value} onClick={() => section.onChange(option.value)}
              className={cn("border-border min-h-8 border-e px-3 text-[12.5px] last:border-e-0", option.value === section.value ? "bg-foreground text-background" : "text-muted-foreground hover:bg-foreground/[0.06]")}>{option.label}</button>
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

function Detail({ detail }: { detail: ComposerPickerDetail }) {
  return (
    <div data-slot="composer-agent-detail" className="flex min-w-0 flex-col gap-0.5 p-2">
      <p className="text-[13.5px] font-medium">{detail.title}</p>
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

/**
 * One small composer control that says who answers. Opened it has two sides: the workers on the left (each with its usage beside it, a "Set up"
 * row for one the person has no account for) and, on the right, the chosen or pointed-at worker's model list, effort strip and usage meters.
 * Narrow screens stack the right side under the left. Built from the composer's own trigger, menu and model-row parts; theme tokens only.
 */
export function ComposerAgentPicker({ label, ariaLabel, menuLabel, groups, onSelect, onAction, locked = false, lockedHint, open: openProp, onOpenChange, align = "end" }: ComposerAgentPickerProps) {
  const root = useRef<HTMLDivElement>(null);
  const [inner, setInner] = useState(false);
  const [pointed, setPointed] = useState<string | undefined>();
  const open = openProp ?? inner;
  const setOpen = (next: boolean) => { setInner(next); onOpenChange?.(next); };
  useEffect(() => {
    if (!open) return;
    const away = (event: Event) => { if (root.current && event.target instanceof Node && !root.current.contains(event.target)) { setInner(false); onOpenChange?.(false); } };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setInner(false); onOpenChange?.(false); } };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", escape); };
  }, [open, onOpenChange]);
  const all = groups.flatMap((group) => group.items);
  const chosen = all.find((item) => item.selected);
  const shown = (locked ? chosen : all.find((item) => item.id === pointed)) ?? chosen;
  const detail = shown?.detail;
  const Row = (item: ComposerPickerItem) => {
    const fixed = locked && !item.selected;
    if (item.actionLabel) {
      return (
        <ComposerMenuItem key={item.id} role="menuitem" data-action={item.id} disabled={locked} onMouseEnter={() => setPointed(item.id)} onClick={() => { setOpen(false); onAction?.(item.id); }}>
          <span className="flex-1 text-start">{item.name}</span>
          <span className="text-primary text-xs">{item.actionLabel}</span>
        </ComposerMenuItem>
      );
    }
    return (
      <div key={item.id} onMouseEnter={() => { if (!locked) setPointed(item.id); }} className={cn(fixed && "opacity-50")}>
        <ComposerModelItem entry={{ name: item.name, meta: item.meta ?? "" }} selected={Boolean(item.selected) && !locked} role="menuitemradio" aria-checked={Boolean(item.selected)} disabled={fixed}
          onClick={() => { onSelect(item.id); setPointed(item.id); }} />
        {locked && item.selected ? <span className="text-muted-foreground -mt-9 mb-3 flex justify-end pe-2" title={lockedHint} data-slot="composer-agent-lock"><LockIcon aria-label={lockedHint ?? i18n._({ id: "ui.Fixed for this session", message: "Fixed for this session" })} className="size-3.5" /></span> : null}
      </div>
    );
  };
  return (
    <div ref={root} data-slot="composer-agent-picker" className="relative">
      <ComposerModelTrigger model={label} open={open} data-slot="model-selector-trigger" aria-label={ariaLabel} title={ariaLabel} aria-haspopup="menu" onClick={() => setOpen(!open)} />
      <ComposerMenu open={open} align={align} role="menu" aria-label={menuLabel} className={cn("max-h-[70dvh] overflow-y-auto", detail ? "w-[min(40rem,calc(100vw-2rem))]" : "")}>
        <div className={cn("grid gap-1", detail ? "sm:grid-cols-[14rem_1fr]" : "")}>
          <div className="flex flex-col gap-0.5 sm:border-border sm:border-e sm:pe-1" data-slot="composer-agent-workers">
            {groups.map((group) => (
              <div key={group.id} data-group={group.id} className="flex flex-col gap-0.5">
                {group.label ? <ComposerMenuLabel>{group.label}</ComposerMenuLabel> : null}
                {group.items.map(Row)}
              </div>
            ))}
          </div>
          {detail ? <Detail detail={detail} /> : null}
        </div>
      </ComposerMenu>
    </div>
  );
}
