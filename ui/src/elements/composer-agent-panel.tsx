"use client";

// The one-panel layout of ComposerAgentPicker: a "<provider> / Change" row that swaps the same panel to the provider list
// (no side menus), then that provider's models, segmented settings and usage meters.
import { useState } from "react";
import { cn } from "@/kit/utils";
import { i18n } from "@/kit/i18n";
import { Progress } from "../dashboard/components/ui/progress";
import { getIcon } from "../icons";
import { ComposerMenuItem } from "./composer";
import { field } from "./surfaces";

const NextIcon = getIcon("chevron-right");
const BackIcon = getIcon("chevron-left");
const CheckIcon = getIcon("check-plain");
const LockIcon = getIcon("lock");

export interface ComposerPanelRow { id: string; label: string; selected?: boolean; disabled?: boolean; onSelect: () => void }
/** A joined strip of choices, for example Effort. Choosing one leaves the panel open. */
export interface ComposerPanelSegments { id: string; label: string; value: string; disabled?: boolean; options: readonly { value: string; label: string }[]; onChange: (value: string) => void }
/** One usage limit: its name, the reading in words, and a bar when there is a reading. */
export interface ComposerPanelMeter { id: string; label: string; value: string; percent?: number; tone?: "default" | "warning" | "destructive" }

export interface ComposerPanelProvider {
  id: string;
  name: string;
  /** One muted line in the provider list, for example "Subscription" or "Out until 3:40 PM". */
  line: string;
  /** Said above the models, for example "Leaves your home". */
  caption?: string;
  /** Why the models cannot be used right now, in words. */
  notice?: { text: string; action?: { label: string; onSelect: () => void } };
  models: readonly ComposerPanelRow[];
  /** Models behind a "More models" row. */
  more?: readonly ComposerPanelRow[];
  segments?: readonly ComposerPanelSegments[];
  meters?: readonly ComposerPanelMeter[];
}

export interface ComposerPickerPanel {
  providers: readonly ComposerPanelProvider[];
  /** The provider that answers now. */
  current: string;
  /** Called when a provider is picked from the list; the panel shows it either way. */
  onProvider: (id: string) => void;
}

const ROW = "min-h-8 gap-2 py-1 text-[13px] max-sm:min-h-11";
const SELECTED = "bg-primary/12 text-primary-ink";
const RULE = "border-border mt-1.5 border-t pt-1.5";

function BackRow({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <ComposerMenuItem role="menuitem" className={cn(ROW, "text-muted-foreground")} onClick={onClick}>
      <BackIcon aria-hidden="true" className="size-4" /><span>{label}</span>
    </ComposerMenuItem>
  );
}

function ModelRow({ row, onPick }: { row: ComposerPanelRow; onPick: (row: ComposerPanelRow) => void }) {
  return (
    <ComposerMenuItem role="menuitemradio" aria-checked={Boolean(row.selected)} disabled={row.disabled} className={cn(ROW, row.selected && SELECTED, row.disabled && "opacity-50")} onClick={() => onPick(row)}>
      <span className="min-w-0 flex-1 truncate text-start">{row.label}</span>
      <span className="flex size-4 items-center">{row.selected ? <CheckIcon aria-hidden="true" className="size-4" /> : null}</span>
    </ComposerMenuItem>
  );
}

export function ComposerAgentPanel({ panel, locked, lockedHint, onDone }: { panel: ComposerPickerPanel; locked: boolean; lockedHint?: string | undefined; onDone: () => void }) {
  const [view, setView] = useState<"main" | "providers" | "more">("main");
  // A provider looked at without becoming the pick (it is out of usage) is still the one shown.
  const [looked, setLooked] = useState<string | undefined>();
  const provider = panel.providers.find((entry) => entry.id === (looked ?? panel.current)) ?? panel.providers.find((entry) => entry.id === panel.current) ?? panel.providers[0];
  if (!provider) return null;
  const pick = (row: ComposerPanelRow) => { onDone(); row.onSelect(); };
  const escape = (event: React.KeyboardEvent) => {
    if (view === "main" || (event.key !== "Escape" && event.key !== "ArrowLeft")) return;
    // One step back first; the menu stays open.
    event.stopPropagation();
    event.nativeEvent.stopPropagation();
    setView("main");
  };
  const canChange = !locked && panel.providers.length > 1;
  return (
    <div data-slot="composer-agent-panel" data-view={view} className="flex min-w-0 flex-col gap-0.5" onKeyDown={escape}>
      {view === "providers" ? (
        <>
          <BackRow label={i18n._({ id: "ui.Choose a provider", message: "Choose a provider" })} onClick={() => setView("main")} />
          {panel.providers.map((entry) => (
            <ComposerMenuItem key={entry.id} role="menuitemradio" aria-checked={entry.id === panel.current} className={cn(ROW, entry.id === panel.current && SELECTED)} onClick={() => { setLooked(entry.id); setView("main"); panel.onProvider(entry.id); }}>
              <span className="flex min-w-0 flex-1 flex-col text-start">
                <span className="truncate">{entry.name}</span>
                <span className="text-muted-foreground text-[11px]">{entry.line}</span>
              </span>
              {entry.id === panel.current ? <CheckIcon aria-hidden="true" className="size-4" /> : <NextIcon aria-hidden="true" className="text-muted-foreground size-4" />}
            </ComposerMenuItem>
          ))}
        </>
      ) : view === "more" ? (
        <>
          <BackRow label={i18n._({ id: "ui.More models", message: "More models" })} onClick={() => setView("main")} />
          {provider.more?.map((row) => <ModelRow key={row.id} row={row} onPick={pick} />)}
        </>
      ) : (
        <>
          {canChange ? (
            <ComposerMenuItem role="menuitem" data-provider-row="" className={cn(ROW, field, "min-h-9")} onClick={() => setView("providers")}>
              <span className="min-w-0 flex-1 truncate text-start font-medium">{provider.name}</span>
              <span className="text-muted-foreground">{i18n._({ id: "ui.Change", message: "Change" })}</span>
              <NextIcon aria-hidden="true" className="text-muted-foreground size-4" />
            </ComposerMenuItem>
          ) : locked ? (
            <p data-provider-row="" className={cn("flex min-h-9 items-center gap-2 rounded-[10px] px-2.5 text-[13px]", field)}>
              <span className="min-w-0 flex-1 truncate font-medium">{provider.name}</span>
              <span title={lockedHint} data-slot="composer-agent-lock"><LockIcon aria-label={lockedHint ?? i18n._({ id: "ui.Fixed for this session", message: "Fixed for this session" })} className="size-3.5" /></span>
            </p>
          ) : null}
          {provider.caption ? <p className="text-muted-foreground px-2.5 pt-1 text-[11px]">{provider.caption}</p> : null}
          {provider.notice ? (
            <div role="status" className="text-muted-foreground flex flex-col gap-0.5 px-2.5 py-1 text-[12px]">
              <span>{provider.notice.text}</span>
              {provider.notice.action ? <button type="button" data-slot="composer-menu-item" className="text-primary self-start" onClick={provider.notice.action.onSelect}>{provider.notice.action.label}</button> : null}
            </div>
          ) : null}
          {provider.models.map((row) => <ModelRow key={row.id} row={row} onPick={pick} />)}
          {provider.more?.length ? (
            <ComposerMenuItem role="menuitem" className={cn(ROW, "text-muted-foreground")} onClick={() => setView("more")}>
              <span className="flex-1 text-start">{i18n._({ id: "ui.More models", message: "More models" })}</span>
              <NextIcon aria-hidden="true" className="size-4" />
            </ComposerMenuItem>
          ) : null}
          {provider.segments?.map((segments) => (
            <div key={segments.id} data-section={segments.id} className={cn(RULE, "flex flex-col gap-1")}>
              <p className="text-muted-foreground px-2.5 text-[11px]">{segments.label}</p>
              <div role="radiogroup" aria-label={segments.label} className={cn("flex flex-wrap gap-0.5 rounded-[10px] p-0.5", field)}>
                {segments.options.map((option) => (
                  <button key={option.value} type="button" role="radio" data-slot="composer-menu-item" aria-checked={option.value === segments.value} disabled={segments.disabled} onClick={() => segments.onChange(option.value)}
                    className={cn("min-h-7 flex-auto rounded-lg px-2 text-center text-[12.5px] whitespace-nowrap disabled:opacity-50 max-sm:min-h-10", option.value === segments.value ? "bg-background font-medium shadow-xs" : "text-muted-foreground hover:bg-foreground/[0.06]")}>{option.label}</button>
                ))}
              </div>
            </div>
          ))}
          {provider.meters?.length ? (
            <div data-slot="composer-agent-meters" className={cn(RULE, "flex flex-col gap-2 px-2.5 pb-1.5")}>
              {provider.meters.map((meter) => (
                <div key={meter.id} className="flex flex-col gap-1 text-[11px]">
                  <div className="flex flex-wrap justify-between gap-x-2"><span>{meter.label}</span><span className="text-muted-foreground tabular-nums">{meter.value}</span></div>
                  {meter.percent === undefined ? null : <Progress value={Math.max(0, Math.min(100, meter.percent))} tone={meter.tone ?? "default"} aria-label={meter.label} />}
                </div>
              ))}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
