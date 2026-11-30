// SELF-UPDATE-01. The Stack's own update card: installed, available, last checked, one Update button, and Go back. It copies StackLicences
// (one client, one card, kit primitives and tokens only). The Stack runs the update itself (download, checksum, swap, restart, health check,
// automatic go-back); this page only asks, then waits for the Stack to answer again. Every sentence goes through `i18n._` (I18N-K1).
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/kit/ui/button";
import { Card } from "@/kit/ui/card";
import { i18n, kitLocaleTag } from "@/kit/i18n";
import { sentenceOf } from "./StackClient";
import type { StackSelfUpdate as StackSelfUpdateView, StackSelfUpdateClient } from "./StackClient";

const fallback = () => i18n._({ id: "ui.That could not be done. Try again.", message: "That could not be done. Try again." });

function whenOf(iso: string | null): string {
  if (!iso) return "";
  try { return new Intl.DateTimeFormat(kitLocaleTag(), { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso)); }
  catch { return iso; }
}

export function StackSelfUpdate({ client, pollMs = 2000 }: { client: StackSelfUpdateClient; /** How often to read while an update runs (the Stack is restarting, so some reads fail). 0 turns polling off. */ pollMs?: number }) {
  const [data, setData] = useState<StackSelfUpdateView | null>(null);
  const [busy, setBusy] = useState<"check" | "apply" | "rollback" | null>(null);
  const [confirm, setConfirm] = useState<"apply" | "rollback" | null>(null);
  const [error, setError] = useState("");
  const asked = useRef(false);

  const refresh = useCallback(async () => { setData(await client.read()); }, [client]);
  // Read once; when update checks are on, ask for a check once (the Stack skips it when one was made in the last 12 hours).
  useEffect(() => {
    void (async () => {
      try {
        const first = await client.read();
        setData(first);
        if (first.checks_enabled && !asked.current) { asked.current = true; setData(await client.check()); }
      } catch { /* The card stays empty; nothing to show until the Stack answers. */ }
    })();
  }, [client]);

  const running = data?.run.state === "running";
  useEffect(() => {
    if (!running || pollMs <= 0) return;
    const id = setInterval(() => { void refresh().catch(() => undefined); }, pollMs);
    return () => clearInterval(id);
  }, [running, pollMs, refresh]);

  async function act(kind: "check" | "apply" | "rollback") {
    setBusy(kind); setError(""); setConfirm(null);
    try {
      if (kind === "check") setData(await client.check(true));
      else if (kind === "apply" && data?.available) setData(await client.apply(data.available));
      else if (kind === "rollback") setData(await client.rollback());
    } catch (cause) { setError(sentenceOf(cause, fallback())); }
    finally { setBusy(null); }
  }

  if (!data) return null;
  const run = data.run;

  return (
    <section aria-labelledby="stack-self-update-heading" className="flex min-w-0 flex-col gap-3" data-testid="self-update-card">
      <Card className="gap-0 py-0">
        <div className="flex min-w-0 flex-col gap-3 p-4">
          <h3 id="stack-self-update-heading" className="text-base font-semibold">{i18n._({ id: "ui.The Stack itself", message: "The Stack itself" })}</h3>
          <p className="min-w-0 break-words text-sm" data-testid="self-update-installed">{i18n._({ id: "ui.Installed: {version}", message: "Installed: {version}", values: { version: data.installed } })}</p>

          {!data.managed && <p className="min-w-0 break-words text-sm text-muted-foreground" data-testid="self-update-unmanaged">{data.managed_reason ?? i18n._({ id: "ui.This Stack cannot update itself.", message: "This Stack cannot update itself." })}</p>}

          {running && <p role="status" className="min-w-0 break-words text-sm" data-testid="self-update-running">{run.action === "rollback"
            ? i18n._({ id: "ui.Going back to {version}. The Stack restarts for about a minute and this page reconnects by itself.", message: "Going back to {version}. The Stack restarts for about a minute and this page reconnects by itself.", values: { version: run.to ?? "" } })
            : i18n._({ id: "ui.Updating to {version}. The Stack restarts for about a minute and this page reconnects by itself.", message: "Updating to {version}. The Stack restarts for about a minute and this page reconnects by itself.", values: { version: run.to ?? "" } })}</p>}
          {run.state === "updated" && <p role="status" className="min-w-0 break-words text-sm" data-testid="self-update-done">{run.action === "rollback"
            ? i18n._({ id: "ui.Went back to {version}.", message: "Went back to {version}.", values: { version: data.installed } })
            : i18n._({ id: "ui.Updated to {version}.", message: "Updated to {version}.", values: { version: data.installed } })}</p>}
          {run.state === "rolled_back" && <p role="alert" className="min-w-0 break-words text-sm text-destructive" data-testid="self-update-rolled-back">{i18n._({ id: "ui.The update to {version} did not start, so {installed} is running again. Nothing else changed.", message: "The update to {version} did not start, so {installed} is running again. Nothing else changed.", values: { version: run.to ?? "", installed: data.installed } })}{run.message ? ` ${run.message}` : ""}</p>}
          {run.state === "failed" && <p role="alert" className="min-w-0 break-words text-sm text-destructive" data-testid="self-update-failed">{run.message ?? fallback()}</p>}

          {data.managed && !running && (data.available
            ? <p className="min-w-0 break-words text-sm" data-testid="self-update-available">{i18n._({ id: "ui.Update available: {version}", message: "Update available: {version}", values: { version: data.available } })}</p>
            : <p className="min-w-0 break-words text-sm text-muted-foreground" data-testid="self-update-current">{data.checks_enabled
                ? i18n._({ id: "ui.You have the newest release.", message: "You have the newest release." })
                : i18n._({ id: "ui.Checking for updates is off. Turn on Check for updates in Settings.", message: "Checking for updates is off. Turn on Check for updates in Settings." })}</p>)}
          {data.last_checked && <p className="min-w-0 break-words text-sm text-muted-foreground" data-testid="self-update-checked">{i18n._({ id: "ui.Last checked {when}.", message: "Last checked {when}.", values: { when: whenOf(data.last_checked) } })}</p>}

          {confirm && (
            <div className="flex min-w-0 flex-col gap-2 rounded-md border p-3" role="group" aria-label={i18n._({ id: "ui.Confirm", message: "Confirm" })} data-testid="self-update-confirm">
              <p className="min-w-0 break-words text-sm">{confirm === "apply"
                ? i18n._({ id: "ui.The Stack restarts for about a minute. Your models and settings are not touched. If the new version does not start, the old one comes back by itself.", message: "The Stack restarts for about a minute. Your models and settings are not touched. If the new version does not start, the old one comes back by itself." })
                : i18n._({ id: "ui.The Stack restarts for about a minute and runs the version it had before. Your models and settings are not touched.", message: "The Stack restarts for about a minute and runs the version it had before. Your models and settings are not touched." })}</p>
              <div className="flex flex-wrap gap-2">
                <Button disabled={busy !== null} onClick={() => { void act(confirm); }}>{confirm === "apply" ? i18n._({ id: "ui.Update now", message: "Update now" }) : i18n._({ id: "ui.Go back now", message: "Go back now" })}</Button>
                <Button variant="outline" onClick={() => setConfirm(null)}>{i18n._({ id: "ui.Cancel", message: "Cancel" })}</Button>
              </div>
            </div>
          )}
          {error && <p role="alert" className="min-w-0 break-words text-sm text-destructive">{error}</p>}

          {data.managed && !running && !confirm && (
            <div className="flex flex-wrap gap-2">
              {data.available && <Button disabled={busy !== null} onClick={() => setConfirm("apply")}>{i18n._({ id: "ui.Update to {version}", message: "Update to {version}", values: { version: data.available } })}</Button>}
              <Button variant={data.available ? "outline" : "default"} disabled={busy !== null || !data.checks_enabled} onClick={() => { void act("check"); }}>{busy === "check" ? i18n._({ id: "ui.Checking", message: "Checking" }) : i18n._({ id: "ui.Check now", message: "Check now" })}</Button>
              {data.previous && <Button variant="outline" disabled={busy !== null} onClick={() => setConfirm("rollback")}>{i18n._({ id: "ui.Go back to {version}", message: "Go back to {version}", values: { version: data.previous } })}</Button>}
            </div>
          )}
        </div>
      </Card>
    </section>
  );
}
