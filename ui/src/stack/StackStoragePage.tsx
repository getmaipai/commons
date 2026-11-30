// STORAGE-USAGE-01. What is using the disks: one stacked bar per drive (models, styles, engines, Stack data, everything else), a totals card that
// puts models against everything else, and the models split by feature. It takes a `StackClient` (its optional `storage`), never `fetch`, and is
// mounted by the Stack admin page and by Home through `screens.json`. The stacked bar and legend copy `StackMemoryNow`; the drive rows copy `StackDrives`.
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/kit/ui/button";
import { Card } from "@/kit/ui/card";
import { Skeleton } from "@/kit/ui/skeleton";
import { getIcon } from "@/kit/icons";
import { i18n } from "@/kit/i18n";
import { sentenceOf } from "./StackClient";
import type { StackClient, StackStorageDrive, StackStoragePart, StackStorageUsage } from "./StackClient";
import { gb } from "./stackWords";

const DiskIcon = getIcon("hard-drive");
const COLOR: Record<StackStoragePart["kind"], string> = {
  models: "var(--chart-1)", styles: "var(--chart-2)", engines: "var(--chart-3)", stack_data: "var(--primary)", other: "var(--muted-foreground)",
};
const KINDS: StackStoragePart["kind"][] = ["models", "styles", "engines", "stack_data", "other"];
const kindLabel = (kind: StackStoragePart["kind"]): string => {
  switch (kind) {
    case "models": return i18n._({ id: "ui.Models", message: "Models" });
    case "styles": return i18n._({ id: "ui.Styles", message: "Styles" });
    case "engines": return i18n._({ id: "ui.Engines", message: "Engines" });
    case "stack_data": return i18n._({ id: "ui.Stack data", message: "Stack data" });
    default: return i18n._({ id: "ui.Everything else", message: "Everything else" });
  }
};
const share = (bytes: number, whole: number): string => (whole > 0 ? `${Math.round((bytes / whole) * 100)}%` : "0%");
const size = (bytes: number): string => (bytes >= 1024 ** 4 ? `${(bytes / 1024 ** 4).toFixed(1)} TB` : gb(bytes));

/** The parts of one drive in a fixed order, so a kind keeps its color and place on every bar. */
export function storageSegments(drive: StackStorageDrive): { kind: StackStoragePart["kind"]; bytes: number; percent: number }[] {
  return KINDS.map((kind) => ({ kind, bytes: drive.parts.filter((p) => p.kind === kind).reduce((n, p) => n + p.bytes, 0) }))
    .filter((s) => s.bytes > 0)
    .map((s) => ({ ...s, percent: drive.total_bytes > 0 ? Math.min(100, (s.bytes / drive.total_bytes) * 100) : 0 }));
}

function DriveCard({ drive }: { drive: StackStorageDrive }) {
  const segments = storageSegments(drive);
  const split = segments.map((s) => `${kindLabel(s.kind)} ${size(s.bytes)}`).join(", ");
  return <li data-testid={`storage-drive-${drive.id}`}><Card className="gap-3 p-4">
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      <DiskIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1 break-words font-medium">{drive.label}</span>
      {drive.connected
        ? <span className="text-sm text-muted-foreground tabular-nums">{i18n._({ id: "ui.{used} used of {total}, {free} free", message: "{used} used of {total}, {free} free", values: { used: size(drive.used_bytes), total: size(drive.total_bytes), free: size(drive.free_bytes) } })}</span>
        : <span className="text-sm text-muted-foreground">{i18n._({ id: "ui.Not connected", message: "Not connected" })}</span>}
    </div>
    {drive.connected ? <>
      <div className="flex h-4 w-full overflow-hidden rounded-full bg-muted" role="img" aria-label={i18n._({ id: "ui.Disk split: {split}", message: "Disk split: {split}", values: { split } })}>
        {segments.map((s) => <div key={s.kind} data-testid={`storage-segment-${drive.id}-${s.kind}`} title={`${kindLabel(s.kind)}: ${size(s.bytes)}`} className="h-full min-w-0 border-e border-card last:border-e-0" style={{ width: `${s.percent}%`, background: COLOR[s.kind] }} />)}
      </div>
      <ul className="grid grid-cols-1 gap-x-8 gap-y-1 text-sm sm:grid-cols-2" aria-label={i18n._({ id: "ui.What is using {drive}", message: "What is using {drive}", values: { drive: drive.label } })}>
        {segments.map((s) => <li key={s.kind} className="flex min-h-7 items-center gap-2">
          <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: COLOR[s.kind] }} />
          <span className="min-w-0 flex-1 truncate">{kindLabel(s.kind)}</span>
          <span className="tabular-nums">{size(s.bytes)}</span>
        </li>)}
      </ul>
    </> : <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.Plug in {drive} to see what is on it.", message: "Plug in {drive} to see what is on it.", values: { drive: drive.label } })}</p>}
  </Card></li>;
}

export function StackStoragePage({ client }: { client: StackClient }) {
  const storage = client.storage;
  const [usage, setUsage] = useState<StackStorageUsage | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async (refresh: boolean) => {
    if (!storage) return;
    setBusy(true);
    try { setUsage(await storage.usage(refresh)); setError(""); }
    catch (cause) { setError(sentenceOf(cause, i18n._({ id: "ui.The disk use could not be read. Try again.", message: "The disk use could not be read. Try again." }))); }
    finally { setBusy(false); }
  }, [storage]);
  useEffect(() => { void load(false); }, [load]);

  if (!storage) return null;
  const totals = usage?.totals;
  const feature = new Map<string, { label: string; bytes: number }>();
  for (const d of usage?.drives ?? []) for (const p of d.parts) if (p.kind === "models") for (const it of p.items ?? []) {
    const have = feature.get(it.id); feature.set(it.id, { label: it.label, bytes: (have?.bytes ?? 0) + it.bytes });
  }
  const features = [...feature.entries()].sort((a, b) => b[1].bytes - a[1].bytes);
  return <section data-testid="storage-page" aria-label={i18n._({ id: "ui.Disk use", message: "Disk use" })} className="flex min-w-0 flex-col gap-4">
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {!usage && !error && <Skeleton className="h-32 w-full" />}
    {usage && totals && <>
      <Card data-testid="storage-totals" className="gap-3 p-4 sm:p-5">
        <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.Used on all drives", message: "Used on all drives" })}</p>
        <p className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{i18n._({ id: "ui.{used} of {total}", message: "{used} of {total}", values: { used: size(totals.used_bytes), total: size(totals.total_bytes) } })}</p>
        <div className="flex h-4 w-full overflow-hidden rounded-full bg-muted" role="img" aria-label={i18n._({ id: "ui.Models {models}, everything else {other}", message: "Models {models}, everything else {other}", values: { models: size(totals.model_bytes), other: size(totals.other_bytes) } })}>
          <div style={{ width: `${totals.total_bytes > 0 ? (totals.model_bytes / totals.total_bytes) * 100 : 0}%`, background: COLOR.models }} />
          <div style={{ width: `${totals.total_bytes > 0 ? (totals.other_bytes / totals.total_bytes) * 100 : 0}%`, background: COLOR.other }} />
        </div>
        <ul className="grid grid-cols-1 gap-x-8 gap-y-1 text-sm sm:grid-cols-2">
          <li data-testid="storage-total-models" className="flex items-center gap-2"><span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: COLOR.models }} /><span className="flex-1">{i18n._({ id: "ui.AI models", message: "AI models" })}</span><span className="tabular-nums">{size(totals.model_bytes)}</span><span className="w-12 text-end text-muted-foreground tabular-nums">{share(totals.model_bytes, totals.used_bytes)}</span></li>
          <li data-testid="storage-total-other" className="flex items-center gap-2"><span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: COLOR.other }} /><span className="flex-1">{i18n._({ id: "ui.Everything else", message: "Everything else" })}</span><span className="tabular-nums">{size(totals.other_bytes)}</span><span className="w-12 text-end text-muted-foreground tabular-nums">{share(totals.other_bytes, totals.used_bytes)}</span></li>
        </ul>
      </Card>
      <ul className="flex min-w-0 flex-col gap-3" aria-label={i18n._({ id: "ui.Drives", message: "Drives" })}>{usage.drives.map((d) => <DriveCard key={d.id} drive={d} />)}</ul>
      {features.length > 0 && <Card data-testid="storage-features" className="gap-2 p-4">
        <h3 className="text-base font-semibold">{i18n._({ id: "ui.Models by feature", message: "Models by feature" })}</h3>
        <ul className="flex flex-col gap-1 text-sm">{features.map(([id, f]) => <li key={id} data-testid={`storage-feature-${id}`} className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate">{f.label}</span><span className="tabular-nums">{size(f.bytes)}</span></li>)}</ul>
      </Card>}
      <Button size="sm" variant="outline" className="w-fit" disabled={busy} onClick={() => { void load(true); }}>{i18n._({ id: "ui.Measure again", message: "Measure again" })}</Button>
    </>}
  </section>;
}
