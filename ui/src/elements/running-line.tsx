"use client";

import { formatClock } from "@/kit/format";
import { useEffect, useState } from "react";
import { cn } from "@/kit/utils";
import { ActivityGlyph, type ActivityGlyphVariant } from "./activity-glyph";

export function formatElapsed(totalSeconds: number): string {
  return formatClock(totalSeconds);
}

export interface RunningLineProps {
  /** The verb shown beside the glyph, already translated. */
  word: string;
  glyph?: ActivityGlyphVariant;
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
  className?: string;
}

export function RunningLine({ word, glyph = "dots", action, waiting = false, elapsedSeconds, startedAt, now = Date.now, className }: RunningLineProps) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (startedAt === undefined || elapsedSeconds !== undefined) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [startedAt, elapsedSeconds]);
  void tick;
  const seconds = elapsedSeconds ?? (startedAt !== undefined ? (now() - startedAt) / 1000 : undefined);
  return (
    <div data-slot="running-line" role="status" data-waiting={waiting ? "true" : undefined} className={cn("flex min-w-0 items-center gap-2 text-[13px]", waiting ? "text-foreground" : "text-muted-foreground", className)}>
      {waiting ? <span aria-hidden data-slot="running-line-dot" className="size-2 shrink-0 rounded-full bg-[var(--status-attention-ink)]" /> : <ActivityGlyph variant={glyph} />}
      <span className="shrink-0">{word}</span>
      {action ? <span data-slot="running-line-action" title={action} className="min-w-0 truncate font-mono text-[12px] text-muted-foreground">{action}</span> : null}
      {seconds !== undefined ? <span data-slot="running-line-timer" className="shrink-0 font-mono text-[12px] tabular-nums text-muted-foreground">{formatElapsed(seconds)}</span> : null}
    </div>
  );
}
