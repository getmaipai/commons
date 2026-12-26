import React, { type ReactNode } from "react";
import { DayDivider } from "./day-separator";
import { cn } from "@/kit/utils";
import { i18n } from "@/kit/i18n"
import { useInsertedKeys } from "@/kit/hooks/useInsertedKeys";

export type ActivityTone = "needs_you" | "working" | "done" | "plain";

export interface ActivityFeedItem {
  id: string;
  title: string;
  line?: ReactNode;
  meta?: ReactNode;
  tone?: ActivityTone;
  action?: ReactNode;
  kind?: string;
  time?: ReactNode;
}

export interface ActivityFeedGroup {
  id: string;
  label: string;
  items: ActivityFeedItem[];
}

export interface ActivityFeedProps {
  groups: ActivityFeedGroup[];
  aside?: ReactNode;
  empty?: ReactNode;
  label: string;
  density?: "default" | "compact";
  groupByDay?: boolean;
  now?: Date;
  collapseKinds?: { kind: string; label: (n: number) => string }[];
  maxPerDay?: number;
}

const toneText = (): Record<ActivityTone, string> => ({
  needs_you: i18n._({ id: "ui.Needs you", message: "Needs you" }),
  working: i18n._({ id: "ui.Working", message: "Working" }),
  done: i18n._({ id: "ui.Done", message: "Done" }),
  plain: "",
});

export function ActivityFeed({ groups, aside, empty, label, density, collapseKinds, maxPerDay }: ActivityFeedProps) {
  const [expanded, setExpanded] = React.useState<Set<string>>(() => new Set());
  const inserted = useInsertedKeys(groups.flatMap((group) => group.items.map((item) => item.id)));
  return (
    <section aria-label={label} data-slot="activity-feed">
      {groups.length === 0 ? empty : (
        <div className={cn("grid gap-8", aside && "lg:grid-cols-[minmax(0,1fr)_20rem]")}>
          {aside ? <aside className="order-first min-w-0 lg:sticky lg:top-6 lg:order-last lg:self-start">{aside}</aside> : null}
          <div className="min-w-0">
            {groups.map((group) => {
              const collapse = collapseKinds?.find((entry) => group.items.some((item) => item.kind === entry.kind));
              const collapsed = collapse ? group.items.filter((item) => item.kind === collapse.kind) : [];
              const visibleItems = collapse && collapsed.length ? [
                ...group.items.filter((item) => item.kind !== collapse.kind),
                ...(expanded.has(group.id) ? collapsed : [{ id: `collapsed-${group.id}`, title: collapse.label(collapsed.length), kind: collapse.kind, tone: "plain" as const }]),
              ] : group.items;
              const limited = maxPerDay && visibleItems.length > maxPerDay && !expanded.has(`more-${group.id}`) ? visibleItems.slice(0, maxPerDay) : visibleItems;
              return (
              <section key={group.id} aria-label={group.label} className="mb-7 last:mb-0">
                <DayDivider label={group.label} className="mb-3" />
                <ul className="divide-y divide-border">
                  {limited.map((item) => {
                    const tone = item.tone ?? "plain";
                    return (
                      <li key={item.id} className={cn("flex min-w-0 items-center gap-3", density === "compact" ? "py-2" : "py-4", inserted.has(item.id) && "motion-list")}>
                        <span aria-hidden="true" className={cn(
                          "size-2 shrink-0 rounded-full bg-muted-foreground",
                          tone === "needs_you" && "bg-primary",
                          tone === "working" && "animate-pulse motion-reduce:animate-none",
                        )} />
                        <span className="sr-only">{toneText()[tone]}</span>
                        <div className={cn("min-w-0 flex-1", density === "compact" && "flex items-center gap-2")}>
                          <div className={cn(density === "compact" ? "min-w-0 flex-1 truncate text-sm font-normal" : "font-medium")}>{item.title}</div>
                          {density === "compact" && toneText()[tone] ? <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs">{toneText()[tone]}</span> : null}
                          {density === "compact" && item.time != null ? <span className="shrink-0 text-xs text-muted-foreground">{item.time}</span> : null}
                          {density !== "compact" && item.line != null ? <div className="text-muted-foreground">{item.line}</div> : null}
                          {density !== "compact" && item.meta != null ? <div className="text-xs text-muted-foreground">{item.meta}</div> : null}
                        </div>
                        {item.action ? <div className="shrink-0">{item.action}</div> : null}
                      </li>
                    );
                  })}
                </ul>
                {collapse && collapsed.length ? <button type="button" className="w-full py-2 text-left text-sm" aria-expanded={expanded.has(group.id)} onClick={() => setExpanded((value) => { const next = new Set(value); if (next.has(group.id)) next.delete(group.id); else next.add(group.id); return next; })}>{expanded.has(group.id) ? i18n._({ id: "ui.Collapse", message: "Collapse" }) : i18n._({ id: "ui.Expand", message: "Expand" })} {collapse.label(collapsed.length)}</button> : null}
                {maxPerDay && visibleItems.length > maxPerDay && !expanded.has(`more-${group.id}`) ? <button type="button" className="w-full py-2 text-left text-sm" aria-expanded={expanded.has(`more-${group.id}`)} onClick={() => setExpanded((value) => new Set(value).add(`more-${group.id}`))}>{i18n._({ id: "ui.Show more", message: "Show more" })}</button> : null}
              </section>
            );})}
          </div>
        </div>
      )}
    </section>
  );
}
