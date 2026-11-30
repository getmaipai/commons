// FIT-SOLVER-05. The memory picture behind the recommended setup: one bar per device (each card and system memory), the models placed on it,
// the block held for on-demand features (hatched), and what is free. A toggle shows what survives when the external cards are unplugged.
// Draws only what `POST /stack/v1/fit-solver/preview` returned (shape: `@maipai/spec` stack-fit-solver); it works nothing out itself.
import { useState } from "react";
import { i18n } from "@/kit/i18n";
import type { StackFitView } from "./StackClient";
import { Pill } from "./StackParts";
import { gb } from "./stackWords";

type Plan = StackFitView["full"];
type Device = Plan["devices"][number];

const COLOURS = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-primary"];
const colour = (index: number): string => COLOURS[index % COLOURS.length]!;
const HATCH = "bg-[repeating-linear-gradient(45deg,var(--muted-foreground)_0_4px,transparent_4px_8px)]";

function kindWord(kind: Device["kind"]): string {
  if (kind === "external") return i18n._({ id: "ui.External", message: "External" });
  if (kind === "cpu") return i18n._({ id: "ui.System memory", message: "System memory" });
  return i18n._({ id: "ui.Inside the computer", message: "Inside the computer" });
}

function DeviceBar({ device, featureLabel }: { device: Device; featureLabel: (id: string) => string }) {
  const used = device.segments.filter((s) => s.state === "resident").reduce((sum, s) => sum + s.bytes, 0);
  const onDemand = device.segments.filter((s) => s.state === "onDemand");
  const pct = (bytes: number): number => (device.usable_bytes > 0 ? Math.min(100, (bytes / device.usable_bytes) * 100) : 0);
  const summary = i18n._({ id: "ui.{used} of {total} used", message: "{used} of {total} used", values: { used: gb(used + device.reserve_bytes), total: gb(device.usable_bytes) } });
  return (
    <li className="flex flex-col gap-1.5 rounded-xl px-3 py-2 ring-1 ring-inset ring-border" data-testid={`fit-device-${device.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="min-w-0 break-words font-medium">{device.name}</span>
        <span className="flex items-center gap-2"><Pill>{kindWord(device.kind)}</Pill><span className="text-muted-foreground">{summary}</span></span>
      </div>
      <div className="flex h-4 w-full overflow-hidden rounded-full bg-muted" role="img" aria-label={`${device.name}: ${summary}`}>
        {device.segments.filter((s) => s.state === "resident").map((s, index) => (
          <div key={`${s.feature}:${s.label}`} className={colour(index)} style={{ width: `${pct(s.bytes)}%` }} title={`${featureLabel(s.feature)}: ${s.label}, ${gb(s.bytes)}`} />
        ))}
        {device.reserve_bytes > 0 && <div className={HATCH} style={{ width: `${pct(device.reserve_bytes)}%` }} title={i18n._({ id: "ui.Held for {features} while it runs, {size}", message: "Held for {features} while it runs, {size}", values: { features: onDemand.map((s) => featureLabel(s.feature)).join(", "), size: gb(device.reserve_bytes) } })} />}
      </div>
      <ul className="flex flex-col gap-0.5 text-xs text-muted-foreground">
        {device.segments.map((s) => <li key={`${s.feature}:${s.label}`}>{featureLabel(s.feature)}: {s.label}, {gb(s.bytes)}{s.state === "onDemand" ? ` (${i18n._({ id: "ui.when it runs", message: "when it runs" })})` : ""}</li>)}
        {device.segments.length === 0 && <li>{i18n._({ id: "ui.Nothing placed here.", message: "Nothing placed here." })}</li>}
      </ul>
    </li>
  );
}

export function StackFitAllocation({ fit, featureLabel }: { fit: StackFitView; featureLabel: (id: string) => string }) {
  const [unplugged, setUnplugged] = useState(false);
  const hasExternal = fit.devices_seen.some((d) => d.volatile);
  const plan: Plan = unplugged ? fit.guaranteed : fit.full;
  const cards = plan.devices.filter((d) => d.kind !== "cpu");
  const internal = plan.devices.filter((d) => d.kind === "internal");
  const others = plan.devices.filter((d) => d.kind !== "internal");
  const totals = plan.totals;
  return (
    <section aria-labelledby="rec-memory" className="flex flex-col gap-2" data-testid="fit-allocation">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="rec-memory" className="text-base font-semibold">{i18n._({ id: "ui.Memory", message: "Memory" })}</h3>
        {hasExternal && (
          <div className="flex gap-1" role="group" aria-label={i18n._({ id: "ui.Which cards are plugged in", message: "Which cards are plugged in" })}>
            <button type="button" aria-pressed={!unplugged} onClick={() => setUnplugged(false)} className="min-h-9 rounded-md px-3 text-sm ring-1 ring-inset ring-border aria-pressed:bg-muted aria-pressed:font-medium">{i18n._({ id: "ui.With everything plugged in", message: "With everything plugged in" })}</button>
            <button type="button" aria-pressed={unplugged} onClick={() => setUnplugged(true)} className="min-h-9 rounded-md px-3 text-sm ring-1 ring-inset ring-border aria-pressed:bg-muted aria-pressed:font-medium">{i18n._({ id: "ui.If the external cards are removed", message: "If the external cards are removed" })}</button>
          </div>
        )}
      </div>
      <p className="text-sm text-muted-foreground" data-testid="fit-totals">
        {i18n._({ id: "ui.{used} used, {reserved} held for on-demand features, {free} free, across {count, plural, one {# device} other {# devices}}.", message: "{used} used, {reserved} held for on-demand features, {free} free, across {count, plural, one {# device} other {# devices}}.", values: { used: gb(totals.used_bytes), reserved: gb(totals.reserved_bytes), free: gb(Math.max(0, totals.free_bytes)), count: plan.devices.length } })}
        {cards.length > 1 ? ` ${i18n._({ id: "ui.Memory is not shared across cards: a model sits on one card.", message: "Memory is not shared across cards: a model sits on one card." })}` : ""}
      </p>
      {unplugged && fit.guaranteed.unavailable.length > 0 && <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.Stops while unplugged: {features}.", message: "Stops while unplugged: {features}.", values: { features: fit.guaranteed.unavailable.map((u) => featureLabel(u.feature)).join(", ") } })}</p>}
      {internal.length > 1 && (
        <div className="rounded-2xl p-1 ring-1 ring-inset ring-border" data-testid="fit-joined"><ul className="flex flex-col gap-1.5">{internal.map((d) => <DeviceBar key={d.id} device={d} featureLabel={featureLabel} />)}</ul></div>
      )}
      <ul className="flex flex-col gap-1.5">
        {(internal.length > 1 ? others : plan.devices).map((d) => <DeviceBar key={d.id} device={d} featureLabel={featureLabel} />)}
      </ul>
      {plan.shortfalls.length > 0 && <p className="text-sm text-destructive">{plan.shortfalls.map((s) => s.reason).join(" ")}</p>}
      {fit.reasons.length > 0 && !unplugged && <ul className="flex flex-col gap-0.5 text-sm text-muted-foreground">{fit.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>}
    </section>
  );
}
