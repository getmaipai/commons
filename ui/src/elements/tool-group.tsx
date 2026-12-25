"use client";

import type { ComponentProps } from "react";
import { useState } from "react";
import { CheckIcon, ChevronRightIcon, Loader2Icon, XIcon } from "lucide-react";
import { cn } from "cn";
import { i18n } from "@/kit/i18n";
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
  variant?: "card" | "summary" | "burst";
  tools?: readonly GroupedTool[];
  /** Burst variant: the calls of one run of tool use, collapsed under a one-line count. */
  items?: readonly ToolGroupItem[];
  defaultOpen?: boolean;
  label?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export type ToolGroupItemKind = "read" | "command" | "edit" | "search" | "other";
export interface ToolGroupItem { id: string; kind: ToolGroupItemKind; label: string; state?: "running" | "done" | "failed" }

const burstOrder: ToolGroupItemKind[] = ["read", "command", "edit", "search", "other"];
const burstText = (kind: ToolGroupItemKind, n: number, first: boolean): string => {
  const one = n === 1;
  const v = { n };
  const text = (() => {
    switch (kind) {
      case "read": return one ? i18n._({ id: "ui.Read {n} file", message: "Read {n} file", values: v }) : i18n._({ id: "ui.Read {n} files", message: "Read {n} files", values: v });
      case "command": return one ? i18n._({ id: "ui.Ran {n} command", message: "Ran {n} command", values: v }) : i18n._({ id: "ui.Ran {n} commands", message: "Ran {n} commands", values: v });
      case "edit": return one ? i18n._({ id: "ui.Edited {n} file", message: "Edited {n} file", values: v }) : i18n._({ id: "ui.Edited {n} files", message: "Edited {n} files", values: v });
      case "search": return one ? i18n._({ id: "ui.Searched {n} time", message: "Searched {n} time", values: v }) : i18n._({ id: "ui.Searched {n} times", message: "Searched {n} times", values: v });
      default: return one ? i18n._({ id: "ui.Used {n} tool", message: "Used {n} tool", values: v }) : i18n._({ id: "ui.Used {n} tools", message: "Used {n} tools", values: v });
    }
  })();
  return first ? text : text.charAt(0).toLowerCase() + text.slice(1);
};
/** "Read 2 files, ran 2 commands": one count per kind, in a fixed order. */
export function summarizeTools(items: readonly ToolGroupItem[]): string {
  const parts = burstOrder.map((kind) => [kind, items.filter((i) => i.kind === kind).length] as const).filter(([, n]) => n > 0);
  return parts.map(([kind, n], i) => burstText(kind, n, i === 0)).join(", ");
}

function ToolBurst({ items = [], defaultOpen = false, className, ...props }: Pick<ToolGroupProps, "items" | "defaultOpen" | "className">) {
  const [open, setOpen] = useState(defaultOpen);
  if (items.length === 0) return null;
  const failed = items.some((i) => i.state === "failed");
  return (
    <div data-slot="tool-group-burst" data-skin-slot="pro" className={cn("flex flex-col text-[13px] text-muted-foreground", className)} {...props}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex items-center gap-1.5 self-start rounded-[var(--pro-radius,8px)] py-0.5 text-start hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
        <ChevronRightIcon aria-hidden className={cn("size-4 shrink-0 transition-transform duration-150 motion-reduce:transition-none", open && "rotate-90")} />
        <span>{summarizeTools(items)}</span>
        {failed ? <XIcon aria-hidden className="size-4 text-destructive" /> : null}
      </button>
      {open ? (
        <ul className="ms-2 mt-1 flex flex-col gap-0.5 border-s border-[color:var(--pro-hairline,var(--border))] ps-3">
          {items.map((item) => (
            <li key={item.id} data-slot="tool-group-item" data-kind={item.kind} data-state={item.state ?? "done"} className={cn("truncate font-mono text-[12px] tabular-nums", item.state === "failed" && "text-destructive")}>{item.label}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function ToolGroup(props: ToolGroupProps) {
  if (props.variant === "burst") return <ToolBurst items={props.items} defaultOpen={props.defaultOpen} className={props.className} />;
  return <ToolGroupPanel {...props} />;
}

function ToolGroupPanel({
  label,
  tools = [],
  open,
  onOpenChange,
  className,
  variant = "card",
  items: _items,
  defaultOpen: _defaultOpen,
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
