"use client";

import type { ComponentProps } from "react";
import { useState } from "react";
import { CheckIcon, ChevronRightIcon, Loader2Icon, XIcon } from "lucide-react";
import { cn } from "cn";
import { collapsePanel, mono, paper } from "./surfaces";

export type GroupedToolState = "running" | "done" | "failed";

export interface GroupedTool {
  id: string;
  name: string;
  target: string;
  state: GroupedToolState;
  durationMs?: number;
  error?: string;
}

export interface ToolSummaryItem {
  id: string;
  name: string;
  error?: string;
}

type ToolGroupProps = Omit<
  ComponentProps<"div">,
  "children" | "label" | "tools" | "open" | "onOpenChange"
> & {
  variant?: "card" | "summary";
  tools: readonly GroupedTool[];
  label?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function ToolGroup({
  label,
  tools,
  open,
  onOpenChange,
  className,
  variant = "card",
  ...props
}: ToolGroupProps) {
  const [openError, setOpenError] = useState<string | null>(null);
  if (variant === "summary") {
    if (tools.length === 0) return null;
    return (
      <div data-slot="tool-group-summary" className={cn("flex flex-wrap items-center gap-x-1 text-muted-foreground text-xs", className)} {...props}>
        {tools.map((tool, index) => <span key={tool.id} className="inline-flex items-center gap-1">
          {index > 0 ? <span aria-hidden="true" className="text-muted-foreground"> · </span> : null}
          {tool.state === "failed" ? <>
            <button type="button" aria-expanded={openError === tool.id} onClick={() => setOpenError(openError === tool.id ? null : tool.id)} className="rounded-sm underline decoration-foreground/25 underline-offset-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">{tool.name}</button>
            {openError === tool.id ? <span role="status" className={cn(collapsePanel, "text-destructive")}>{tool.error ?? tool.target}</span> : null}
          </> : <span>{tool.name}</span>}
        </span>)}
      </div>
    );
  }
  if (label === undefined || open === undefined) {
    throw new Error("ToolGroup card variant requires label and open");
  }
  const running = tools.filter((tool) => tool.state === "running").length;
  const failed = tools.filter((tool) => tool.state === "failed").length;
  const headerClassName = cn(
    "flex items-center gap-2.5 px-3.5 py-2.5 text-start",
    onOpenChange && "hover:bg-foreground/[0.03] transition-colors",
  );
  const header = (
    <>
      <ChevronRightIcon
        className={cn(
          "text-foreground/25 size-3 shrink-0 transition-transform duration-200 motion-reduce:transition-none",
          open && "rotate-90",
        )}
      />
      <span className="min-w-0 flex-1 truncate text-[13.5px]">{label}</span>
      <span className={cn(mono, "text-muted-foreground shrink-0 tabular-nums")}>
        {running > 0
          ? `${tools.length - running}/${tools.length}`
          : failed > 0
            ? `${failed} failed`
            : `${tools.length} done`}
      </span>
      {running > 0 ? (
        <Loader2Icon className="text-foreground/35 size-3.5 shrink-0 animate-spin motion-reduce:animate-none" />
      ) : failed > 0 ? (
        <XIcon className="size-3.5 shrink-0 text-destructive" />
      ) : (
        <CheckIcon className="size-3.5 shrink-0 text-status-ok" />
      )}
    </>
  );

  return (
    <div
      data-slot="tool-group"
      className={cn(
        paper,
        "flex w-full max-w-sm flex-col overflow-hidden rounded-2xl",
        className,
      )}

      {...props}
    >
      {onOpenChange ? (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => onOpenChange(!open)}
          className={headerClassName}
        >
          {header}
        </button>
      ) : (
        <div className={headerClassName}>{header}</div>
      )}

      {open && (
        <div className="border-foreground/[0.06] fade-in slide-in-from-top-1 animate-in flex flex-col border-t duration-200">
          {tools.map((tool) => (
            <div
              key={tool.id}
              className="flex items-center gap-2.5 px-3.5 py-2"
            >
              <span className="flex size-3.5 shrink-0 items-center justify-center">
                {tool.state === "running" ? (
                  <Loader2Icon className="text-foreground/35 size-3 animate-spin motion-reduce:animate-none" />
                ) : tool.state === "failed" ? (
                  <XIcon className="size-3 text-destructive" />
                ) : (
                  <CheckIcon className="size-3 text-status-ok" />
                )}
              </span>
              <span className={cn(mono, "text-muted-foreground shrink-0")}>
                {tool.name}
              </span>
              <span className="text-foreground/80 min-w-0 flex-1 truncate text-[13px]">
                {tool.target}
              </span>
              {tool.durationMs !== undefined && (
                <span
                  className={cn(
                    mono,
                    "text-muted-foreground shrink-0 tabular-nums",
                  )}
                >
                  {tool.durationMs}ms
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
