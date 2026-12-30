"use client";

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/elements/ui/tooltip";
import { cn } from "cn";
import { i18n } from "@/kit/i18n";
import { getBarColor } from "@/elements/context-display";

const short = (tokens: number): string => {
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (tokens >= 1_000) return `${(tokens / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return `${tokens}`;
};

/** How full the context window is, as one small bar. Hover or focus says the figures in a line directly above the bar, right aligned to it.
 * A window nobody measured shows an empty bar and the used figure alone; nothing is invented. */
export function ContextBar({ used, window, className }: { used: number; window?: number | null | undefined; className?: string }) {
  const percent = window ? Math.min(100, (used / window) * 100) : 0;
  const words = window
    ? i18n._({ id: "ui.Context {used} / {window} ({percent}%)", message: "Context {used} / {window} ({percent}%)", values: { used: short(used), window: short(window), percent: Math.round(percent) } })
    : i18n._({ id: "ui.Context {used}", message: "Context {used}", values: { used: short(used) } });
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button type="button" data-slot="context-bar" aria-label={words} className={cn("inline-flex min-h-6 shrink-0 items-center max-sm:min-h-11 max-sm:min-w-11 max-sm:justify-end", className)}>
            <span aria-hidden="true" className="bg-foreground/15 flex h-2.5 w-6 overflow-hidden rounded-[3px]">
              <span data-slot="context-bar-fill" className={cn("h-full", getBarColor(percent))} style={{ width: `${percent}%` }} />
            </span>
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" align="end" data-slot="context-bar-words">{words}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
