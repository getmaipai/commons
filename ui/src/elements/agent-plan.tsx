"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { CheckIcon, ChevronRightIcon, Loader2Icon, MinusIcon, XIcon } from "lucide-react";
import { cn } from "cn";
import { mono } from "./surfaces";
import { pct, progressOf } from "./range";
import { i18n } from "@/kit/i18n";
import { Button } from "@/kit/ui/button";

export const ELEMENT_PLAN = ["ActivityPopover", "TaskFloat", "StatusCard", "Toaster", "TrackStudio", "TrackStudioGenerate", "CommandPalette", "ShortcutSheet", "CreationHeader"] as const;

/** One row of an `items` plan. `about` is the reason or detail behind the row and opens with its children. */
export interface AgentPlanItem {
  id: string;
  text: string;
  state: "pending" | "running" | "done" | "failed" | "skipped";
  about?: string;
  /** Rows sharing a group fold into one "n of m" line; the group with running work starts open. */
  group?: string;
  children?: ReactNode;
}

const stateLabel = (state: AgentPlanItem["state"]): string => {
  switch (state) {
    case "pending": return i18n._({ id: "ui.pending", message: "pending" });
    case "running": return i18n._({ id: "ui.Running", message: "Running" });
    case "done": return i18n._({ id: "ui.Done", message: "Done" });
    case "failed": return i18n._({ id: "ui.Failed", message: "Failed" });
    case "skipped": return i18n._({ id: "ui.skipped", message: "skipped" });
  }
};

type AgentPlanProps = Omit<ComponentProps<"div">, "children" | "steps" | "activeIndex" | "title"> & { title?: string } & (
  | { steps: readonly string[]; activeIndex: number; items?: never; count?: never; filterable?: never; onShowMore?: never }
  | {
      items: readonly AgentPlanItem[];
      steps?: never;
      activeIndex?: never;
      /** The record's counts, used by the headline, bar and filters when `items` is only a page of the list. */
      count?: { done: number; total: number };
      /** Draws Left (the default), Done and All. */
      filterable?: boolean;
      /** Draws "Show more"; pass it only while the host has more rows. */
      onShowMore?: () => void;
    }
);

type Filter = "left" | "done" | "all";

const isDone = (item: AgentPlanItem) => item.state === "done";

export function AgentPlan({ steps, activeIndex, items, count, filterable, onShowMore, title = "Plan", className, ...props }: AgentPlanProps) {
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<Filter>("left");
  const [groupOpen, setGroupOpen] = useState<Map<string, boolean>>(new Map());
  const total = count ? count.total : items ? items.length : steps.length;
  const completed = count ? count.done : items ? items.filter(isDone).length : progressOf(activeIndex, total);
  const shown = (item: AgentPlanItem) => !filterable || filter === "all" || (filter === "done") === isDone(item);
  // Ungrouped rows are their own entry; a group takes the place of its first row.
  const entries: (AgentPlanItem | { group: string; rows: AgentPlanItem[] })[] = [];
  const groups = new Map<string, AgentPlanItem[]>();
  for (const item of items ?? []) {
    if (item.group === undefined) {
      entries.push(item);
      continue;
    }
    let rows = groups.get(item.group);
    if (!rows) {
      rows = [];
      groups.set(item.group, rows);
      entries.push({ group: item.group, rows });
    }
    rows.push(item);
  }
  const allDone = !items && completed >= total;
  const progress = pct(completed, total);
  const row = (item: AgentPlanItem) => {
    const expandable = item.children !== undefined;
    const expanded = open.has(item.id);
    const firstLine = item.about?.split("\n")[0];
    return (
      <li key={item.id} data-state={item.state} title={item.about} className="flex flex-col gap-1 text-[13.5px]">
        <div className="flex items-center gap-2.5">
          <span className="flex size-4 shrink-0 items-center justify-center">
            {item.state === "done" ? (
              <CheckIcon aria-hidden className="text-foreground/35 size-3.5" />
            ) : item.state === "running" ? (
              <Loader2Icon aria-hidden className="text-foreground/90 size-3.5 animate-spin motion-reduce:animate-none" />
            ) : item.state === "failed" ? (
              <XIcon aria-hidden className="text-destructive size-3.5" />
            ) : item.state === "skipped" ? (
              <MinusIcon aria-hidden className="text-muted-foreground size-3.5" />
            ) : (
              <span aria-hidden className="bg-foreground/15 size-1.5 rounded-full" />
            )}
          </span>
          {expandable ? (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() =>
                setOpen((value) => {
                  const next = new Set(value);
                  if (next.has(item.id)) next.delete(item.id);
                  else next.add(item.id);
                  return next;
                })
              }
              className="text-left"
            >
              {item.text}
            </button>
          ) : (
            <span className={cn(item.state === "done" && "text-muted-foreground", item.state === "skipped" && "text-muted-foreground line-through decoration-[1.5px]")}>{item.text}</span>
          )}
          {item.state !== "pending" && item.state !== "done" ? <span className="sr-only">{stateLabel(item.state)}</span> : null}
        </div>
        {expandable && expanded ? (
          <div className="ml-6.5 flex flex-col gap-1">
            {firstLine ? <p className="text-supporting text-muted-foreground">{firstLine}</p> : null}
            <div className="text-supporting text-muted-foreground">{item.children}</div>
          </div>
        ) : null}
      </li>
    );
  };

  return (
    <div
      data-slot="agent-plan"
      className={cn("flex w-full max-w-sm flex-col gap-3", className)}

      {...props}
    >
      <div className="flex items-center justify-between">
        <span className="text-[13.5px] font-medium">{title}</span>
        <span className={cn(mono, "text-muted-foreground tabular-nums")}>
          {completed} of {total}
        </span>
      </div>
      <div className="bg-foreground/[0.06] h-[3px] w-full overflow-hidden rounded-full">
        <span
          className="bg-foreground/80 block h-full rounded-full transition-[width] duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>
      {filterable ? (
        <div className="flex gap-1">
          {(
            [
              ["left", i18n._({ id: "ui.Left", message: "Left" }), total - completed],
              ["done", i18n._({ id: "ui.Done", message: "Done" }), completed],
              ["all", i18n._({ id: "ui.All", message: "All" }), total],
            ] as const
          ).map(([id, label, n]) => (
            <Button key={id} type="button" size="sm" variant={filter === id ? "secondary" : "ghost"} aria-pressed={filter === id} onClick={() => setFilter(id)}>
              {label} <span className="text-muted-foreground tabular-nums">{n}</span>
            </Button>
          ))}
        </div>
      ) : null}
      <ul className="flex flex-col gap-2.5">
        {items
          ? entries.map((entry) => {
              if (!("rows" in entry)) return shown(entry) ? row(entry) : null;
              const done = entry.rows.filter(isDone).length;
              const finished = done === entry.rows.length;
              // A finished group stays as one line under Left, and opens to all of its rows.
              const visible = filter === "left" && finished ? entry.rows : entry.rows.filter(shown);
              if (visible.length === 0) return null;
              const expanded = groupOpen.get(entry.group) ?? entry.rows.some((item) => item.state === "running");
              return (
                <li key={`group:${entry.group}`} data-slot="agent-plan-group" className="flex flex-col gap-2.5 text-[13.5px]">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setGroupOpen((value) => new Map(value).set(entry.group, !expanded))}
                    className="flex items-center gap-2.5 text-left font-medium"
                  >
                    <span className="flex size-4 shrink-0 items-center justify-center">
                      <ChevronRightIcon aria-hidden className={cn("text-muted-foreground size-3.5", expanded && "rotate-90")} />
                    </span>
                    <span className="min-w-0 flex-1">{entry.group}</span>{" "}
                    <span className={cn(mono, "text-muted-foreground tabular-nums")}>
                      {i18n._({ id: "ui.{done} of {total}", message: "{done} of {total}", values: { done, total: entry.rows.length } })}
                    </span>
                  </button>
                  {expanded ? <ul className="ml-6.5 flex flex-col gap-2.5">{visible.map(row)}</ul> : null}
                </li>
              );
            })
          : steps.map((step, i) => {
              const done = allDone || i < completed;
              const active = !allDone && i === completed;
              return (
                <li key={step} className="flex items-center gap-2.5 text-[13.5px]">
                  <span className="flex size-4 shrink-0 items-center justify-center">
                    {done ? (
                      <CheckIcon className="text-foreground/35 size-3.5" />
                    ) : active ? (
                      <Loader2Icon className="text-foreground/90 size-3.5 animate-spin motion-reduce:animate-none" />
                    ) : (
                      <span
                        aria-hidden
                        className="bg-foreground/15 size-1.5 rounded-full"
                      />
                    )}
                  </span>
                  <span
                    className={cn(
                      done && "text-muted-foreground",
                      active && "text-foreground/90",
                      !done && !active && "text-muted-foreground",
                    )}
                  >
                    {step}
                  </span>
                </li>
              );
            })}
      </ul>
      {onShowMore ? (
        <Button type="button" size="sm" variant="ghost" className="self-start" onClick={onShowMore}>
          {i18n._({ id: "ui.Show more", message: "Show more" })}
        </Button>
      ) : null}
    </div>
  );
}
