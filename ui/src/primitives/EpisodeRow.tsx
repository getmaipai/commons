import { i18n } from "@/kit/i18n";
import type { ComponentType, ReactNode } from "react";
import { getIcon } from "@/kit/icons";
import { Button } from "@/kit/ui/button";
import { SafeImage } from "@/kit/primitives/SafeImage";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/kit/ui/dropdown-menu";
import { cn, FOCUS_RING } from "@/kit/utils";

export interface EpisodeMenuAction { label: string; icon?: ComponentType<{ className?: string }>; onSelect: () => void }
/** One small status icon on a row: `tone` colours it (muted, warn, ok, accent); `badge` is a count over its corner; `busy` shows a ring. */
export interface EpisodeMark { id: string; icon: string; label: string; tone?: "muted" | "warn" | "ok" | "accent"; badge?: number | string; busy?: boolean; /** 0 to 100: a progress ring instead of the endless spin. */ progress?: number }
function markTone(tone: EpisodeMark["tone"]): string {
  if (tone === "warn") return "text-[var(--status-warn)]";
  if (tone === "ok") return "text-[var(--status-ok)]";
  if (tone === "accent") return "text-primary";
  return "text-muted-foreground";
}
export function EpisodeMarks({ marks, onMark, className, large = false }: { marks: readonly EpisodeMark[]; onMark?: (id: string) => void; className?: string; /** Bigger icons and touch targets, for the player's tool row on a phone. */ large?: boolean }) {
  if (marks.length === 0) return null;
  return <span data-slot="episode-marks" className={cn("flex shrink-0 items-center gap-1", className)}>
    {marks.map((mark) => {
      const Glyph = getIcon(mark.icon);
      const tap = onMark ? (event: { stopPropagation(): void }) => { event.stopPropagation(); onMark(mark.id); } : undefined;
      const glyph = <span className={cn("relative inline-flex size-6 items-center justify-center", large && "max-sm:size-12")}>
        <Glyph aria-hidden="true" className={cn("size-4", large && "max-sm:size-6", markTone(mark.tone), mark.busy && "motion-safe:animate-pulse")} />
        {mark.busy && typeof mark.progress === "number" ? (
          <svg aria-hidden="true" data-slot="episode-mark-progress" viewBox="0 0 24 24" className="absolute inset-0 -rotate-90 text-primary">
            <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
            <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" pathLength={100} strokeDasharray={`${Math.max(3, Math.min(100, mark.progress))} 100`} className="motion-safe:transition-[stroke-dasharray] motion-safe:duration-1000 motion-safe:ease-linear" />
          </svg>
        ) : mark.busy ? <span aria-hidden="true" data-slot="episode-mark-busy" className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-current text-primary motion-reduce:animate-none" /> : null}
        {(typeof mark.badge === "string" && mark.badge !== "") || (typeof mark.badge === "number" && mark.badge > 0) ? <span aria-hidden="true" data-slot="episode-mark-badge" className="absolute -top-1 -right-1 flex min-w-3.5 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-[14px] font-bold text-primary-foreground">{mark.badge}</span> : null}
      </span>;
      return tap
        ? <button key={mark.id} type="button" data-mark={mark.id} aria-label={mark.label} title={mark.label} onClick={tap} className={cn("pointer-events-auto relative z-20 rounded-full", FOCUS_RING)}>{glyph}</button>
        : <span key={mark.id} data-mark={mark.id} role="img" aria-label={mark.label} title={mark.label}>{glyph}</span>;
    })}
  </span>;
}

export interface EpisodeRowProps {
  title: string; meta?: string; summary?: string; art?: string; duration?: number; progress?: number;
  badge?: ReactNode; marks?: readonly EpisodeMark[]; onMark?: (id: string) => void; density?: "compact" | "roomy"; onSelect?: () => void; onPlay?: () => void; onPause?: () => void; playing?: boolean;
  actions?: EpisodeMenuAction[];
}

export function episodeDuration(seconds?: number): string {
  if (seconds === undefined || !Number.isFinite(seconds) || seconds < 0) return "Play";
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
}

const PlayIcon = getIcon("play");
const PauseIcon = getIcon("pause");
const MoreHorizontalIcon = getIcon("more-horizontal");

export function EpisodeRow({ title, meta, summary, art, duration, progress = 0, badge, marks = [], onMark, density = "roomy", onSelect, onPlay, onPause, playing = false, actions = [] }: EpisodeRowProps) {
  const left = progress > 0 && duration !== undefined && Number.isFinite(duration) && duration > 0 ? episodeDuration(duration * (1 - Math.min(1, progress))) : null;
  const length = left ? i18n._({ id: "ui.{time} left", message: "{time} left", values: { time: left } }) : episodeDuration(duration);
  const content = <>
    <SafeImage src={art} kind="music" tintSeed={title} initialOnly alt="" className={cn("size-[72px] shrink-0 rounded-[var(--radius)] object-cover", density === "roomy" && "sm:size-[90px]")} />
    <span className="flex min-w-0 flex-1 flex-col justify-center gap-1">
      <span className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground"><span className="truncate">{meta}</span>{badge}</span>
      <span className="truncate text-base font-semibold text-foreground">{title}</span>
      <span className="line-clamp-1 text-sm text-muted-foreground sm:line-clamp-2">{summary}</span>
      <span className="mt-1 flex items-center gap-2">
        <Button type="button" variant="secondary" size="sm" aria-label={playing ? i18n._({ id: "ui.Pause {title}", message: "Pause {title}", values: { title } }) : i18n._({ id: "ui.Play {title}, {length}", message: "Play {title}, {length}", values: { title, length } })} className={cn("relative h-8 overflow-hidden rounded-full px-3", left && "bg-primary/15 text-primary")} onClick={(event) => { event.stopPropagation(); if (playing) onPause?.(); else onPlay?.(); }}>
          {playing ? <PauseIcon aria-hidden="true" className="size-3 fill-current" /> : <PlayIcon aria-hidden="true" className="size-3 fill-current" />}{playing ? i18n._({ id: "ui.Pause", message: "Pause" }) : length}
          {progress > 0 ? <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-primary" style={{ transform: `scaleX(${Math.min(1, Math.max(0, progress))})`, transformOrigin: "left" }} /> : null}
        </Button>
        <EpisodeMarks marks={marks} onMark={onMark} className="ms-auto" />
      </span>
    </span>
  </>;
  const menu = <DropdownMenu>
      <DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon" aria-label={i18n._({ id: "ui.More actions for {title}", message: "More actions for {title}", values: { title } })} className={cn("pointer-events-auto shrink-0", FOCUS_RING)} onClick={(event) => event.stopPropagation()}><MoreHorizontalIcon aria-hidden="true" /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end">{actions.map((action, index) => <DropdownMenuItem key={`${action.label}-${index}`} onClick={(event) => { event.stopPropagation(); action.onSelect(); }}>{action.icon ? <action.icon aria-hidden="true" className="size-4" /> : null}{action.label}</DropdownMenuItem>)}</DropdownMenuContent>
    </DropdownMenu>;
  return <li className="list-none border-b border-border py-3 last:border-b-0 [content-visibility:auto] [contain-intrinsic-size:auto_121px]">
    <div className="group/episode flex min-h-[96px] min-w-0 items-center gap-3 rounded-xl px-2 transition-colors hover:bg-muted/50" data-slot="episode-row">
      {onSelect ? <div className="relative flex min-w-0 flex-1 items-center gap-3"><button type="button" aria-label={title} onClick={onSelect} className={cn("absolute inset-0 z-0 rounded-lg", FOCUS_RING)} /><div className="pointer-events-none relative z-10 flex min-w-0 flex-1 items-center gap-3 [&_button]:pointer-events-auto">{content}</div></div> : <div className="flex min-w-0 flex-1 items-center gap-3">{content}</div>}
      <div className="relative z-20 shrink-0">{menu}</div>
    </div>
  </li>;
}
