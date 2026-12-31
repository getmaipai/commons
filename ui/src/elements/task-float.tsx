"use client";

import { useEffect, useState } from "react";
import { CheckIcon, HandIcon, XIcon } from "lucide-react";
import { i18n } from "@/kit/i18n";
import { SafeImage } from "../primitives/SafeImage";

export interface TaskFloatJob {
  id: string;
  title: string;
  progress?: number;
  state?: "running" | "waiting" | "done" | "failed";
  previewUrl?: string;
}
export interface TaskFloatProps { jobs: TaskFloatJob[]; onOpen: () => void; onStop: (id: string) => void; /** Room to leave at the end edge for an open side pane, as a CSS length. */ endInset?: string }

const percent = (value?: number) => value === undefined || !Number.isFinite(value) ? null : Math.round(Math.max(0, Math.min(100, value <= 1 ? value * 100 : value)));

export function TaskFloat({ jobs, onOpen, onStop, endInset }: TaskFloatProps) {
  const front = jobs[0];
  const [popped, setPopped] = useState(false);
  useEffect(() => { if (front?.state === "done") { setPopped(true); const timer = window.setTimeout(() => setPopped(false), 260); return () => window.clearTimeout(timer); } }, [front?.id, front?.state]);
  if (!front) return null;
  const value = percent(front.progress);
  const state = front.state ?? "running";
  return <aside data-slot="task-float" className="fixed bottom-[max(16px,env(safe-area-inset-bottom))] end-4 z-50 w-[288px] max-sm:start-3 max-sm:end-3 max-sm:w-auto" aria-label={i18n._({ id: "ui.Running tasks", message: "Running tasks" })} style={endInset ? { insetInlineEnd: `calc(${endInset} + 1rem)` } : undefined}>
    <div className="group relative flex h-[68px] items-center gap-3 overflow-hidden rounded-[var(--radius-dock)] bg-[var(--surface-glass)] p-2 shadow-[var(--shadow-glass)] ring-1 ring-inset ring-[var(--hairline)] backdrop-blur-[var(--glass-blur)] max-sm:h-[56px]">
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {front.previewUrl ? <SafeImage src={front.previewUrl} alt="" kind="picture" className="h-[52px] w-24 shrink-0 rounded-[var(--radius-card)] object-cover max-sm:h-10" /> : <span aria-hidden="true" className={`flex size-8 shrink-0 items-center justify-center rounded-full ${state === "failed" ? "bg-destructive text-destructive-foreground" : "bg-[var(--surface-2)]"} ${popped ? "animate-[task-pop_260ms_ease-out]" : ""}`}>{state === "waiting" ? <HandIcon className="size-4 text-[var(--status-attention-ink)]" /> : state === "done" ? <CheckIcon className="size-4" /> : state === "failed" ? <XIcon className="size-4" /> : <svg viewBox="0 0 32 32" className={`size-6 ${value === null ? "motion-safe:animate-spin motion-reduce:animate-none" : ""}`} aria-label={value === null ? i18n._({ id: "ui.Work in progress", message: "Work in progress" }) : `${value}%`} role="progressbar" aria-valuemin={0} aria-valuemax={100} {...(value === null ? {} : { "aria-valuenow": value })}><circle cx="16" cy="16" r="12" fill="none" stroke="var(--chip-press)" strokeWidth="3" /><circle cx="16" cy="16" r="12" fill="none" stroke="var(--primary)" strokeWidth="3" strokeDasharray={value === null ? "23 100" : `${value * .754} 100`} transform="rotate(-90 16 16)" /></svg>}</span>}
        <span className="min-w-0 flex-1"><span className={`block truncate text-sm font-medium ${state === "failed" ? "text-[var(--status-attention-ink)]" : ""}`}>{front.title}</span><span className="text-xs tabular-nums text-muted-foreground">{state === "waiting" ? i18n._({ id: "ui.Needs you", message: "Needs you" }) : state === "done" ? i18n._({ id: "ui.Done", message: "Done" }) : state === "failed" ? i18n._({ id: "ui.Stopped", message: "Stopped" }) : value === null ? i18n._({ id: "ui.Working", message: "Working" }) : `${value}%`}</span></span>
        {jobs.length > 1 ? <span className="shrink-0 rounded-full bg-[var(--surface-2)] px-2 py-1 text-xs font-medium text-muted-foreground">+{jobs.length - 1}</span> : null}
      </button>
      {state === "running" || state === "waiting" ? <button type="button" aria-label={state === "waiting" ? i18n._({ id: "ui.Hide {title}", message: "Hide {title}", values: { title: front.title } }) : i18n._({ id: "ui.Stop {title}", message: "Stop {title}", values: { title: front.title } })} onClick={(event) => { event.stopPropagation(); onStop(front.id); }} className="relative flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground opacity-100 hover:bg-muted sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 before:absolute before:inset-[min(0px,calc((100%-49px)/2))] before:content-['']"><XIcon className="size-4" /></button> : null}
    </div>
  </aside>;
}
