"use client";

import type { ReactNode } from "react";
import { cn } from "@/kit/utils";
import { i18n } from "@/kit/i18n";

export interface StatusFooterProps {
  permissionMode?: string;
  filesChanged?: number;
  model?: string;
  /** 0 to 100; values outside are clamped. */
  contextPercent?: number;
  repo?: string;
  branch?: string;
  /** Drawn first in the row: a control such as the worker, model and effort picker. */
  leading?: ReactNode;
  /** "line": a quiet footnote under the composer, dot-separated, with no rule and no meter. */
  variant?: "line";
  className?: string;
}

function Fact({ id, children }: { id: string; children: ReactNode }) {
  return <span data-fact={id} className="inline-flex items-center gap-1.5 whitespace-nowrap">{children}</span>;
}

export function StatusFooter({ permissionMode, filesChanged, model, contextPercent, repo, branch, leading, variant, className }: StatusFooterProps) {
  const pct = contextPercent === undefined ? undefined : Math.round(Math.max(0, Math.min(100, contextPercent)));
  const level = pct !== undefined && pct >= 85 ? "high" : pct !== undefined && pct >= 65 ? "mid" : "ok";
  return (
    <div data-slot="status-footer" data-variant={variant} className={cn("flex min-h-6 flex-wrap items-center gap-y-1 px-3 py-1", variant === "line" ? "gap-x-1.5 font-medium [&>[data-fact]~[data-fact]]:before:content-['\\00B7']" : "gap-x-4 border-t border-[color:var(--pro-hairline,var(--border))]", " text-[length:var(--status-footer-font-size,11px)] text-muted-foreground", className)}>
      {leading ? <div data-slot="status-footer-leading" className="flex min-w-0 items-center">{leading}</div> : null}
      {permissionMode ? <Fact id="permission">{permissionMode}</Fact> : null}
      {filesChanged !== undefined ? <Fact id="files"><span className="[font-family:var(--status-footer-font-family,var(--font-mono))] tabular-nums">{filesChanged}</span>{filesChanged === 1 ? i18n._({ id: "ui.file changed", message: "file changed" }) : i18n._({ id: "ui.files changed", message: "files changed" })}</Fact> : null}
      {model ? <Fact id="model"><span className="[font-family:var(--status-footer-font-family,var(--font-mono))]">{model}</span></Fact> : null}
      {pct !== undefined && variant === "line" ? (
        <Fact id="context">
          <span role="progressbar" aria-label={i18n._({ id: "ui.Context used", message: "Context used" })} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} data-level={level} className={cn("tabular-nums", level === "high" && "text-destructive")}>
            {i18n._({ id: "ui.{pct}% context", message: "{pct}% context", values: { pct } })}
          </span>
        </Fact>
      ) : pct !== undefined ? (
        <Fact id="context">
          <span role="progressbar" aria-label={i18n._({ id: "ui.Context used", message: "Context used" })} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} data-level={level} className="h-[3px] w-16 overflow-hidden rounded-full bg-[color:var(--pro-hairline,var(--border))]">
            <span className={cn("block h-full", level === "high" ? "bg-destructive" : level === "mid" ? "bg-[color:var(--pro-warn,currentColor)]" : "bg-muted-foreground")} style={{ width: `${pct}%` }} />
          </span>
          <span className="[font-family:var(--status-footer-font-family,var(--font-mono))] tabular-nums">{pct}%</span>
        </Fact>
      ) : null}
      {repo ? <Fact id="repo"><span className="font-mono">{repo}</span></Fact> : null}
      {branch ? <Fact id="branch"><span className="font-mono">{branch}</span></Fact> : null}
    </div>
  );
}
