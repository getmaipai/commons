import type { ComponentType, ReactNode } from "react";
import { getIcon } from "@/kit/icons";
import { Button } from "@/kit/ui/button";
import { SafeImage } from "@/kit/primitives/SafeImage";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/kit/ui/dropdown-menu";
import { cn, FOCUS_RING } from "@/kit/utils";

export interface EpisodeMenuAction { label: string; icon?: ComponentType<{ className?: string }>; onSelect: () => void }
export interface EpisodeRowProps {
  title: string; meta?: string; summary?: string; art?: string; duration?: number; progress?: number;
  badge?: ReactNode; density?: "compact" | "roomy"; onSelect?: () => void; onPlay?: () => void; onPause?: () => void; playing?: boolean;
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

export function EpisodeRow({ title, meta, summary, art, duration, progress = 0, badge, density = "roomy", onSelect, onPlay, onPause, playing = false, actions = [] }: EpisodeRowProps) {
  const length = episodeDuration(duration);
  const content = <>
    <SafeImage src={art} kind="music" tintSeed={title} initialOnly alt="" className={cn("size-[72px] shrink-0 rounded-[var(--radius)] object-cover", density === "roomy" && "sm:size-[90px]")} />
    <span className="flex min-w-0 flex-1 flex-col justify-center gap-1">
      <span className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground"><span className="truncate">{meta}</span>{badge}</span>
      <span className="truncate text-base font-semibold text-foreground">{title}</span>
      <span className="line-clamp-1 text-sm text-muted-foreground sm:line-clamp-2">{summary}</span>
      <span className="mt-1 flex items-center gap-2">
        <Button type="button" variant="secondary" size="sm" aria-label={playing ? `Pause ${title}` : `Play ${title}, ${length}`} className="relative h-8 overflow-hidden rounded-full px-3" onClick={(event) => { event.stopPropagation(); if (playing) onPause?.(); else onPlay?.(); }}>
          {playing ? <PauseIcon aria-hidden="true" className="size-3 fill-current" /> : <PlayIcon aria-hidden="true" className="size-3 fill-current" />}{playing ? "Pause" : length}
          {progress > 0 ? <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-primary" style={{ transform: `scaleX(${Math.min(1, Math.max(0, progress))})`, transformOrigin: "left" }} /> : null}
        </Button>
      </span>
    </span>
  </>;
  const menu = <DropdownMenu>
      <DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon" aria-label={`More actions for ${title}`} className={cn("pointer-events-auto shrink-0", FOCUS_RING)} onClick={(event) => event.stopPropagation()}><MoreHorizontalIcon aria-hidden="true" /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end">{actions.map((action, index) => <DropdownMenuItem key={`${action.label}-${index}`} onClick={(event) => { event.stopPropagation(); action.onSelect(); }}>{action.icon ? <action.icon aria-hidden="true" className="size-4" /> : null}{action.label}</DropdownMenuItem>)}</DropdownMenuContent>
    </DropdownMenu>;
  return <li className="list-none border-b border-border py-3 last:border-b-0">
    <div className="group/episode flex min-h-[96px] min-w-0 items-center gap-3 rounded-xl px-2 transition-colors hover:bg-muted/50" data-slot="episode-row">
      {onSelect ? <div className="relative flex min-w-0 flex-1 items-center gap-3"><button type="button" aria-label={title} onClick={onSelect} className={cn("absolute inset-0 z-0 rounded-lg", FOCUS_RING)} /><div className="pointer-events-none relative z-10 flex min-w-0 flex-1 items-center gap-3 [&_button]:pointer-events-auto">{content}</div></div> : <div className="flex min-w-0 flex-1 items-center gap-3">{content}</div>}
      <div className="relative z-20 shrink-0">{menu}</div>
    </div>
  </li>;
}
