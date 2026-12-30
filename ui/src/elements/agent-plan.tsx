"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { CheckIcon, Loader2Icon, MinusIcon, XIcon } from "lucide-react";
import { cn } from "cn";
import { mono } from "./surfaces";
import { pct, progressOf } from "./range";
import { i18n } from "@/kit/i18n";

export const ELEMENT_PLAN = ["ActivityPopover", "TaskFloat", "StatusCard", "Toaster", "TrackStudio", "TrackStudioGenerate", "CommandPalette", "ShortcutSheet", "CreationHeader"] as const;

/** One row of an `items` plan. `about` is the reason or detail behind the row and opens with its children. */
export interface AgentPlanItem {
  id: string;
  text: string;
  state: "pending" | "running" | "done" | "failed" | "skipped";
  about?: string;
  /** Accepted for a later grouping pass, not drawn yet. */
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
  | { steps: readonly string[]; activeIndex: number; items?: never }
  | { items: readonly AgentPlanItem[]; steps?: never; activeIndex?: never }
);

export function AgentPlan({ steps, activeIndex, items, title = "Plan", className, ...props }: AgentPlanProps) {
  const [open, setOpen] = useState<Set<string>>(new Set());
  const total = items ? items.length : steps.length;
  const completed = items ? items.filter((item) => item.state === "done").length : progressOf(activeIndex, total);
  const allDone = !items && completed >= total;
  const progress = pct(completed, total);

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
      <ul className="flex flex-col gap-2.5">
        {items
          ? items.map((item) => {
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
    </div>
  );
}
