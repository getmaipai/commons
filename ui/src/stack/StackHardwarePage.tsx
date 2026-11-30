// HW-CARE-01. This computer's hardware: what it is (a laptop with an eGPU, say), every temperature and fan the Stack can read, and the few controls
// it may change. It takes a `StackClient` (its optional `care`), never `fetch`, and is mounted by the Stack admin page and by Home through
// `screens.json`. The live readings copy `StackMemoryNow` (a sampled number with a plain state word); the row-with-action layout copies
// `StackConnectionsPage`. Nothing here names a maker or a chip: every device, sensor and control comes from the Stack's providers.
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/kit/ui/button";
import { Card } from "@/kit/ui/card";
import { Input } from "@/kit/ui/input";
import { Skeleton } from "@/kit/ui/skeleton";
import { i18n } from "@/kit/i18n";
import { sentenceOf } from "./StackClient";
import type { StackCare, StackCareControl, StackCareDevice, StackCareSensor, StackClient } from "./StackClient";
import { IconChip, NoticeLine, Pill } from "./StackParts";
import type { Notice } from "./StackParts";
import type { Tone } from "./stackLogic";

const fallback = () => i18n._({ id: "ui.That could not be saved. Try again.", message: "That could not be saved. Try again." });
const HISTORY_EVERY_MS = 20_000;

const machineIcon = (care: StackCare): string => (care.machine.kind === "laptop" ? "laptop" : care.machine.kind === "mac" ? "monitor" : "cpu");
const deviceIcon = (d: StackCareDevice): string => (d.kind === "gpu" ? "gauge" : d.kind === "fan" ? "zap" : "cpu");

export function sensorTone(s: StackCareSensor): Tone {
  if (s.value == null) return "muted";
  if (s.critical_at != null && s.value >= s.critical_at) return "bad";
  if (s.warn_at != null && s.value >= s.warn_at) return "warn";
  return "ok";
}
const unitText = (s: { unit: string }): string => (s.unit === "C" ? "°C" : s.unit === "%" ? "%" : s.unit ? ` ${s.unit}` : "");
export const readingText = (s: StackCareSensor): string => {
  if (s.value == null) return i18n._({ id: "ui.No reading", message: "No reading" });
  if (s.kind === "state") return s.value ? i18n._({ id: "ui.Yes", message: "Yes" }) : i18n._({ id: "ui.No", message: "No" });
  return `${Math.round(s.value * 10) / 10}${unitText(s)}`;
};

/** A small line of the last hour; decorative, so the number beside it carries the meaning. */
export function Sparkline({ points }: { points: readonly number[] }) {
  if (points.length < 2) return null;
  const lo = Math.min(...points), hi = Math.max(...points), span = hi - lo || 1;
  const d = points.map((v, i) => `${(i / (points.length - 1)) * 100},${22 - ((v - lo) / span) * 20}`).join(" ");
  return <svg aria-hidden="true" viewBox="0 0 100 24" preserveAspectRatio="none" className="h-6 w-24 shrink-0 text-muted-foreground"><polyline points={d} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" /></svg>;
}

function ControlRow({ control, allowed, busy, onSet, onRevert }: { control: StackCareControl; allowed: boolean; busy: boolean; onSet: (value: string | number) => void; onRevert: () => void }) {
  const [draft, setDraft] = useState(String(control.value ?? ""));
  useEffect(() => { setDraft(String(control.value ?? "")); }, [control.value]);
  const off = !allowed || !control.writable || busy;
  const heldUntil = control.held ? new Date(control.held.expires_at) : null;
  const clock = heldUntil ? (() => { try { return new Intl.DateTimeFormat(undefined, { timeStyle: "short" }).format(heldUntil); } catch { return control.held!.expires_at; } })() : "";
  return (
    <div className="flex min-w-0 flex-col gap-2 border-t pt-3" data-testid={`care-control-${control.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 break-words text-sm font-medium">{control.label}</p>
        {control.held ? <Pill tone="warn">{i18n._({ id: "ui.Held until {time}", message: "Held until {time}", values: { time: clock } })}</Pill> : <Pill tone="muted">{i18n._({ id: "ui.Automatic", message: "Automatic" })}</Pill>}
      </div>
      <p className="min-w-0 break-words text-sm text-muted-foreground">{control.help}</p>
      {control.kind === "choice" ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label={control.label}>
          {control.options.map((o) => <Button key={o.value} size="sm" variant={String(control.value) === o.value ? "default" : "outline"} disabled={off || String(control.value) === o.value} onClick={() => onSet(o.value)}>{o.label}</Button>)}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <Input type="number" className="w-28" aria-label={control.label} min={control.min ?? undefined} max={control.max ?? undefined} step={control.step ?? undefined} value={draft} disabled={off} onChange={(e) => setDraft(e.target.value)} />
          <span className="text-sm text-muted-foreground">{control.unit}</span>
          <Button size="sm" disabled={off || draft === "" || Number(draft) === control.value} onClick={() => onSet(Number(draft))}>{i18n._({ id: "ui.Hold this", message: "Hold this" })}</Button>
          {control.min != null && control.max != null && <span className="text-xs text-muted-foreground">{i18n._({ id: "ui.Between {min} and {max} {unit}", message: "Between {min} and {max} {unit}", values: { min: control.min, max: control.max, unit: control.unit ?? "" } })}</span>}
        </div>
      )}
      {control.held && <div><Button size="sm" variant="outline" disabled={busy} onClick={onRevert}>{i18n._({ id: "ui.Give back to automatic", message: "Give back to automatic" })}</Button></div>}
      {!control.writable && control.reason && <p className="min-w-0 break-words text-xs text-muted-foreground">{control.reason}</p>}
    </div>
  );
}

export function StackHardwarePage({ client, pollMs = 5000 }: { client: StackClient; /** How often to read. 0 turns polling off. */ pollMs?: number }) {
  const care = client.care;
  const [data, setData] = useState<StackCare | null>(null);
  const [history, setHistory] = useState<Record<string, number[]>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [failed, setFailed] = useState(false);
  const lastHistory = useRef(0);

  const loadHistory = useCallback(async (view: StackCare) => {
    if (!care) return;
    const temps = view.sensors.filter((s) => s.kind === "temperature" && s.value != null);
    const entries = await Promise.all(temps.map(async (s) => [s.id, (await care.history(s.id, 60)).map((p) => p.v)] as const));
    setHistory(Object.fromEntries(entries));
  }, [care]);
  const read = useCallback(async () => {
    if (!care) return;
    try {
      const view = await care.read();
      setData(view); setFailed(false);
      if (Date.now() - lastHistory.current > HISTORY_EVERY_MS) { lastHistory.current = Date.now(); void loadHistory(view).catch(() => undefined); }
    } catch { setFailed(true); }
  }, [care, loadHistory]);
  useEffect(() => {
    void read();
    if (pollMs <= 0) return;
    const id = setInterval(() => { void read(); }, pollMs);
    return () => clearInterval(id);
  }, [read, pollMs]);

  async function change(id: string, action: () => Promise<StackCare>) {
    setBusy(id); setNotice(null);
    try { setData(await action()); }
    catch (cause) { setNotice({ kind: "error", text: sentenceOf(cause, fallback()) }); }
    finally { setBusy(null); }
  }

  if (!care) return <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.This host cannot read hardware.", message: "This host cannot read hardware." })}</p>;
  if (!data) return failed
    ? <p role="alert" className="text-sm text-muted-foreground">{i18n._({ id: "ui.The Stack could not read this computer's hardware just now. Reload the page in a moment.", message: "The Stack could not read this computer's hardware just now. Reload the page in a moment." })}</p>
    : <div className="flex flex-col gap-3" data-testid="care-loading"><Skeleton className="h-20 w-full" /><Skeleton className="h-40 w-full" /></div>;

  const sensorsOf = (id: string) => data.sensors.filter((s) => s.device_id === id);
  const controlsOf = (id: string) => data.controls.filter((c) => c.device_id === id);
  const cards = data.devices.filter((d) => d.kind !== "computer" && (sensorsOf(d.id).length > 0 || controlsOf(d.id).length > 0));
  const { management } = data;

  return (
    <div className="flex min-w-0 flex-col gap-4" data-testid="care-page">
      <Card className="gap-0 py-0">
        <div className="flex min-w-0 items-start gap-3 p-4">
          <IconChip icon={machineIcon(data)} tone="primary" size="sm" />
          <div className="min-w-0">
            <p className="break-words font-semibold" data-testid="care-summary">{data.machine.summary}</p>
            <p className="break-words text-sm text-muted-foreground">{data.machine.name}</p>
            <p className="break-words text-sm text-muted-foreground" data-testid="care-management">{management.allowed
              ? (management.helper_installed
                ? i18n._({ id: "ui.The Stack may change fans and power limits. Each change ends by itself after {minutes} minutes.", message: "The Stack may change fans and power limits. Each change ends by itself after {minutes} minutes.", values: { minutes: management.lease_minutes } })
                : i18n._({ id: "ui.Changes are allowed, but the helper that makes them is not installed on this computer, so the Stack can only read.", message: "Changes are allowed, but the helper that makes them is not installed on this computer, so the Stack can only read." }))
              : i18n._({ id: "ui.The Stack only reads here. To let it change fans and power limits, turn on Allow the Stack to change fans and power limits in Settings.", message: "The Stack only reads here. To let it change fans and power limits, turn on Allow the Stack to change fans and power limits in Settings." })}</p>
          </div>
        </div>
      </Card>

      {data.alerts.length > 0 && (
        <div className="flex flex-col gap-2" data-testid="care-alerts">
          {data.alerts.map((a) => <NoticeLine key={a.sensor_id} notice={{ kind: "error", text: a.message }} />)}
        </div>
      )}
      <NoticeLine notice={notice} onDismiss={() => setNotice(null)} />
      {failed && <p role="status" className="text-sm text-muted-foreground">{i18n._({ id: "ui.The last reading failed. Showing the one before.", message: "The last reading failed. Showing the one before." })}</p>}

      {cards.length === 0 && <p className="text-sm text-muted-foreground" data-testid="care-empty">{i18n._({ id: "ui.The Stack found no temperature or fan readings on this computer.", message: "The Stack found no temperature or fan readings on this computer." })}</p>}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {cards.map((d) => (
          <Card key={d.id} className="gap-0 py-0" data-testid={`care-device-${d.id}`}>
            <div className="flex min-w-0 flex-col gap-3 p-4">
              <div className="flex min-w-0 items-start gap-3">
                <IconChip icon={deviceIcon(d)} tone={sensorsOf(d.id).some((s) => sensorTone(s) === "bad") ? "bad" : sensorsOf(d.id).some((s) => sensorTone(s) === "warn") ? "warn" : "ok"} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="break-words font-semibold">{d.name}</p>
                  {d.detail && <p className="break-words text-sm text-muted-foreground">{d.detail}</p>}
                </div>
                {d.external && <Pill tone="muted">{i18n._({ id: "ui.External", message: "External" })}</Pill>}
              </div>
              {sensorsOf(d.id).map((s) => (
                <div key={s.id} className="flex min-w-0 items-center justify-between gap-3" data-testid={`care-sensor-${s.id}`}>
                  <span className="min-w-0 break-words text-sm text-muted-foreground">{s.label}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    <Sparkline points={history[s.id] ?? []} />
                    <Pill tone={sensorTone(s)}>{readingText(s)}</Pill>
                  </span>
                </div>
              ))}
              {controlsOf(d.id).map((c) => (
                <ControlRow key={c.id} control={c} allowed={management.allowed} busy={busy !== null}
                  onSet={(value) => { void change(c.id, () => care.set(c.id, value)); }} onRevert={() => { void change(c.id, () => care.revert(c.id)); }} />
              ))}
            </div>
          </Card>
        ))}
      </div>
      {data.unavailable.length > 0 && (
        <Card className="gap-0 py-0" data-testid="care-unavailable">
          <div className="flex min-w-0 flex-col gap-2 p-4">
            <p className="text-sm font-medium">{i18n._({ id: "ui.Not available on this computer", message: "Not available on this computer" })}</p>
            <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
              {data.unavailable.map((u) => <li key={u.provider} className="min-w-0 break-words">{u.reason}</li>)}
            </ul>
          </div>
        </Card>
      )}
    </div>
  );
}
