// ACTIVITY-01. The Activity screen (spec screen `activity`): what the Stack is making now, what waits and why, which engines hold memory, how the
// computer is doing, and what finished lately. It copies StackDownloadsPage (one client, kit primitives, read now and on every event). The Stack
// composes the whole answer (`GET /stack/v1/activity`); this page only draws it. The Stack admin and Home mount this same page.
import type { StackActivityItem } from "@maipai/spec/stack/ts/stack-activity";
import { Button } from "@/kit/ui/button";
import { Card } from "@/kit/ui/card";
import { Progress } from "@/kit/ui/progress";
import { StatusIndicator } from "@/kit/ui/status";
import { formatBytes } from "@/kit/format";
import { i18n } from "@/kit/i18n";
import type { StackClient } from "./StackClient";
import { Pill } from "./StackParts";
import { activityHeadline, durationText, progressText } from "./activityWords";
import { useStackActivity } from "./useStackActivity";
import type { StackActivityState } from "./useStackActivity";

function Controls({ item, state, readOnly }: { item: StackActivityItem; state: StackActivityState; readOnly: boolean }) {
  if (readOnly) return null;
  const busy = state.busy.has(item.id);
  const paused = item.state === "paused";
  return (
    <span className="flex shrink-0 gap-2">
      {item.can_pause && (paused
        ? <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => { void state.act("resume", item.id); }} aria-label={i18n._({ id: "ui.Resume {name}", message: "Resume {name}", values: { name: item.label } })}>{i18n._({ id: "ui.Resume", message: "Resume" })}</Button>
        : <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => { void state.act("pause", item.id); }} aria-label={i18n._({ id: "ui.Pause {name}", message: "Pause {name}", values: { name: item.label } })}>{i18n._({ id: "ui.Pause", message: "Pause" })}</Button>)}
      {item.can_cancel && <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => { void state.act("cancel", item.id); }} aria-label={i18n._({ id: "ui.Stop {name}", message: "Stop {name}", values: { name: item.label } })}>{i18n._({ id: "ui.Stop", message: "Stop" })}</Button>}
    </span>
  );
}

function Row({ item, state, readOnly, section }: { item: StackActivityItem; state: StackActivityState; readOnly: boolean; section: "running" | "queued" | "recent" }) {
  const title = item.model ? `${item.label} · ${item.model}` : item.label;
  return (
    <li>
      <Card className="gap-2 p-3" data-testid={`activity-${item.id}`}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <span className="min-w-0 flex-1 font-medium break-words">
            {section === "queued" && item.position !== null && <span className="mr-2 text-muted-foreground tabular-nums">{`#${item.position}`}</span>}
            {title}
          </span>
          {section !== "recent" && <Controls item={item} state={state} readOnly={readOnly} />}
        </div>
        {section === "running" && item.percent !== null && <Progress value={item.percent} aria-label={i18n._({ id: "ui.{name} is {percent}% done", message: "{name} is {percent}% done", values: { name: item.label, percent: item.percent } })} />}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          {item.state === "paused" && <Pill tone="warn">{i18n._({ id: "ui.Paused", message: "Paused" })}</Pill>}
          {item.state === "stalled" && <Pill tone="warn">{i18n._({ id: "ui.Trying again", message: "Trying again" })}</Pill>}
          {item.state === "waiting_for_you" && <Pill tone="warn">{i18n._({ id: "ui.Needs you", message: "Needs you" })}</Pill>}
          {item.state === "failed" && <Pill tone="bad">{i18n._({ id: "ui.Failed", message: "Failed" })}</Pill>}
          {section === "running" && progressText(item) && <span>{progressText(item)}</span>}
          {section === "running" && item.eta_s !== null && item.elapsed_s !== null && <span>{i18n._({ id: "ui.{time} so far", message: "{time} so far", values: { time: durationText(item.elapsed_s) } })}</span>}
        </div>
        {section === "queued" && item.waiting_reason && <p className="text-sm text-muted-foreground break-words">{item.waiting_reason}</p>}
        {section === "recent" && item.outcome && <p className="text-sm text-muted-foreground break-words">{item.outcome}</p>}
      </Card>
    </li>
  );
}

function Section({ id, title, items, state, readOnly, kind, empty }: { id: string; title: string; items: readonly StackActivityItem[]; state: StackActivityState; readOnly: boolean; kind: "running" | "queued" | "recent"; empty?: string }) {
  if (items.length === 0 && !empty) return null;
  return (
    <section aria-labelledby={`activity-${id}-title`} className="flex flex-col gap-2" data-testid={`activity-section-${id}`}>
      <h3 id={`activity-${id}-title`} className="text-base font-semibold">{title}</h3>
      {items.length === 0 ? <p className="text-sm text-muted-foreground">{empty}</p> : <ul className="flex flex-col gap-2">{items.map((item) => <Row key={item.id} item={item} state={state} readOnly={readOnly} section={kind} />)}</ul>}
    </section>
  );
}

/** The Activity screen. `onOpenScreen("health")` is how the host opens the Health screen; `readOnly` is a sentence from the host when this person may look but not pause or stop. */
export function StackActivityPage({ client, pollMs, className, readOnly, onOpenScreen }: { client: StackClient; pollMs?: number; className?: string; readOnly?: string; onOpenScreen?: (id: string) => void }) {
  const state = useStackActivity(client, pollMs);
  if (!client.activity) return null;
  const a = state.data;
  const pressure = a?.computer.memory.pressure ?? "normal";
  const ro = !!readOnly;
  return (
    <div className={className ?? "flex flex-col gap-4"} data-testid="stack-activity-page">
      <header className="flex flex-col gap-1">
        <h2 className="text-2xl font-semibold">{i18n._({ id: "ui.Activity", message: "Activity" })}</h2>
        <p className="text-muted-foreground" role="status" data-testid="activity-headline">{a ? activityHeadline(a) : i18n._({ id: "ui.Reading what the Stack is doing", message: "Reading what the Stack is doing" })}</p>
      </header>
      {readOnly && <p className="text-sm text-muted-foreground">{readOnly}</p>}
      {state.error && <p role="alert" className="text-sm text-[color:var(--status-error)]">{state.error}</p>}
      {a && (
        <>
          <Section id="running" kind="running" title={i18n._({ id: "ui.Running now", message: "Running now" })} items={a.running} state={state} readOnly={ro} empty={i18n._({ id: "ui.Nothing is running right now.", message: "Nothing is running right now." })} />
          <Section id="queued" kind="queued" title={i18n._({ id: "ui.Waiting", message: "Waiting" })} items={a.queued} state={state} readOnly={ro} />
          <section aria-labelledby="activity-computer-title" className="flex flex-col gap-2" data-testid="activity-section-computer">
            <h3 id="activity-computer-title" className="text-base font-semibold">{i18n._({ id: "ui.This computer", message: "This computer" })}</h3>
            <Card className="gap-3 p-3">
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span className="inline-flex items-center gap-2"><StatusIndicator status={pressure === "normal" ? "online" : pressure === "warn" ? "degraded" : "offline"} ping={false} />{pressure === "normal" ? i18n._({ id: "ui.Memory is fine", message: "Memory is fine" }) : pressure === "warn" ? i18n._({ id: "ui.Memory is getting tight", message: "Memory is getting tight" }) : i18n._({ id: "ui.Memory is very low", message: "Memory is very low" })}</span>
                <span className="text-muted-foreground">{i18n._({ id: "ui.{free} free of {total}", message: "{free} free of {total}", values: { free: formatBytes(a.computer.memory.free_bytes), total: formatBytes(a.computer.memory.total_bytes) } })}</span>
                {a.computer.hottest_c !== null && <span className="text-muted-foreground">{i18n._({ id: "ui.Hottest part {temp}°C", message: "Hottest part {temp}°C", values: { temp: Math.round(a.computer.hottest_c) } })}</span>}
              </p>
              {a.engines.length > 0 && (
                <ul className="flex flex-col gap-1 text-sm" aria-label={i18n._({ id: "ui.Engines in memory", message: "Engines in memory" })}>
                  {a.engines.map((e) => <li key={e.id} className="flex flex-wrap justify-between gap-2" data-testid={`activity-engine-${e.id}`}><span className="break-all">{e.role ? `${e.role} · ${e.id}` : e.id}</span><span className="text-muted-foreground">{`${e.state}${e.bytes > 0 ? `, ${formatBytes(e.bytes)}` : ""}`}</span></li>)}
                </ul>
              )}
            </Card>
          </section>
          <Section id="recent" kind="recent" title={i18n._({ id: "ui.Finished lately", message: "Finished lately" })} items={a.recent} state={state} readOnly={ro} />
          {a.needs_attention > 0 && (
            <p className="text-sm" data-testid="activity-needs">
              {i18n._({ id: "ui.{count, plural, one {# thing needs you.} other {# things need you.}}", message: "{count, plural, one {# thing needs you.} other {# things need you.}}", values: { count: a.needs_attention } })}{" "}
              {onOpenScreen && <Button type="button" size="sm" variant="link" onClick={() => onOpenScreen("health")}>{i18n._({ id: "ui.Open Health", message: "Open Health" })}</Button>}
            </p>
          )}
        </>
      )}
    </div>
  );
}
