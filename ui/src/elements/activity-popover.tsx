"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BellIcon, XIcon, ImageIcon, MusicIcon, VideoIcon } from "lucide-react";
import { i18n } from "@/kit/i18n";
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from "@/kit/ui/popover";
import { StatusCard, type StatusCardKind } from "./status-card";
import type { ReactNode } from "react";

export interface ActivityPopoverItem {
  id: string;
  state: "running" | "done" | "failed";
  title: string;
  subtitle?: string;
  line?: string;
  stateWord?: string;
  thumbnailUrl?: string;
  kind?: "picture" | "video" | "music" | "voice";
  cardKind?: StatusCardKind;
  icon?: ReactNode;
  progress?: number;
  step?: string;
  project?: string;
  at?: string;
  href?: string;
  actionLabel?: string;
  onClear?: () => void;
  clearLabel?: string;
}

export interface ActivityNotice { id: string; title: string; line?: string; tone?: "info" | "attention" | "problem" }
export interface ActivityMeters { memory?: { used: number; total: number }; temperature?: number; load?: number; disk?: number }
export interface ActivityPopoverProps {
  items: ActivityPopoverItem[];
  onOpen: (id: string) => void;
  onStop?: (id: string) => void;
  onRetry?: (id: string) => void;
  emptyLabel?: React.ReactNode;
  limit?: number;
  seeAllLabel?: string;
  onSeeAll?: () => void;
  trigger?: "bell" | "capsule";
  blocked?: boolean;
  blockedLabel?: string;
  runningLabel?: (percent: number | null) => string;
  meters?: ActivityMeters;
  notices?: ActivityNotice[];
  summary?: string;
  footerHref?: string;
  footerLabel?: string;
}

const pct = (n?: number) => n === undefined || !Number.isFinite(n) ? null : Math.round(Math.max(0, Math.min(100, n <= 1 ? n * 100 : n)));
const copy = {
  activity: () => i18n._({ id: "ui.Activity", message: "Activity" }),
  paused: () => i18n._({ id: "ui.Paused", message: "Paused" }),
  making: () => i18n._({ id: "ui.Making", message: "Making" }),
  tasks: () => i18n._({ id: "ui.Tasks", message: "Tasks" }),
  memory: () => i18n._({ id: "ui.Memory", message: "Memory" }),
  load: () => i18n._({ id: "ui.Load", message: "Load" }),
  disk: () => i18n._({ id: "ui.Disk", message: "Disk" }),
  temperature: () => i18n._({ id: "ui.Temperature", message: "Temperature" }),
  stop: () => i18n._({ id: "ui.Stop", message: "Stop" }),
  stopQuestion: () => i18n._({ id: "ui.Stop this task?", message: "Stop this task?" }),
  cancel: () => i18n._({ id: "ui.Cancel", message: "Cancel" }),
  close: () => i18n._({ id: "ui.Close", message: "Close" }),
  runStatus: () => i18n._({ id: "ui.Run status", message: "Run status" }),
  computer: () => i18n._({ id: "ui.This computer", message: "This computer" }),
  notices: () => i18n._({ id: "ui.Notices", message: "Notices" }),
  nothing: () => i18n._({ id: "ui.Nothing is running.", message: "Nothing is running." }),
};

export function ActivityPopover({ items, onOpen, onStop, onRetry, emptyLabel, limit = 5, seeAllLabel, onSeeAll, trigger = "bell", blocked = false, blockedLabel, runningLabel, meters, notices = [], summary, footerHref, footerLabel }: ActivityPopoverProps) {
  const ordered = useMemo(() => [...items].sort((a, b) => (a.state === "running" ? 0 : 1) - (b.state === "running" ? 0 : 1) || (Date.parse(b.at ?? "") || 0) - (Date.parse(a.at ?? "") || 0)), [items]);
  const jobs = ordered.filter((item) => item.state === "running");
  const first = jobs[0];
  const percent = pct(first?.progress);
  const capsule = trigger === "capsule" && (blocked || jobs.length > 0);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (confirmId && !jobs.some((job) => job.id === confirmId)) setConfirmId(null); }, [confirmId, jobs]);
  const accessible = blocked ? blockedLabel ?? copy.paused() : percent === null ? i18n._({ id: "ui.making", message: "making" }) : i18n._({ id: "ui.making {percent} percent", message: "making {percent} percent", values: { percent } });
  const runLabel = runningLabel?.(percent) ?? (percent === null ? copy.making() : i18n._({ id: "ui.Making {percent}%", message: "Making {percent}%", values: { percent } }));
  const close = () => setOpen(false);
  const meterRows = meters ? [
    meters.memory ? { label: copy.memory(), value: meters.memory.total > 0 ? meters.memory.used / meters.memory.total * 100 : 0, detail: `${meters.memory.used} / ${meters.memory.total}`, warn: meters.memory.total > 0 && meters.memory.used / meters.memory.total >= .95 } : null,
    meters.load !== undefined ? { label: copy.load(), value: meters.load, detail: `${Math.round(meters.load)}%`, warn: false } : null,
    meters.disk !== undefined ? { label: copy.disk(), value: meters.disk, detail: `${Math.round(meters.disk)}%`, warn: false } : null,
    meters.temperature !== undefined ? { label: copy.temperature(), value: 0, detail: `${meters.temperature}°C`, warn: false, hot: meters.temperature >= 85 } : null,
  ].filter(Boolean) as { label: string; value: number; detail: string; warn: boolean; hot?: boolean }[] : [];

  return <Popover open={open} onOpenChange={(next) => { setOpen(next); if (!next) { setConfirmId(null); requestAnimationFrame(() => triggerRef.current?.focus()); } }}>
    <PopoverTrigger asChild><button ref={triggerRef} type="button" aria-label={capsule ? `${copy.activity()}, ${accessible}` : copy.activity()} className={capsule ? "relative flex h-[var(--ctl)] items-center gap-2 rounded-full border border-[var(--elevation-hairline)] bg-[var(--surface-glass)] px-3 text-[13px] font-medium text-foreground backdrop-blur-[var(--glass-blur)] transition-[width] duration-[var(--motion-pill)] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" : "relative flex size-12 items-center justify-center rounded-full text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"} data-slot={capsule ? "activity-capsule" : "activity-bell"}>
      {capsule ? blocked ? <><span data-slot="activity-blocked-dot" aria-hidden="true" className="size-2 shrink-0 rounded-full bg-[var(--status-warning)]" /><span className="hidden min-[400px]:inline">{blockedLabel ?? copy.paused()}</span></> : <><svg role="progressbar" aria-label={percent === null ? copy.making() : `${percent}%`} aria-valuemin={0} aria-valuemax={100} {...(percent === null ? {} : { "aria-valuenow": percent })} viewBox="0 0 16 16" className={`size-4 shrink-0 ${percent === null ? "animate-spin motion-reduce:animate-none" : ""}`}><circle cx="8" cy="8" r="6" fill="none" stroke="var(--chip-press)" strokeWidth="2" /><circle cx="8" cy="8" r="6" fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeDasharray={percent === null ? "30 100" : `${percent * .377} 100`} transform="rotate(-90 8 8)" /></svg><span className="hidden min-[400px]:inline">{percent === null ? runLabel : <>{copy.making()} <span data-slot="activity-percent" className="inline-block min-w-[3ch] text-right tabular-nums">{percent}%</span></>}</span>{jobs.length > 1 ? <span className="text-muted-foreground">+{jobs.length - 1}</span> : null}</> : <><span className="flex size-11 items-center justify-center"><BellIcon aria-hidden="true" className="size-5" /></span>{jobs.length > 0 ? <span aria-hidden="true" className="absolute end-0 top-0 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-medium text-primary-foreground">{jobs.length}</span> : null}</>}
    </button></PopoverTrigger>
    <PopoverContent align="end" width="auto" className="w-[min(20rem,calc(100vw-2rem))] rounded-[var(--radius-dock)] bg-[var(--surface-glass)] p-0 text-foreground shadow-[var(--shadow-glass)] ring-1 ring-inset ring-[var(--hairline)] backdrop-blur-[var(--glass-blur)]">
      <PopoverHeader className="flex flex-row items-center justify-between border-b border-border px-4 py-3"><PopoverTitle className="text-base">{copy.runStatus()}</PopoverTitle><button type="button" aria-label={copy.close()} onClick={close} className="relative flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted before:absolute before:inset-[min(0px,calc((100%-49px)/2))] before:content-['']"><XIcon className="size-4" /></button></PopoverHeader>
      <div data-slot="activity-popover-list" className="max-h-[min(70vh,32rem)] overflow-y-auto overscroll-contain">
        <section aria-label={copy.tasks()}><h3 className="px-4 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{copy.tasks()}</h3>{ordered.length === 0 ? <p className="px-4 py-4 text-sm text-muted-foreground">{emptyLabel ?? copy.nothing()}</p> : <ul className="space-y-2 p-2">{ordered.slice(0, limit).map((item) => { const running = item.state === "running"; const action = item.state === "failed" && onRetry ? { label: i18n._({ id: "ui.Retry", message: "Retry" }), onSelect: () => onRetry(item.id), tone: "primary" as const } : { label: item.actionLabel ?? i18n._({ id: "ui.Open", message: "Open" }), onSelect: () => onOpen(item.id), tone: running ? "quiet" as const : "primary" as const }; const secondary = running && onStop ? { label: copy.stop(), onSelect: () => setConfirmId(item.id) } : item.state === "done" && item.onClear ? { label: item.clearLabel ?? i18n._({ id: "ui.Clear this", message: "Clear this" }), onSelect: item.onClear } : undefined; const kindIcon = item.kind === "video" ? <VideoIcon aria-hidden="true" className="size-5" /> : item.kind === "music" || item.kind === "voice" ? <MusicIcon aria-hidden="true" className="size-5" /> : item.kind === "picture" ? <ImageIcon aria-hidden="true" className="size-5" /> : undefined; return <li key={item.id}><StatusCard kind={item.cardKind ?? (running ? "progress" : item.state === "done" ? "done" : "problem")} stateWord={item.stateWord} title={item.title} line={item.line ?? item.step ?? item.subtitle} icon={item.state === "done" && !item.thumbnailUrl && item.kind ? kindIcon : item.icon} thumb={item.thumbnailUrl} progress={running ? item.progress : undefined} action={action} secondary={secondary} /></li>; })}</ul>}{ordered.length > limit && onSeeAll ? <div className="border-t border-border p-2"><button type="button" className="w-full min-h-12 rounded-md px-3 text-sm text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={onSeeAll}>{seeAllLabel ?? i18n._({ id: "ui.See all", message: "See all" })}</button></div> : null}</section>
        {meterRows.length ? <section aria-label={copy.computer()} className="border-t border-border px-4 py-3"><h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{copy.computer()}</h3><div className="space-y-2">{meterRows.map((meter) => <div key={meter.label} data-level={meter.warn ? "warn" : undefined} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-2 text-xs"><span className="text-muted-foreground">{meter.label}</span>{meter.label !== copy.temperature() ? <div className="h-1 overflow-hidden rounded-full bg-[var(--surface-1)]"><div className={`h-full ${meter.warn ? "bg-[var(--status-warning)]" : "bg-[var(--primary)]"}`} style={{ width: `${Math.max(0, Math.min(100, meter.value))}%` }} /></div> : <span />}{meter.label === copy.temperature() ? <span style={meter.hot ? { color: "var(--destructive)" } : undefined}>{meter.detail}</span> : <span className="tabular-nums text-muted-foreground">{meter.detail}</span>}</div>)}</div></section> : null}
        {notices.length ? <section className="border-t border-border px-4 py-3"><h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{copy.notices()}</h3><ul className="space-y-2">{notices.slice(0, 6).map((notice) => <li key={notice.id} data-tone={notice.tone ?? "info"}><p className="text-sm font-medium">{notice.title}</p>{notice.line ? <p className="text-xs text-muted-foreground">{notice.line}</p> : null}</li>)}</ul></section> : null}
      </div>
      {first || footerHref ? <footer className="border-t border-border px-4 py-3"><div className="flex items-center justify-between gap-3">{first ? <><p className="min-w-0 truncate text-xs text-muted-foreground">{summary ?? `${first.title}${percent === null ? "" : ` · ${percent}%`}`}</p>{confirmId === first.id ? <div className="flex shrink-0 items-center gap-2"><span className="text-xs">{copy.stopQuestion()}</span><button type="button" className="rounded-full bg-destructive px-3 py-1.5 text-xs font-medium text-destructive-foreground" onClick={() => { onStop?.(first.id); setConfirmId(null); }}>{copy.stop()}</button><button type="button" className="rounded-full px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted" onClick={() => setConfirmId(null)}>{copy.cancel()}</button></div> : onStop ? <button type="button" className="rounded-full px-3 py-1.5 text-xs font-medium hover:bg-muted" onClick={() => setConfirmId(first.id)}>{copy.stop()}</button> : null}</> : <span />}{footerHref && footerLabel ? <a href={footerHref} className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-primary hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{footerLabel}</a> : null}</div></footer> : null}
    </PopoverContent>
  </Popover>;
}
