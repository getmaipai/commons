"use client";

import { formatClock } from "@/kit/format";
import { useEffect, useState } from "react";
import { cn } from "@/kit/utils";
import { ActivityGlyph, type ActivityGlyphVariant } from "./activity-glyph";
import { TopicIcon, type TypingIndicatorIcon } from "./typing-indicator";

export function formatElapsed(totalSeconds: number): string {
  return formatClock(totalSeconds);
}

export interface RunningLineProps {
  /** The verb shown beside the glyph, already translated. */
  word: string;
  glyph?: ActivityGlyphVariant;
  /** What the run is about, drawn after the mark. */
  icon?: TypingIndicatorIcon | undefined;
  /** What it is doing right now: a command, a file, a search. One line, cut off. */
  action?: string | undefined;
  /** Stopped on the person: a still attention dot in place of the moving mark. */
  waiting?: boolean | undefined;
  /** Fixed elapsed time. Wins over startedAt. */
  elapsedSeconds?: number;
  /** Epoch milliseconds the run began; the timer ticks each second. */
  startedAt?: number;
  /** Clock override for tests and replays. */
  now?: () => number;
  /** "accent" draws the mark and word in the accent color and fades each new word in. */
  tone?: "quiet" | "accent";
  /** Read by a screen reader in place of the visible word, for a word that changes while nothing else does. */
  announce?: string | undefined;
  className?: string;
}

export function RunningLine({ word, glyph = "dots", icon, action, waiting = false, elapsedSeconds, startedAt, now = Date.now, tone = "quiet", announce, className }: RunningLineProps) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (startedAt === undefined || elapsedSeconds !== undefined) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [startedAt, elapsedSeconds]);
  void tick;
  const seconds = elapsedSeconds ?? (startedAt !== undefined ? (now() - startedAt) / 1000 : undefined);
  return (
    <div data-slot="running-line" role="status" data-waiting={waiting ? "true" : undefined} data-tone={tone} className={cn("flex min-w-0 items-center gap-2 text-[13px]", tone === "accent" && "animate-in fade-in-0 slide-in-from-bottom-2 duration-[var(--motion-duration-slow,300ms)] ease-[var(--motion-ease-enter,ease-out)] motion-reduce:animate-none", waiting ? "text-foreground" : "text-muted-foreground", className)}>
      {waiting ? <span aria-hidden data-slot="running-line-dot" className="size-2 shrink-0 rounded-full bg-[var(--status-attention-ink)]" /> : <ActivityGlyph variant={glyph} className={tone === "accent" ? "text-primary" : undefined} />}
      {icon ? <TopicIcon icon={icon} /> : null}
      <span key={tone === "accent" ? word : undefined} data-slot="running-line-word" aria-hidden={announce === undefined ? undefined : true} className={cn("shrink-0", tone === "accent" && "animate-in fade-in-0 text-primary duration-[350ms] ease-[var(--motion-ease-move,ease-in-out)] motion-reduce:animate-none")}>{word}</span>
      {announce === undefined ? null : <span className="sr-only">{announce}</span>}
      {action && tone === "accent" ? <span aria-hidden data-slot="running-line-sep">·</span> : null}
      {action ? <span data-slot="running-line-action" title={action} className={cn("min-w-0 truncate text-muted-foreground", tone === "accent" ? "" : "font-mono text-[12px]")}>{action}</span> : null}
      {seconds !== undefined ? <span data-slot="running-line-timer" className={cn("shrink-0 tabular-nums text-muted-foreground", tone === "accent" ? "" : "font-mono text-[12px]")}>{formatElapsed(seconds)}</span> : null}
    </div>
  );
}
