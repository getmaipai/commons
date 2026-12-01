// FIT-SOLVER-05. The memory bars: one rounded stacked bar per memory device (each graphics card, system memory), one coloured slice for each
// switched-on feature placed there, a hatched slice for the room held for features that only run when asked, and what is left. The legend
// names each feature's model and size and ends with "N GB free". A hover on a slice gives the split into model file, context and buffers.
// Draws only what `POST /stack/v1/fit-solver/preview` returned (shape: `@maipai/spec` stack-fit-solver); it works nothing out itself.
import { useState } from "react";
import { i18n } from "@/kit/i18n";
import { cn } from "@/kit/utils";
import type { StackFitView } from "./StackClient";
import { Pill } from "./StackParts";
import { stackRoleColor } from "./stackMemory";
import { gb } from "./stackWords";

type Plan = StackFitView["full"];
type Device = Plan["devices"][number];
type Segment = Device["segments"][number];

/** The Stack's role behind each feature, so a feature keeps the colour it has on the "memory in use" bar. */
const FEATURE_ROLE: Record<string, string> = { voice: "tts", embeddings: "embed", pictures: "image" };
const colourOf = (feature: string): string => stackRoleColor(FEATURE_ROLE[feature] ?? feature);
const HATCH = "repeating-linear-gradient(45deg, var(--muted-foreground) 0 3px, transparent 3px 7px)";

function kindWord(kind: Device["kind"]): string {
  if (kind === "external") return i18n._({ id: "ui.Plugged in", message: "Plugged in" });
  if (kind === "cpu") return i18n._({ id: "ui.Shared with the computer", message: "Shared with the computer" });
  return i18n._({ id: "ui.Built in", message: "Built in" });
}

/** The hover text: the model, then the split of its memory (file, context and buffers), then whether the size was measured or estimated. */
function tip(segment: Segment, name: string): string {
  const split = segment.weights_bytes !== null && segment.weights_bytes < segment.bytes
    ? i18n._({ id: "ui.{file} model, {rest} context and working space", message: "{file} model, {rest} context and working space", values: { file: gb(segment.weights_bytes), rest: gb(segment.bytes - segment.weights_bytes) } })
    : "";
  const basis = segment.measured ? i18n._({ id: "ui.measured", message: "measured" }) : i18n._({ id: "ui.estimated", message: "estimated" });
  return [`${name}: ${segment.label}, ${gb(segment.bytes)} (${basis})`, split].filter(Boolean).join(". ");
}

function DeviceLegend({ device, featureLabel }: { device: Device; featureLabel: (id: string) => string }) {
  const free = Math.max(0, device.free_bytes);
  return (
    <li className="flex min-w-0 flex-col gap-1.5" data-testid={`fit-legend-${device.id}`}>
      <span className="text-sm font-medium">{device.name}</span>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label={i18n._({ id: "ui.Where memory is going", message: "Where memory is going" })}>
        {device.segments.map((s) => (
          <li key={`${s.feature}:${s.label}`} className="flex min-w-0 items-center gap-1.5" title={tip(s, featureLabel(s.feature))}>
            <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={s.state === "onDemand" ? { backgroundImage: HATCH } : { background: colourOf(s.feature) }} />
            <span className="min-w-0 break-words">{featureLabel(s.feature)}</span>
            <span className="tabular-nums text-muted-foreground">{gb(s.bytes)}</span>
          </li>
        ))}
        <li className="flex items-center gap-1.5 tabular-nums text-muted-foreground"><span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-muted" />{i18n._({ id: "ui.{free} free", message: "{free} free", values: { free: gb(free) } })}</li>
      </ul>
    </li>
  );
}

function DeviceBar({ device, featureLabel }: { device: Device; featureLabel: (id: string) => string }) {
  const pct = (bytes: number): number => (device.usable_bytes > 0 ? Math.min(100, (bytes / device.usable_bytes) * 100) : 0);
  const free = Math.max(0, device.free_bytes);
  const onDemand = device.segments.filter((s) => s.state === "onDemand");
  const split = device.segments.map((s) => `${featureLabel(s.feature)} ${gb(s.bytes)}`).join(", ");
  return (
    <li className="flex min-w-0 flex-col gap-2" data-testid={`fit-device-${device.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
        <span className="flex min-w-0 items-center gap-2"><span className="min-w-0 break-words font-medium">{device.name}</span><Pill tone="muted">{kindWord(device.kind)}</Pill></span>
        <span className="tabular-nums text-muted-foreground" data-testid={`fit-free-${device.id}`}>{i18n._({ id: "ui.{free} free of {total}", message: "{free} free of {total}", values: { free: gb(free), total: gb(device.usable_bytes) } })}</span>
      </div>
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted" role="img" aria-label={`${device.name}: ${split || i18n._({ id: "ui.Nothing placed here.", message: "Nothing placed here." })}`}>
        {device.segments.filter((s) => s.state === "resident").map((s) => (
          <div key={`${s.feature}:${s.label}`} className="h-full min-w-0 border-e border-card transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${pct(s.bytes)}%`, background: colourOf(s.feature) }} title={tip(s, featureLabel(s.feature))} data-testid={`fit-segment-${s.feature}`} />
        ))}
        {device.reserve_bytes > 0 && (
          <div className="h-full min-w-0 transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${pct(device.reserve_bytes)}%`, backgroundImage: HATCH }} data-testid="fit-reserve"
            title={i18n._({ id: "ui.Room kept free for {features}, which only run when asked ({size})", message: "Room kept free for {features}, which only run when asked ({size})", values: { features: onDemand.map((s) => featureLabel(s.feature)).join(", "), size: gb(device.reserve_bytes) } })} />
        )}
      </div>
    </li>
  );
}

/** One bar for everything: the memory in use across all places, then what is left. The detail per card sits behind the disclosure. */
function TotalBar({ plan, featureLabel }: { plan: Plan; featureLabel: (id: string) => string }) {
  const total = plan.totals.usable_bytes;
  const pct = (bytes: number): number => (total > 0 ? Math.min(100, (bytes / total) * 100) : 0);
  const segments = plan.devices.flatMap((d) => d.segments.filter((x) => x.state === "resident"));
  const reserve = plan.devices.reduce((sum, d) => sum + Math.max(0, d.reserve_bytes), 0);
  return (
    <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted" role="img" aria-label={segments.map((x) => `${featureLabel(x.feature)} ${gb(x.bytes)}`).join(", ")}>
      {segments.map((x) => <div key={`${x.feature}:${x.label}`} className="h-full min-w-0 border-e border-card" style={{ width: `${pct(x.bytes)}%`, background: colourOf(x.feature) }} title={tip(x, featureLabel(x.feature))} />)}
      {reserve > 0 && <div className="h-full min-w-0" style={{ width: `${pct(reserve)}%`, backgroundImage: HATCH }} />}
    </div>
  );
}

/** Where each feature runs, as words, read-only. A choice the person made carries "Set by you"; "Change" opens that feature's Location tab. */
function WhereItRuns({ fit, plan, featureLabel, onChange }: { fit: StackFitView; plan: Plan; featureLabel: (id: string) => string; onChange?: (feature: string) => void }) {
  const rows = (fit.run_on ?? []).filter((row) => fit.features.includes(row.feature));
  if (rows.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1 text-sm" aria-label={i18n._({ id: "ui.Where each feature runs", message: "Where each feature runs" })} data-testid="fit-where">
      {rows.map((row) => {
        const placement = plan.placements.find((p) => p.feature === row.feature);
        const device = placement ? plan.devices.find((d) => d.id === placement.device_id) : undefined;
        return (
          <li key={row.feature} className="flex flex-wrap items-center gap-x-2" data-testid={`fit-where-${row.feature}`}>
            <span className="font-medium">{featureLabel(row.feature)}</span>
            <span className="text-muted-foreground">{device ? i18n._({ id: "ui.runs on {device}", message: "runs on {device}", values: { device: device.name } }) : i18n._({ id: "ui.is not running", message: "is not running" })}</span>
            {row.value !== "auto" && <Pill tone="muted">{i18n._({ id: "ui.Set by you", message: "Set by you" })}</Pill>}
            {onChange && <button type="button" onClick={() => onChange(row.feature)} aria-label={i18n._({ id: "ui.Change where {feature} runs", message: "Change where {feature} runs", values: { feature: featureLabel(row.feature) } })} className="min-h-9 rounded-md px-1 text-xs text-muted-foreground underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">{i18n._({ id: "ui.Change", message: "Change" })}</button>}
            {row.unmet && <span className="basis-full text-muted-foreground" data-testid={`fit-where-unmet-${row.feature}`}>{row.unmet.reason}</span>}
          </li>
        );
      })}
    </ul>
  );
}

export function StackFitAllocation({ fit, featureLabel, className, onChangeRunOn }: { fit: StackFitView; featureLabel: (id: string) => string; className?: string; onChangeRunOn?: (feature: string) => void }) {
  const [unplugged, setUnplugged] = useState(false);
  const hasExternal = fit.devices_seen.some((d) => d.volatile);
  const plan: Plan = unplugged && hasExternal ? fit.guaranteed : fit.full;
  const cards = plan.devices.filter((d) => d.kind !== "cpu");
  const totals = plan.totals;
  const stops = unplugged ? fit.guaranteed.unavailable : [];
  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)} data-testid="fit-allocation">
      <p className="text-sm text-muted-foreground" data-testid="fit-totals">
        {i18n._({ id: "ui.{free} free of {total} across {count, plural, one {# place} other {# places}}.", message: "{free} free of {total} across {count, plural, one {# place} other {# places}}.", values: { free: gb(Math.max(0, totals.free_bytes)), total: gb(totals.usable_bytes), count: plan.devices.length } })}
      </p>
      <TotalBar plan={plan} featureLabel={featureLabel} />
      {stops.length > 0 && <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.Stops while unplugged: {features}.", message: "Stops while unplugged: {features}.", values: { features: stops.map((u) => featureLabel(u.feature)).join(", ") } })}</p>}
      {plan.shortfalls.length > 0 && <p role="alert" className="text-sm text-destructive">{plan.shortfalls.map((s) => s.reason).join(" ")}</p>}
      {fit.reasons.length > 0 && !unplugged && <ul className="flex flex-col gap-0.5 text-sm" data-testid="fit-reasons">{fit.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>}
      <details className="group rounded-lg" data-testid="fit-details">
        <summary className="min-h-9 w-fit cursor-pointer list-none rounded-md px-2 py-1.5 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
          {i18n._({ id: "ui.Details", message: "Details" })}
        </summary>
        <div className="flex flex-col gap-4 pt-2">
          <WhereItRuns fit={fit} plan={plan} featureLabel={featureLabel} onChange={onChangeRunOn} />
          <ul className="flex min-w-0 flex-col gap-4">{plan.devices.map((d) => <DeviceBar key={d.id} device={d} featureLabel={featureLabel} />)}</ul>
          <ul className="flex min-w-0 flex-col gap-3">{plan.devices.map((d) => <DeviceLegend key={d.id} device={d} featureLabel={featureLabel} />)}</ul>
          {cards.length > 1 && <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.Memory is not shared between cards: each model sits on one card.", message: "Memory is not shared between cards: each model sits on one card." })}</p>}
        </div>
      </details>
      {hasExternal && (
        <button type="button" aria-pressed={unplugged} onClick={() => setUnplugged((on) => !on)} className="min-h-9 w-fit rounded-md px-2 text-xs text-muted-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
          {unplugged ? i18n._({ id: "ui.Show it with everything plugged in", message: "Show it with everything plugged in" }) : i18n._({ id: "ui.See what stays if the external cards are unplugged", message: "See what stays if the external cards are unplugged" })}
        </button>
      )}
    </div>
  );
}
