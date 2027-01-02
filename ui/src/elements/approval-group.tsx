"use client";

import { i18n } from "@/kit/i18n";
import { useEffect, useState, type ComponentProps } from "react";
import { cn } from "cn";
import { ApprovalCard, ReadEnd, approvalContentKey, needsReading, type ApprovalChange, type ApprovalDecision, type ApprovalScope, type ApprovalStatusLabels } from "./approval-card";
import { attentionPaper, inkButton } from "./surfaces";
import { hasLookalikes } from "./lookalikes";

export type ApprovalGroupItem = {
  id: string;
  title: string;
  subtitle: string;
  detail?: string | undefined;
  reason?: string | undefined;
  change?: ApprovalChange | undefined;
  scopes?: readonly ApprovalScope[] | undefined;
  icon?: ComponentProps<typeof ApprovalCard>["icon"];
  statusLabels?: ApprovalStatusLabels | undefined;
  /** The app's own rule says this one cannot be allowed: no Allow on its row, and Allow all leaves it out. */
  blocked?: boolean | undefined;
  /** Overrides the group's `markLookalikes` for this row (a blocked text may already be written out as codes). */
  markLookalikes?: boolean | undefined;
};

/** True when a request carries hidden or look-alike characters anywhere a person would read it. */
function flagged(item: ApprovalGroupItem): boolean {
  const change = item.change;
  return hasLookalikes([item.detail ?? "", ...(change?.edits ?? []).flatMap((e) => [e.before, e.after]), ...(change?.unsaved ?? [])].join("\n"));
}

/** A blocked or part-shown request offers no Allow of its own; Allow all also leaves out anything with look-alike characters. */
const allowableAlone = (item: ApprovalGroupItem): boolean => item.blocked !== true && item.change?.complete !== false;
const inAllowAll = (item: ApprovalGroupItem): boolean => allowableAlone(item) && !flagged(item);

/** A row of the group: the card's own content without its surface, so the group reads as one card. */
const row = "max-w-none rounded-none border-0 bg-transparent p-0 shadow-none dark:bg-transparent";

/**
 * Several waiting requests as one card: yes or no for each, and Allow all for the ones that can be read in full and carry no hidden or look-alike characters.
 * Allow all answers only the requests on screen when it is pressed, and waits `armMs` again whenever the set changes.
 * Allow all also waits until the end of the list was on screen, and leaves out a request that is cut or scrolled and not yet read to its end.
 * Keys are never bound here: one key press must not answer several requests.
 */
export function ApprovalGroup({
  items,
  onDecide,
  onAllowAll,
  onInstead,
  armMs = 0,
  markLookalikes,
  className,
  ...props
}: Omit<ComponentProps<"div">, "children" | "onSelect"> & {
  items: readonly ApprovalGroupItem[];
  onDecide: (id: string, decision: ApprovalDecision, scope: ApprovalScope) => unknown;
  onAllowAll: (ids: string[]) => unknown;
  onInstead?: ((id: string, text: string) => unknown) | undefined;
  armMs?: number | undefined;
  markLookalikes?: boolean | undefined;
}) {
  const [read, setRead] = useState<Record<string, string>>({});
  const contentKey = (item: ApprovalGroupItem) => approvalContentKey(undefined, item.detail, item.change);
  const waitsForReading = (item: ApprovalGroupItem) => needsReading(item.detail, item.change) && read[item.id] !== contentKey(item);
  const candidates = items.filter(inAllowAll);
  const allowable = candidates.filter((item) => !waitsForReading(item)).map((item) => item.id);
  const armKey = items.map((item) => item.id).join("\n");
  const [armedKey, setArmedKey] = useState<string | null>(null);
  const armed = armMs <= 0 || armedKey === armKey;
  useEffect(() => {
    if (armMs <= 0) return;
    const timer = setTimeout(() => setArmedKey(armKey), armMs);
    return () => clearTimeout(timer);
  }, [armKey, armMs]);
  const [listEndSeen, setListEndSeen] = useState<string | null>(null);
  const listRead = listEndSeen === armKey;
  const [busy, setBusy] = useState(false);
  const allowAll = () => {
    const reply = onAllowAll(allowable);
    if (!(reply instanceof Promise)) return;
    setBusy(true);
    void reply.then(() => {}, () => {}).finally(() => setBusy(false));
  };

  return (
    <div data-slot="approval-group" className={cn(attentionPaper, "flex w-full flex-col gap-3 rounded-[20px] p-4", className)} {...props}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13.5px] font-medium">{i18n._({ id: "ui.{count} requests waiting", message: "{count} requests waiting", values: { count: items.length } })}</p>
        {allowable.length > 0 ? (
          <button type="button" disabled={!armed || busy || !listRead} onClick={allowAll} className={cn(inkButton, "flex h-8 items-center rounded-full px-3.5 text-xs font-medium disabled:opacity-50")}>
            {allowable.length === items.length
              ? i18n._({ id: "ui.Allow all", message: "Allow all" })
              : i18n._({ id: "ui.Allow all {count} that can be", message: "Allow all {count} that can be", values: { count: allowable.length } })}
          </button>
        ) : null}
      </div>
      {candidates.length > 0 && (!listRead || allowable.length < candidates.length) ? (
        <p data-slot="approval-group-unread" className="text-muted-foreground text-xs">
          {i18n._({ id: "ui.Allow all only covers requests you have read to the end.", message: "Allow all only covers requests you have read to the end." })}
        </p>
      ) : null}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrolling box must take the keyboard, or its end can never be read */}
      <div tabIndex={0} className="flex max-h-[50vh] flex-col divide-y divide-border overflow-y-auto">
        {items.map((item) => {
          const ok = allowableAlone(item);
          return (
            <div key={item.id} data-item={item.id} className="py-3 first:pt-0 last:pb-0">
              <ApprovalCard
                state="request"
                className={row}
                width="fill"
                title={item.title}
                subtitle={item.subtitle}
                armMs={armMs}
                markLookalikes={item.markLookalikes ?? markLookalikes}
                onRead={() => setRead((was) => (was[item.id] === contentKey(item) ? was : { ...was, [item.id]: contentKey(item) }))}
                {...(item.icon ? { icon: item.icon } : {})}
                {...(item.detail !== undefined ? { detail: item.detail } : {})}
                {...(item.reason !== undefined ? { reason: item.reason } : {})}
                {...(item.statusLabels ? { statusLabels: item.statusLabels } : {})}
                {...(item.change ? { change: item.change } : {})}
                {...(ok
                  ? { scopes: item.scopes, onDecide: (decision: ApprovalDecision, scope: ApprovalScope) => onDecide(item.id, decision, scope) }
                  : { onDeny: () => { void onDecide(item.id, "deny", "once"); } })}
                {...(onInstead ? { onInstead: (words: string) => onInstead(item.id, words) } : {})}
              />
            </div>
          );
        })}
        <ReadEnd key={armKey} onSeen={() => setListEndSeen(armKey)} />
      </div>
    </div>
  );
}
