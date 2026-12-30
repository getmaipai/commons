"use client";

import { cn } from "@/kit/utils";
import { i18n } from "@/kit/i18n";

export type InlineDiffLineKind = "hunk" | "context" | "add" | "del";
export interface InlineDiffLine { kind: InlineDiffLineKind; text: string }

/** Reads a unified patch body (no file headers) into typed lines and counts. */
export function parseInlineDiff(patch: string): { lines: InlineDiffLine[]; additions: number; deletions: number } {
  const lines: InlineDiffLine[] = [];
  let additions = 0;
  let deletions = 0;
  for (const raw of patch.split("\n")) {
    if (raw === "") continue;
    if (raw.startsWith("@@")) lines.push({ kind: "hunk", text: raw });
    else if (raw.startsWith("+")) { additions++; lines.push({ kind: "add", text: raw.slice(1) }); }
    else if (raw.startsWith("-")) { deletions++; lines.push({ kind: "del", text: raw.slice(1) }); }
    else lines.push({ kind: "context", text: raw.startsWith(" ") ? raw.slice(1) : raw });
  }
  return { lines, additions, deletions };
}

export interface InlineDiffProps {
  path: string;
  patch: string;
  /** Show at most this many lines; the rest is counted, not hidden silently. */
  maxLines?: number;
  /** Fold long lines onto the next row instead of scrolling sideways. */
  wrap?: boolean;
  className?: string;
}

const mark: Record<InlineDiffLineKind, string> = { hunk: "", context: " ", add: "+", del: "-" };

export function InlineDiff({ path, patch, maxLines, wrap = false, className }: InlineDiffProps) {
  const { lines, additions, deletions } = parseInlineDiff(patch);
  const shown = maxLines === undefined ? lines : lines.slice(0, maxLines);
  const hidden = lines.length - shown.length;
  return (
    <figure data-slot="inline-diff" className={cn("m-0 overflow-hidden rounded-[var(--pro-radius,8px)] bg-card border border-[color:var(--pro-hairline,var(--border))] font-mono text-[12px] leading-5", className)}>
      <figcaption className="flex items-center justify-between gap-3 border-b border-[color:var(--pro-hairline,var(--border))] px-3 py-1 text-muted-foreground">
        <span className="truncate">{path}</span>
        <span data-slot="inline-diff-stat" className="tabular-nums">{`+${additions} -${deletions}`}</span>
      </figcaption>
      <div className="overflow-x-auto overflow-y-hidden">
        {shown.map((line, i) => (
          <div key={i} data-slot="inline-diff-line" data-kind={line.kind} className={cn("flex px-3", wrap ? "whitespace-pre-wrap break-words" : "whitespace-pre", line.kind === "add" && "bg-[color:color-mix(in_srgb,var(--pro-add,var(--status-ok))_14%,transparent)]", line.kind === "del" && "bg-[color:color-mix(in_srgb,var(--pro-del,var(--status-error))_14%,transparent)]", line.kind === "hunk" && "text-muted-foreground")}>
            <span aria-hidden className="w-4 shrink-0 select-none text-muted-foreground">{mark[line.kind]}</span>
            <span className={wrap ? "min-w-0" : undefined}>{line.text}</span>
          </div>
        ))}
      </div>
      {hidden > 0 ? <div data-slot="inline-diff-more" className="border-t border-[color:var(--pro-hairline,var(--border))] px-3 py-1 text-muted-foreground tabular-nums">{i18n._({ id: "ui.{n} more lines", message: "{n} more lines", values: { n: hidden } })}</div> : null}
    </figure>
  );
}
