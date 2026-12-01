// ACTIVITY-01. The Activity screen (spec screen `activity`): what the Stack is making now, what waits and why, which engines hold memory, how the
// computer is doing, and what finished lately. It copies StackDownloadsPage (one client, kit primitives, read now and on every event). The Stack
// composes the whole answer (`GET /stack/v1/activity`); this page only draws it. The Stack admin and Home mount this same page.
// Layout: a summary strip, then Running and Waiting beside This computer, then Finished lately (latest five, the rest on request).
import { useState } from "react";
import type { ReactNode } from "react";
import type { StackActivity, StackActivityEngine, StackActivityItem } from "@maipai/spec/stack/ts/stack-activity";
import { Button } from "@/kit/ui/button";
import { Card } from "@/kit/ui/card";
import { Progress } from "@/kit/ui/progress";
import { StatusIndicator } from "@/kit/ui/status";
import { formatBytes } from "@/kit/format";
import { i18n } from "@/kit/i18n";
import { cn } from "@/kit/utils";
import type { StackClient } from "./StackClient";
import { Pill } from "./StackParts";
import { activityHeadline, durationText, engineStateWord, itemTitle, outcomeText, roleLabel, sourceText } from "./activityWords";
import { useStackActivity } from "./useStackActivity";
import type { StackActivityState } from "./useStackActivity";

const RECENT_SHOWN = 5;

/** The engine that holds the memory for a job: the one tied to the job, else the one that serves the job's model. */
const engineFor = (a: StackActivity, item: StackActivityItem): StackActivityEngine | undefined =>
  a.engines.find((e) => e.job_id === item.id) ?? (item.model ? a.engines.find((e) => e.id === item.model) : undefined);

function Controls({ item, state, readOnly }: { item: StackActivityItem; state: StackActivityState; readOnly: boolean }) {
  if (readOnly) return null;
  const busy = state.busy.has(item.id);
  const paused = item.state === "paused";
  return (
    <span className="flex shrink-0 gap-2">
      {item.can_pause && (paused
        ? <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => { void state.act("resume", item.id); }} aria-label={i18n._({ id: "ui.Resume {name}", message: "Resume {name}", values: { name: itemTitle(item) } })}>{i18n._({ id: "ui.Resume", message: "Resume" })}</Button>
        : <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => { void state.act("pause", item.id); }} aria-label={i18n._({ id: "ui.Pause {name}", message: "Pause {name}", values: { name: itemTitle(item) } })}>{i18n._({ id: "ui.Pause", message: "Pause" })}</Button>)}
      {item.can_cancel && <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => { void state.act("cancel", item.id); }} aria-label={i18n._({ id: "ui.Stop {name}", message: "Stop {name}", values: { name: itemTitle(item) } })}>{i18n._({ id: "ui.Stop", message: "Stop" })}</Button>}
    </span>
  );
}

function StatePills({ item }: { item: StackActivityItem }) {
  return (
    <>
      {item.state === "paused" && <Pill tone="warn">{i18n._({ id: "ui.Paused", message: "Paused" })}</Pill>}
      {item.state === "stalled" && <Pill tone="warn">{i18n._({ id: "ui.Trying again", message: "Trying again" })}</Pill>}
      {item.state === "waiting_for_you" && <Pill tone="warn">{i18n._({ id: "ui.Needs you", message: "Needs you" })}</Pill>}
      {item.state === "failed" && <Pill tone="bad">{i18n._({ id: "ui.Failed", message: "Failed" })}</Pill>}
    </>
  );
}

/** What one job costs the computer: the memory its engine holds and that as a share of the AI budget. Silent where the Stack names no engine. */
function Cost({ a, item }: { a: StackActivity; item: StackActivityItem }) {
  const e = engineFor(a, item);
  if (!e || e.bytes <= 0) return null;
  const budget = a.computer.memory.budget_bytes;
  const share = budget > 0 ? Math.round((e.bytes / budget) * 100) : null;
  return (
    <span className="text-muted-foreground" data-testid={`activity-cost-${item.id}`}>
      {share === null
        ? i18n._({ id: "ui.Uses {size} of memory", message: "Uses {size} of memory", values: { size: formatBytes(e.bytes) } })
        : i18n._({ id: "ui.Uses {size} of memory ({share}% of the AI budget)", message: "Uses {size} of memory ({share}% of the AI budget)", values: { size: formatBytes(e.bytes), share } })}
    </span>
  );
}

function RunningCard({ a, item, state, readOnly }: { a: StackActivity; item: StackActivityItem; state: StackActivityState; readOnly: boolean }) {
  return (
    <li>
      <Card className="gap-3 p-4" data-testid={`activity-${item.id}`}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold leading-tight break-words">{itemTitle(item)}</p>
            {item.source && <p className="text-xs text-muted-foreground" data-testid={`activity-source-${item.id}`}>{sourceText(item)}</p>}
            {item.model && <p className="truncate text-xs text-muted-foreground" title={item.model}>{item.model}</p>}
          </div>
          <div className="flex items-center gap-2"><StatePills item={item} /><Controls item={item} state={state} readOnly={readOnly} /></div>
        </div>
        {item.percent !== null && (
          <div className="flex items-end justify-between gap-3">
            <span className="text-3xl font-semibold tabular-nums leading-none">{`${item.percent}%`}</span>
            {item.eta_s !== null && <span className="text-sm font-medium">{i18n._({ id: "ui.{time} left", message: "{time} left", values: { time: durationText(item.eta_s) } })}</span>}
          </div>
        )}
        {item.percent !== null && <Progress className="h-2.5" value={item.percent} aria-label={i18n._({ id: "ui.{name} is {percent}% done", message: "{name} is {percent}% done", values: { name: itemTitle(item), percent: item.percent } })} />}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {item.elapsed_s !== null && <span>{i18n._({ id: "ui.{time} so far", message: "{time} so far", values: { time: durationText(item.elapsed_s) } })}</span>}
          <Cost a={a} item={item} />
        </div>
      </Card>
    </li>
  );
}

function WaitingList({ items, state, readOnly }: { items: readonly StackActivityItem[]; state: StackActivityState; readOnly: boolean }) {
  return (
    <ol className="flex flex-col divide-y rounded-xl border bg-card">
      {items.map((item, i) => (
        <li key={item.id} className="flex items-start gap-3 p-3" data-testid={`activity-${item.id}`}>
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold tabular-nums">{item.position ?? i + 1}<span className="sr-only">{`#${item.position ?? i + 1}`}</span></span>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 font-medium break-words">{itemTitle(item)}<StatePills item={item} /></p>
            {item.source && <p className="text-xs text-muted-foreground" data-testid={`activity-source-${item.id}`}>{sourceText(item)}</p>}
            {item.waiting_reason && <p className="text-sm text-muted-foreground break-words">{item.waiting_reason}</p>}
          </div>
          <Controls item={item} state={state} readOnly={readOnly} />
        </li>
      ))}
    </ol>
  );
}

const barTone = (pct: number): string => (pct >= 90 ? "var(--status-error)" : pct >= 75 ? "var(--status-warning)" : "var(--primary)");

/** A thin bar whose fill is a share of something; tokens only. */
function Meter({ pct, label, tone }: { pct: number; label: string; tone?: string }) {
  const p = Math.max(0, Math.min(100, pct));
  return (
    <div role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p} aria-label={label} className="h-2 w-full overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full" style={{ width: `${p}%`, background: tone ?? barTone(p) }} />
    </div>
  );
}

function Tile({ label, children, detail, testid }: { label: string; children: ReactNode; detail?: ReactNode; testid?: string }) {
  return (
    <Card className="gap-1 p-3" data-testid={testid}>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="text-2xl font-semibold leading-tight tabular-nums">{children}</div>
      {detail && <div className="text-xs text-muted-foreground">{detail}</div>}
    </Card>
  );
}

function SummaryStrip({ a }: { a: StackActivity }) {
  const m = a.computer.memory;
  const used = Math.max(0, m.total_bytes - m.free_bytes);
  const pct = m.total_bytes > 0 ? Math.round((used / m.total_bytes) * 100) : 0;
  const healthWord = a.health === "ok" ? i18n._({ id: "ui.All good", message: "All good" }) : a.health === "updating" ? i18n._({ id: "ui.Updating", message: "Updating" }) : a.health === "degraded" ? i18n._({ id: "ui.Needs a look", message: "Needs a look" }) : i18n._({ id: "ui.Not working", message: "Not working" });
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="activity-summary">
      <Tile label={i18n._({ id: "ui.Running", message: "Running" })} testid="activity-tile-running">{a.running.length}</Tile>
      <Tile label={i18n._({ id: "ui.Waiting", message: "Waiting" })} testid="activity-tile-waiting">{a.queued.length}</Tile>
      <Tile label={i18n._({ id: "ui.Memory used", message: "Memory used" })} testid="activity-tile-memory" detail={i18n._({ id: "ui.{used} of {total}", message: "{used} of {total}", values: { used: formatBytes(used), total: formatBytes(m.total_bytes) } })}>
        <span>{`${pct}%`}</span>
        <div className="mt-1"><Meter pct={pct} label={i18n._({ id: "ui.Memory used", message: "Memory used" })} /></div>
      </Tile>
      <Tile label={i18n._({ id: "ui.Health", message: "Health" })} testid="activity-tile-health" detail={a.computer.hottest_c !== null ? i18n._({ id: "ui.Hottest part {temp}°C", message: "Hottest part {temp}°C", values: { temp: Math.round(a.computer.hottest_c) } }) : undefined}>
        <span className="inline-flex items-center gap-2 text-lg"><StatusIndicator status={a.health === "ok" ? "online" : a.health === "down" ? "offline" : "degraded"} ping={false} />{healthWord}</span>
      </Tile>
    </div>
  );
}

function Computer({ a }: { a: StackActivity }) {
  const m = a.computer.memory;
  const pressure = m.pressure;
  const held = a.engines.reduce((s, e) => s + e.bytes, 0);
  const budgetPct = m.budget_bytes > 0 ? Math.round((held / m.budget_bytes) * 100) : null;
  const engines = [...a.engines].sort((x, y) => y.bytes - x.bytes);
  const biggest = engines[0]?.bytes ?? 0;
  return (
    <Card className="gap-4 p-4" data-testid="activity-computer">
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className="inline-flex items-center gap-2 font-medium"><StatusIndicator status={pressure === "normal" ? "online" : pressure === "warn" ? "degraded" : "offline"} ping={false} />{pressure === "normal" ? i18n._({ id: "ui.Memory is fine", message: "Memory is fine" }) : pressure === "warn" ? i18n._({ id: "ui.Memory is getting tight", message: "Memory is getting tight" }) : i18n._({ id: "ui.Memory is very low", message: "Memory is very low" })}</span>
        <span className="text-muted-foreground">{i18n._({ id: "ui.{free} free of {total}", message: "{free} free of {total}", values: { free: formatBytes(m.free_bytes), total: formatBytes(m.total_bytes) } })}</span>
      </p>
      {budgetPct !== null && (
        <div className="flex flex-col gap-1" data-testid="activity-budget">
          <div className="flex justify-between gap-2 text-sm"><span>{i18n._({ id: "ui.AI budget", message: "AI budget" })}</span><span className="tabular-nums text-muted-foreground">{i18n._({ id: "ui.{used} of {budget}", message: "{used} of {budget}", values: { used: formatBytes(held), budget: formatBytes(m.budget_bytes) } })}</span></div>
          <Meter pct={budgetPct} label={i18n._({ id: "ui.AI budget in use", message: "AI budget in use" })} />
        </div>
      )}
      {engines.length > 0 && (
        <ul className="flex flex-col gap-3" aria-label={i18n._({ id: "ui.Engines in memory", message: "Engines in memory" })}>
          {engines.map((e) => (
            <li key={e.id} className="flex flex-col gap-1" data-testid={`activity-engine-${e.id}`}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="min-w-0 font-medium" title={e.id}>{e.role ? roleLabel(e.role) : e.id}</span>
                <span className={cn("shrink-0 text-xs", e.state === "crashed" ? "text-[color:var(--status-error)]" : "text-muted-foreground")}>{`${engineStateWord(e.state)}${e.bytes > 0 ? `, ${formatBytes(e.bytes)}` : ""}`}</span>
              </div>
              {e.bytes > 0 && <Meter pct={biggest > 0 ? (e.bytes / biggest) * 100 : 0} label={i18n._({ id: "ui.{name} memory", message: "{name} memory", values: { name: e.role ? roleLabel(e.role) : e.id } })} tone="var(--primary)" />}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Recent({ items }: { items: readonly StackActivityItem[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, RECENT_SHOWN);
  const counts = new Map<string, number>();
  for (const i of items) counts.set(i.label, (counts.get(i.label) ?? 0) + 1);
  const failed = items.filter((i) => i.state === "failed").length;
  return (
    <section aria-labelledby="activity-recent-title" className="flex flex-col gap-2" data-testid="activity-section-recent">
      <h3 id="activity-recent-title" className="text-base font-semibold">{i18n._({ id: "ui.Finished lately", message: "Finished lately" })}</h3>
      <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground" data-testid="activity-recent-counts">
        {[...counts].map(([label, n]) => <Pill key={label}>{`${label} ×${n}`}</Pill>)}
        {failed > 0 && <Pill tone="bad">{i18n._({ id: "ui.{count, plural, one {# failed} other {# failed}}", message: "{count, plural, one {# failed} other {# failed}}", values: { count: failed } })}</Pill>}
      </p>
      <ul className="flex flex-col divide-y rounded-xl border bg-card">
        {shown.map((item) => {
          const bad = item.state === "failed";
          return (
            <li key={item.id} data-testid={`activity-${item.id}`} className={cn("flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 px-3 py-2 text-sm", bad && "bg-[color-mix(in_oklab,var(--status-error)_10%,transparent)]")}>
              <span className="flex flex-wrap items-center gap-2 font-medium">{itemTitle(item)}{bad && <Pill tone="bad">{i18n._({ id: "ui.Failed", message: "Failed" })}</Pill>}{item.source && <span className="text-xs font-normal text-muted-foreground" data-testid={`activity-source-${item.id}`}>{sourceText(item)}</span>}</span>
              {item.outcome && <span className={cn("min-w-0 break-words", bad ? "text-[color:var(--status-error)]" : "text-muted-foreground")}>{outcomeText(item.outcome)}</span>}
            </li>
          );
        })}
      </ul>
      {items.length > RECENT_SHOWN && (
        <Button type="button" size="sm" variant="ghost" className="self-start" onClick={() => setAll((v) => !v)}>
          {all ? i18n._({ id: "ui.Show fewer", message: "Show fewer" }) : i18n._({ id: "ui.Show {count} more", message: "Show {count} more", values: { count: items.length - RECENT_SHOWN } })}
        </Button>
      )}
    </section>
  );
}

function Heading({ id, children }: { id: string; children: ReactNode }) {
  return <h3 id={id} className="text-base font-semibold">{children}</h3>;
}

/** The Activity screen. `onOpenScreen("health")` is how the host opens the Health screen; `readOnly` is a sentence from the host when this person may look but not pause or stop. */
export function StackActivityPage({ client, pollMs, className, readOnly, onOpenScreen }: { client: StackClient; pollMs?: number; className?: string; readOnly?: string; onOpenScreen?: (id: string) => void }) {
  const state = useStackActivity(client, pollMs);
  if (!client.activity) return null;
  const a = state.data;
  const ro = !!readOnly;
  return (
    <div className={className ?? "flex flex-col gap-5"} data-testid="stack-activity-page">
      <p className="text-muted-foreground" role="status" data-testid="activity-headline">{a ? activityHeadline(a) : i18n._({ id: "ui.Reading what the Stack is doing", message: "Reading what the Stack is doing" })}</p>
      {readOnly && <p className="text-sm text-muted-foreground">{readOnly}</p>}
      {state.error && <p role="alert" className="text-sm text-[color:var(--status-error)]">{state.error}</p>}
      {a && (
        <>
          <SummaryStrip a={a} />
          {a.needs_attention > 0 && (
            <p className="flex flex-wrap items-center gap-2 rounded-xl px-3 py-2 text-sm ring-1 ring-inset bg-[color-mix(in_oklab,var(--status-warning)_12%,transparent)] ring-[color:color-mix(in_oklab,var(--status-warning)_36%,transparent)]" data-testid="activity-needs">
              <span>{i18n._({ id: "ui.{count, plural, one {# thing needs you.} other {# things need you.}}", message: "{count, plural, one {# thing needs you.} other {# things need you.}}", values: { count: a.needs_attention } })}</span>
              {onOpenScreen && <Button type="button" size="sm" variant="link" onClick={() => onOpenScreen("health")}>{i18n._({ id: "ui.Open Health", message: "Open Health" })}</Button>}
            </p>
          )}
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-5">
              <section aria-labelledby="activity-running-title" className="flex flex-col gap-2" data-testid="activity-section-running">
                <Heading id="activity-running-title">{i18n._({ id: "ui.Running now", message: "Running now" })}</Heading>
                {a.running.length === 0
                  ? <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.Nothing is running right now.", message: "Nothing is running right now." })}</p>
                  : <ul className="flex flex-col gap-3">{a.running.map((item) => <RunningCard key={item.id} a={a} item={item} state={state} readOnly={ro} />)}</ul>}
              </section>
              {a.queued.length > 0 && (
                <section aria-labelledby="activity-queued-title" className="flex flex-col gap-2" data-testid="activity-section-queued">
                  <Heading id="activity-queued-title">{i18n._({ id: "ui.Waiting", message: "Waiting" })}</Heading>
                  <WaitingList items={a.queued} state={state} readOnly={ro} />
                </section>
              )}
            </div>
            <section aria-labelledby="activity-computer-title" className="flex min-w-0 flex-col gap-2" data-testid="activity-section-computer">
              <Heading id="activity-computer-title">{i18n._({ id: "ui.This computer", message: "This computer" })}</Heading>
              <Computer a={a} />
            </section>
          </div>
          {a.recent.length > 0 && <Recent items={a.recent} />}
        </>
      )}
    </div>
  );
}
