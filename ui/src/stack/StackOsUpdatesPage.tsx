// OS-UPDATES-01. The computer's operating system updates: how many are waiting (and how many are security fixes), whether a restart is needed,
// Check now, and Apply where the Stack may. It copies StackSelfUpdate: one card, a confirm step before anything that changes the computer, a status
// line while a run goes. It takes a `StackClient` (its optional `osUpdates`), never `fetch`. The Stack never restarts the computer by itself; the
// restart button appears only when the host offers it and the Stack allows it, and asks first.
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/kit/ui/button";
import { Card } from "@/kit/ui/card";
import { Skeleton } from "@/kit/ui/skeleton";
import { i18n, kitLocaleTag } from "@/kit/i18n";
import { sentenceOf } from "./StackClient";
import type { StackClient, StackOsUpdates } from "./StackClient";
import { NoticeLine, Pill } from "./StackParts";

const fallback = () => i18n._({ id: "ui.That could not be done. Try again.", message: "That could not be done. Try again." });
const whenOf = (iso: string | null): string => {
  if (!iso) return "";
  try { return new Intl.DateTimeFormat(kitLocaleTag(), { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso)); } catch { return iso; }
};

/** The one line the Overview shows: how many updates, how many are security, restart needed. Empty when the computer has none to report. */
export function osUpdatesLine(s: StackOsUpdates): string {
  if (!s.supported || !s.checked) return "";
  const parts: string[] = [];
  if (s.pending.length > 0) {
    parts.push(s.security_count > 0
      ? i18n._({ id: "ui.{count} updates waiting ({security} security)", message: "{count} updates waiting ({security} security)", values: { count: s.pending.length, security: s.security_count } })
      : i18n._({ id: "ui.{count} updates waiting", message: "{count} updates waiting", values: { count: s.pending.length } }));
  } else parts.push(i18n._({ id: "ui.Up to date", message: "Up to date" }));
  if (s.reboot_required) parts.push(i18n._({ id: "ui.restart needed", message: "restart needed" }));
  return parts.join(", ");
}

export function StackOsUpdatesPage({ client, pollMs = 3000 }: { client: StackClient; /** How often to read while an install runs. 0 turns polling off. */ pollMs?: number }) {
  const api = client.osUpdates;
  const [data, setData] = useState<StackOsUpdates | null>(null);
  const [busy, setBusy] = useState<"check" | "apply" | "reboot" | null>(null);
  const [confirm, setConfirm] = useState<"apply" | "reboot" | null>(null);
  const [error, setError] = useState("");
  const [failed, setFailed] = useState(false);

  const read = useCallback(async () => { if (!api) return; try { setData(await api.read()); setFailed(false); } catch { setFailed(true); } }, [api]);
  useEffect(() => { void read(); }, [read]);
  const running = data?.run.state === "running";
  useEffect(() => {
    if (!running || pollMs <= 0) return;
    const id = setInterval(() => { void read(); }, pollMs);
    return () => clearInterval(id);
  }, [running, pollMs, read]);

  async function act(kind: "check" | "apply" | "reboot") {
    if (!api) return;
    setBusy(kind); setError(""); setConfirm(null);
    try {
      if (kind === "check") setData(await api.check());
      else if (kind === "apply") setData(await api.apply());
      else await api.reboot?.();
    } catch (cause) { setError(sentenceOf(cause, fallback())); }
    finally { setBusy(null); }
  }

  if (!api) return <p className="text-sm text-muted-foreground">{i18n._({ id: "ui.This host cannot read operating system updates.", message: "This host cannot read operating system updates." })}</p>;
  if (!data) return failed
    ? <p role="alert" className="text-sm text-muted-foreground">{i18n._({ id: "ui.The Stack could not read this computer's updates just now. Reload the page in a moment.", message: "The Stack could not read this computer's updates just now. Reload the page in a moment." })}</p>
    : <Skeleton className="h-40 w-full" />;
  if (!data.supported) return <p className="text-sm text-muted-foreground" data-testid="os-unsupported">{data.reason}</p>;

  const run = data.run;
  return (
    <section aria-labelledby="stack-os-updates-heading" className="flex min-w-0 flex-col gap-3" data-testid="os-updates-card">
      <Card className="gap-0 py-0">
        <div className="flex min-w-0 flex-col gap-3 p-4">
          <h3 id="stack-os-updates-heading" className="text-base font-semibold">{i18n._({ id: "ui.Computer updates", message: "Computer updates" })}</h3>
          <p className="min-w-0 break-words text-sm text-muted-foreground">{data.provider}</p>
          <p className="min-w-0 break-words text-sm" data-testid="os-summary">{data.checked ? osUpdatesLine(data) : i18n._({ id: "ui.Not checked yet. Press Check now to ask for the list.", message: "Not checked yet. Press Check now to ask for the list." })}</p>
          {data.list_refreshed_at && <p className="min-w-0 break-words text-sm text-muted-foreground">{i18n._({ id: "ui.The list was last refreshed {when}.", message: "The list was last refreshed {when}.", values: { when: whenOf(data.list_refreshed_at) } })}</p>}

          {data.reboot_required && (
            <div role="status" className="min-w-0 break-words rounded-md border p-3 text-sm" data-testid="os-reboot">
              <Pill tone="warn">{i18n._({ id: "ui.Restart needed", message: "Restart needed" })}</Pill>{" "}
              {i18n._({ id: "ui.The computer has to restart to finish an earlier update. The Stack never restarts it by itself.", message: "The computer has to restart to finish an earlier update. The Stack never restarts it by itself." })}
              {data.reboot_reasons.length > 0 && <span className="text-muted-foreground"> {data.reboot_reasons.join(", ")}</span>}
            </div>
          )}

          {running && <p role="status" className="text-sm" data-testid="os-running">{i18n._({ id: "ui.Installing updates. This can take several minutes and the page keeps reading.", message: "Installing updates. This can take several minutes and the page keeps reading." })}</p>}
          {run.state === "done" && run.action === "apply" && <p role="status" className="min-w-0 break-words text-sm" data-testid="os-done">{i18n._({ id: "ui.The updates were installed.", message: "The updates were installed." })}</p>}
          {run.state === "failed" && <p role="alert" className="min-w-0 break-words text-sm text-destructive" data-testid="os-failed">{run.message ?? fallback()}</p>}

          {data.pending.length > 0 && (
            <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto text-sm" data-testid="os-pending">
              {data.pending.map((u) => (
                <li key={u.name} className="flex min-w-0 items-center justify-between gap-2">
                  <span className="min-w-0 break-words">{u.name}</span>
                  <span className="flex shrink-0 items-center gap-2 text-muted-foreground">{u.to}{u.security && <Pill tone="bad">{i18n._({ id: "ui.Security", message: "Security" })}</Pill>}</span>
                </li>
              ))}
            </ul>
          )}

          {confirm && (
            <div className="flex min-w-0 flex-col gap-2 rounded-md border p-3" role="group" aria-label={i18n._({ id: "ui.Confirm", message: "Confirm" })} data-testid="os-confirm">
              <p className="min-w-0 break-words text-sm">{confirm === "apply"
                ? i18n._({ id: "ui.This installs {count} updates now. It does not restart the computer. Programs that are updated may need a restart of their own.", message: "This installs {count} updates now. It does not restart the computer. Programs that are updated may need a restart of their own.", values: { count: data.pending.length } })
                : i18n._({ id: "ui.The computer restarts now and everything on it stops for a minute or two, including the Stack.", message: "The computer restarts now and everything on it stops for a minute or two, including the Stack." })}</p>
              <div className="flex flex-wrap gap-2">
                <Button disabled={busy !== null} onClick={() => { void act(confirm); }}>{confirm === "apply" ? i18n._({ id: "ui.Install now", message: "Install now" }) : i18n._({ id: "ui.Restart now", message: "Restart now" })}</Button>
                <Button variant="outline" onClick={() => setConfirm(null)}>{i18n._({ id: "ui.Cancel", message: "Cancel" })}</Button>
              </div>
            </div>
          )}
          <NoticeLine notice={error ? { kind: "error", text: error } : null} onDismiss={() => setError("")} />

          {!running && !confirm && (
            <div className="flex flex-wrap gap-2">
              {data.can_apply && <Button disabled={busy !== null} onClick={() => setConfirm("apply")}>{i18n._({ id: "ui.Install {count} updates", message: "Install {count} updates", values: { count: data.pending.length } })}</Button>}
              <Button variant={data.can_apply ? "outline" : "default"} disabled={busy !== null} onClick={() => { void act("check"); }}>{busy === "check" ? i18n._({ id: "ui.Checking", message: "Checking" }) : i18n._({ id: "ui.Check now", message: "Check now" })}</Button>
              {data.reboot_required && data.reboot_allowed && api.reboot && <Button variant="outline" disabled={busy !== null} onClick={() => setConfirm("reboot")}>{i18n._({ id: "ui.Restart the computer", message: "Restart the computer" })}</Button>}
            </div>
          )}
          {!data.can_apply && data.apply_blocked && data.pending.length > 0 && <p className="min-w-0 break-words text-xs text-muted-foreground" data-testid="os-blocked">{data.apply_blocked}</p>}
        </div>
      </Card>
    </section>
  );
}
