// NEEDS-ATTENTION-01. What the Stack wants a person to look at: every open item with its severity, its plain message and its one fix. Items that need
// action come first, worst first (critical, error, warning); items that are only good to know sit below in a quiet list and are never counted. It copies
// StackOsUpdatesPage (one client, kit primitives and tokens only). The Stack admin and Home mount this same page. A fix is one of two things: a Stack
// action the page calls, or `open_screen`, which the host handles with `onOpenScreen` (the admin page and Home each open that screen in their own menu).
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/kit/ui/button";
import { Card } from "@/kit/ui/card";
import { i18n, kitLocaleTag } from "@/kit/i18n";
import { sentenceOf } from "./StackClient";
import type { StackClient, StackHealthItem, StackHealthSeverity } from "./StackClient";
import { IconChip, NoticeLine, Pill } from "./StackParts";
import type { Notice } from "./StackParts";
import type { Tone } from "./stackLogic";

const ORDER: Record<StackHealthSeverity, number> = { critical: 0, error: 1, warning: 2, info: 3 };
const TONE: Record<StackHealthSeverity, Tone> = { critical: "bad", error: "bad", warning: "warn", info: "muted" };
const ICON: Record<StackHealthSeverity, string> = { critical: "circle-alert", error: "circle-alert", warning: "alert-triangle", info: "info" };
const fallback = () => i18n._({ id: "ui.That could not be done. Try again.", message: "That could not be done. Try again." });
const severityWord = (severity: StackHealthSeverity): string => ({
  critical: i18n._({ id: "ui.Critical", message: "Critical" }),
  error: i18n._({ id: "ui.Error", message: "Error" }),
  warning: i18n._({ id: "ui.Needs attention", message: "Needs attention" }),
  info: i18n._({ id: "ui.Good to know", message: "Good to know" }),
})[severity];

/** The counts every headline uses: `needs` is every open item that is not `info` (the Stack's one rule); `critical` is the worst of them. */
export function healthCounts(items: readonly Pick<StackHealthItem, "severity">[]): { critical: number; needs: number; info: number } {
  const info = items.filter((item) => item.severity === "info").length;
  return { critical: items.filter((item) => item.severity === "critical").length, needs: items.length - info, info };
}
/** The one status line: "1 critical, 1 to look at", "2 to look at", or "Nothing needs you". Good-to-know items are not in it. */
export function healthLine(counts: { critical: number; needs: number }): string {
  const rest = counts.needs - counts.critical;
  if (counts.needs === 0) return i18n._({ id: "ui.Nothing needs you", message: "Nothing needs you" });
  const critical = i18n._({ id: "ui.{count} critical", message: "{count} critical", values: { count: counts.critical } });
  const others = i18n._({ id: "ui.{count} to look at", message: "{count} to look at", values: { count: rest } });
  if (counts.critical > 0 && rest > 0) return `${critical}, ${others}`;
  return counts.critical > 0 ? critical : others;
}
export const sortHealth = (items: readonly StackHealthItem[]): StackHealthItem[] => [...items].sort((a, b) => ORDER[a.severity] - ORDER[b.severity] || a.since.localeCompare(b.since));

/** The Stack sometimes puts the same sentence in the message and the cause (an engine's own error); say it once. */
const sameWords = (cause: string, text: string): boolean => cause.trim() === text.trim() || text.startsWith(cause.trim()) || cause.startsWith(text.trim());
function sinceOf(iso: string): string {
  try { return new Intl.DateTimeFormat(kitLocaleTag(), { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso)); } catch { return iso; }
}

export function StackHealthPage({ client, onOpenScreen, pollMs = 15000, onChange }: {
  client: StackClient;
  /** Open a Stack screen by its id (`spec/stack/screens.json`). A host without it still shows the item, without the button. */
  onOpenScreen?: (screen: string) => void;
  /** How often to read again. 0 turns polling off. */
  pollMs?: number;
  /** Called after each read, so the host can show the same counts elsewhere. */
  onChange?: (items: readonly StackHealthItem[]) => void;
}) {
  const api = client.health;
  const [items, setItems] = useState<readonly StackHealthItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const read = useCallback(async () => {
    if (!api) return;
    try { const next = await api.read(); setItems(next); setFailed(false); onChange?.(next); } catch { setFailed(true); }
  }, [api, onChange]);
  useEffect(() => { void read(); }, [read]);
  useEffect(() => {
    if (pollMs <= 0) return;
    const id = setInterval(() => { void read(); }, pollMs);
    return () => clearInterval(id);
  }, [pollMs, read]);

  async function run(item: StackHealthItem, what: "fix" | "snooze") {
    if (!api) return;
    if (what === "fix" && item.fix?.action === "open_screen") { if (item.fix.screen) onOpenScreen?.(item.fix.screen); return; }
    setBusy(item.code); setNotice(null);
    try {
      if (what === "snooze") { await api.snooze(item.code); setNotice({ kind: "ok", text: i18n._({ id: "ui.Hidden for a day. It comes back if it is still true.", message: "Hidden for a day. It comes back if it is still true." }) }); }
      else { const done = await api.fix(item.code); setNotice({ kind: done.ok ? "ok" : "error", text: done.result || (done.ok ? i18n._({ id: "ui.Fixed.", message: "Fixed." }) : i18n._({ id: "ui.That fix did not work.", message: "That fix did not work." })) }); }
    } catch (cause) { setNotice({ kind: "error", text: sentenceOf(cause, fallback()) }); }
    finally { setBusy(null); await read(); }
  }

  if (!api) return null;
  if (!items) {
    return failed
      ? <p role="alert" className="min-w-0 break-words text-sm text-destructive" data-testid="health-failed">{i18n._({ id: "ui.The list could not be read. This page keeps trying by itself.", message: "The list could not be read. This page keeps trying by itself." })}</p>
      : null;
  }
  const sorted = sortHealth(items);
  const needs = sorted.filter((item) => item.severity !== "info");
  const info = sorted.filter((item) => item.severity === "info");

  const row = (item: StackHealthItem) => {
    const quiet = item.severity === "info";
    const canFix = item.fix !== undefined && (item.fix.action !== "open_screen" || (Boolean(item.fix.screen) && Boolean(onOpenScreen)));
    return (
      <li key={item.code} data-testid={`health-item-${item.code}`} data-severity={item.severity} className="flex min-w-0 items-start gap-3 p-4">
        <IconChip icon={ICON[item.severity]} tone={TONE[item.severity]} size="sm" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h4 className="min-w-0 break-words text-sm font-semibold">{item.title}</h4>
            <Pill tone={TONE[item.severity]}>{severityWord(item.severity)}</Pill>
          </div>
          <p className="line-clamp-4 min-w-0 break-words text-sm" title={item.text}>{item.text}</p>
          <p className="line-clamp-2 min-w-0 break-words text-xs text-muted-foreground" title={item.cause}>{i18n._({ id: "ui.{cause} Open since {when}.", message: "{cause} Open since {when}.", values: { cause: sameWords(item.cause, item.text) ? "" : item.cause, when: sinceOf(item.since) } }).trim()}</p>
          {(canFix || item.snoozable) && (
            <div className="mt-1 flex flex-wrap gap-2">
              {canFix && item.fix && <Button size="sm" variant={quiet ? "secondary" : "default"} disabled={busy === item.code} onClick={() => { void run(item, "fix"); }}>{busy === item.code ? i18n._({ id: "ui.Working", message: "Working" }) : item.fix.label}</Button>}
              {item.snoozable && <Button size="sm" variant="ghost" disabled={busy === item.code} onClick={() => { void run(item, "snooze"); }}>{i18n._({ id: "ui.Remind me tomorrow", message: "Remind me tomorrow" })}</Button>}
            </div>
          )}
        </div>
      </li>
    );
  };

  return (
    <section aria-labelledby="stack-health-heading" className="flex min-w-0 flex-col gap-4" data-testid="health-page">
      <NoticeLine notice={notice} onDismiss={() => setNotice(null)} />
      <h3 id="stack-health-heading" className="sr-only">{i18n._({ id: "ui.What needs your attention", message: "What needs your attention" })}</h3>
      {needs.length === 0
        ? <Card className="gap-0 py-0"><p className="p-4 text-sm" data-testid="health-clear">{info.length === 0 ? i18n._({ id: "ui.All clear. Nothing needs you right now.", message: "All clear. Nothing needs you right now." }) : i18n._({ id: "ui.Nothing needs you. What is below is only good to know.", message: "Nothing needs you. What is below is only good to know." })}</p></Card>
        : <Card className="gap-0 overflow-hidden py-0"><ul aria-label={i18n._({ id: "ui.Needs attention", message: "Needs attention" })} className="divide-y" data-testid="health-needs">{needs.map(row)}</ul></Card>}
      {info.length > 0 && (
        <div className="flex min-w-0 flex-col gap-2">
          <h4 className="text-sm font-semibold text-muted-foreground">{i18n._({ id: "ui.Good to know", message: "Good to know" })}</h4>
          <Card className="gap-0 overflow-hidden py-0"><ul aria-label={i18n._({ id: "ui.Good to know", message: "Good to know" })} className="divide-y" data-testid="health-info">{info.map(row)}</ul></Card>
        </div>
      )}
    </section>
  );
}
