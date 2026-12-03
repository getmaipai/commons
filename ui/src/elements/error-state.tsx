"use client";

/* modified:
 * - Replace the raw red failure panel with the kit's muted text and icon
 *   colors; leave the failure unfilled and keep Retry as a text action.
 */

import type { ComponentProps } from "react";
import { CircleAlertIcon, RefreshCwIcon } from "lucide-react";
import { cn } from "cn";
import { ShimmerLabel } from "./surfaces";
import { Button } from "./ui/button";
import { i18n } from "@/kit/i18n";
import { HIT_FLOOR } from "@/kit/utils";

export interface ErrorStateProps extends Omit<
  ComponentProps<"div">,
  "children" | "role"
> {
  title: string;
  /** Unset: only the title is drawn. */
  detail?: string;
  retrying: boolean;
  /** Unset: no Retry button is drawn. */
  onRetry?: () => void;
  /** `stacked` (default) puts the message above a full-width retry action.
   * `inline` drops the width cap and padding; `card` keeps the legacy inline card. */
  layout?: "stacked" | "card" | "inline";
  retryLabel?: string;
  /** ENGINE-DOWN-UI-01: holds Retry (disabled, this reason in its accessible name) while what it would retry cannot answer. */
  retryDisabled?: string | undefined;
  retryingLabel?: string;
  kind?: "failed" | "refused" | "offline";
  sentence?: string;
  action?: { label: string; onSelect: () => void };
  details?: string;
  onReport?: () => void;
  onCopy?: () => void;
}

export function ErrorState({
  title,
  detail,
  retrying,
  onRetry,
  layout = "stacked",
  retryLabel = i18n._({ id: "ui.Retry", message: "Retry" }),
  retryDisabled,
  retryingLabel = i18n._({ id: "ui.Retrying", message: "Retrying" }),
  kind = "failed",
  sentence,
  action,
  details,
  onReport,
  onCopy,
  className,
  ...props
}: ErrorStateProps) {
  const inline = layout === "inline";
  const stacked = layout === "stacked";
  if (process.env.NODE_ENV !== "production" && sentence !== undefined && !action) console.warn("ErrorState sentence requires one action.");
  if (retrying) {
    return (
      <div
        data-slot="error-state"
        key="retrying"
        role="status"
        className={cn(
          inline
            ? "fade-in animate-in flex w-full items-center gap-2.5 text-sm duration-300 motion-reduce:animate-none"
            : stacked
              ? "fade-in animate-in flex w-full flex-col items-start gap-2.5 text-sm duration-300 motion-reduce:animate-none"
              : "fade-in animate-in flex w-full max-w-sm items-center gap-2.5 text-sm duration-300 motion-reduce:animate-none",
          className,
        )}

        {...props}
      >
        <RefreshCwIcon className="text-foreground/45 size-3.5 shrink-0 animate-spin motion-reduce:animate-none" />
        <ShimmerLabel className="text-muted-foreground relative inline-block">
          {retryingLabel}
        </ShimmerLabel>
      </div>
    );
  }

  if (layout === "card" && (sentence !== undefined || action || details !== undefined || onReport || onCopy)) {
    const caution = kind !== "failed";
    return (
      <div data-slot="error-state" role="alert" className={cn("relative flex w-full flex-wrap items-start gap-x-3 gap-y-2 rounded-[12px] border border-[color-mix(in_oklab,var(--danger-line)_28%,var(--hairline))] bg-card pb-3 pe-4 ps-14 pt-4", className)} {...props}>
        <span aria-hidden="true" className={cn("absolute start-4 top-4 flex size-7 items-center justify-center rounded-full bg-[var(--danger-soft)] text-[13px] font-bold", caution ? "text-status-warning-ink" : "text-destructive")}>!</span>
        <div className="min-w-0 flex-1 basis-48">
          <p className="text-base font-semibold text-foreground">{title}</p>
          {sentence !== undefined ? <p className="mt-0.5 text-[13px] text-muted-foreground">{sentence}</p> : detail !== undefined ? <p className="mt-0.5 text-[13px] text-muted-foreground">{detail}</p> : null}
          {details !== undefined ? <details className="mt-1 select-text text-[13px] text-muted-foreground"><summary aria-label={i18n._({ id: "ui.Details", message: "Details" })} className="flex min-h-8 cursor-pointer items-center">{i18n._({ id: "ui.Details", message: "Details" })}</summary><pre className="max-h-[240px] select-text overflow-auto whitespace-pre-wrap font-sans">{details}</pre></details> : null}
          {onCopy ? <button type="button" className={cn("mt-1 text-xs text-primary", HIT_FLOOR)} onClick={onCopy}>{i18n._({ id: "ui.Copy", message: "Copy" })}</button> : null}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {action ? <Button type="button" size="sm" onClick={action.onSelect}>{action.label}</Button> : null}
          {onReport ? <Button type="button" variant="ghost" size="sm" className="text-primary" onClick={onReport}>{i18n._({ id: "ui.Report a problem", message: "Report a problem" })}</Button> : null}
        </div>
      </div>
    );
  }

  return (
    <div
      data-slot="error-state"
      key="error"
      role="alert"
      className={cn(
        inline
          ? "fade-in animate-in flex w-full items-start gap-2.5 text-sm duration-300 motion-reduce:animate-none"
          : stacked
            ? "fade-in animate-in flex w-full flex-col items-start gap-2.5 text-sm duration-300 motion-reduce:animate-none"
            : "fade-in animate-in flex w-full max-w-sm items-start gap-2.5 rounded-2xl px-4 py-3 text-sm duration-300 motion-reduce:animate-none",
        className,
      )}

      {...props}
    >
      <div className={stacked ? "flex min-w-0 items-start gap-2.5" : "contents"}>
      <CircleAlertIcon className="text-muted-foreground mt-0.5 size-4 shrink-0" />
      <div className="min-w-0">
        <p className="text-muted-foreground font-medium">{title}</p>
        {detail !== undefined && (
          <p className="text-muted-foreground mt-0.5 text-[13px] leading-snug">
            {detail}
          </p>
        )}
      </div>
      </div>
      {onRetry && (
        <Button
          type="button"
          variant="ghost"
          size="default"
          onClick={onRetry}
          disabled={retryDisabled !== undefined}
          className={cn("text-muted-foreground hover:text-foreground disabled:pointer-events-none disabled:opacity-50 h-12 shrink-0 gap-1.5 rounded-full px-3 text-xs font-medium transition-colors whitespace-nowrap", stacked ? "self-start" : "ms-auto")}
        >
          <RefreshCwIcon className="size-4" />
          {retryLabel}
          {retryDisabled !== undefined && <span className="sr-only">. {retryDisabled}</span>}
        </Button>
      )}
    </div>
  );
}
