"use client";

import { useEffect, useState } from "react";
import { cn } from "@/kit/utils";
import { ActivityGlyph, type ActivityGlyphVariant } from "./activity-glyph";

export function formatElapsed(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

export interface RunningLineProps {
  /** The verb shown beside the glyph, already translated. */
  word: string;
  glyph?: ActivityGlyphVariant;
  /** Fixed elapsed time. Wins over startedAt. */
  elapsedSeconds?: number;
  /** Epoch milliseconds the run began; the timer ticks each second. */
  startedAt?: number;
  /** Clock override for tests and replays. */
  now?: () => number;
  className?: string;
}

export function RunningLine({ word, glyph = "dots", elapsedSeconds, startedAt, now = Date.now, className }: RunningLineProps) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (startedAt === undefined || elapsedSeconds !== undefined) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [startedAt, elapsedSeconds]);
  void tick;
  const seconds = elapsedSeconds ?? (startedAt !== undefined ? (now() - startedAt) / 1000 : undefined);
  return (
    <div data-slot="running-line" role="status" className={cn("flex items-center gap-2 text-[13px] text-muted-foreground", className)}>
      <ActivityGlyph variant={glyph} />
      <span>{word}</span>
      {seconds !== undefined ? <span data-slot="running-line-timer" className="font-mono text-[12px] tabular-nums">{formatElapsed(seconds)}</span> : null}
    </div>
  );
}
