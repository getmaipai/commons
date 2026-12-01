// NOTIFY-01. The one Notifications page: the channels the Stack sends through, which events it tells the admin about, and what it sent. It takes a `StackClient`
// (its optional `notifications`), never `fetch`, and is mounted by the Stack admin page and by Home through `screens.json`. Channel rows copy `StackConnectionsPage`
// rows. A secret never reaches the page: a channel says whether one is set. `mode: "home"` hides the bell inbox and the Sent tab, because Home's own center already
// shows the notice and the same event must not appear twice. The host's shell supplies the page title and question.
import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Button } from "@/kit/ui/button";
import { Card } from "@/kit/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/kit/ui/dialog";
import { Input } from "@/kit/ui/input";
import { Label } from "@/kit/ui/label";
import { Skeleton } from "@/kit/ui/skeleton";
import { Switch } from "@/kit/ui/switch";
import { i18n } from "@/kit/i18n";
import { getIcon } from "@/kit/icons";
import { sentenceOf } from "./StackClient";
import type { StackClient, StackNotificationEvent, StackNotificationInboxRow, StackNotificationLogRow, StackNotificationsClient, StackNotifierKindName, StackNotifierRecord } from "./StackClient";
import { IconChip, NoticeLine, Pill } from "./StackParts";
import type { Notice } from "./StackParts";
import type { Tone } from "./stackLogic";

const PlusIcon = getIcon("plus");
const fallback = () => i18n._({ id: "ui.That could not be saved. Try again.", message: "That could not be saved. Try again." });
type AddKind = Exclude<StackNotifierKindName, "bell" | "email">;
type Tab = "channels" | "events" | "sent";

const kindWord = (k: StackNotifierKindName): string => {
  switch (k) {
    case "bell": return i18n._({ id: "ui.Admin bell", message: "Admin bell" });
    case "telegram": return "Telegram";
    case "ntfy": return "ntfy";
    case "webhook": return i18n._({ id: "ui.Webhook", message: "Webhook" });
    default: return i18n._({ id: "ui.Email", message: "Email" });
  }
};
const stateOf = (n: StackNotifierRecord): { word: string; tone: Tone } => {
  switch (n.state) {
    case "active": return { word: i18n._({ id: "ui.Working", message: "Working" }), tone: "ok" };
    case "paused": return { word: i18n._({ id: "ui.Paused", message: "Paused" }), tone: "muted" };
    case "failing": return { word: i18n._({ id: "ui.Failing", message: "Failing" }), tone: "bad" };
    default: return { word: i18n._({ id: "ui.Not tested", message: "Not tested" }), tone: "warn" };
  }
};
const when = (iso: string | null | undefined): string => { if (!iso) return ""; try { return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" } as Intl.DateTimeFormatOptions); } catch { return iso; } };

const fieldsOf = (kind: AddKind): { config: Array<{ key: string; label: string }>; secret?: string } => {
  switch (kind) {
    case "telegram": return { config: [{ key: "chat_id", label: i18n._({ id: "ui.Chat id", message: "Chat id" }) }], secret: i18n._({ id: "ui.Bot token", message: "Bot token" }) };
    case "ntfy": return { config: [{ key: "server", label: i18n._({ id: "ui.Server address", message: "Server address" }) }, { key: "topic", label: i18n._({ id: "ui.Topic", message: "Topic" }) }], secret: i18n._({ id: "ui.Access token (optional)", message: "Access token (optional)" }) };
    default: return { config: [{ key: "url", label: i18n._({ id: "ui.Address", message: "Address" }) }], secret: i18n._({ id: "ui.Signing secret (optional)", message: "Signing secret (optional)" }) };
  }
};
const ADD_KINDS: AddKind[] = ["telegram", "ntfy", "webhook"];

function AddDialog({ open, notifications, onClose, onAdded }: { open: boolean; notifications: StackNotificationsClient; onClose: () => void; onAdded: () => void }) {
  const [kind, setKind] = useState<AddKind>("telegram"); const [name, setName] = useState(""); const [values, setValues] = useState<Record<string, string>>({}); const [secret, setSecret] = useState("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setKind("telegram"); setName(""); setValues({}); setSecret(""); setError(""); } }, [open]);
  const fields = fieldsOf(kind);
  async function save() {
    setBusy(true); setError("");
    try { await notifications.add({ kind, name: name.trim(), config: Object.fromEntries(fields.config.map((f) => [f.key, (values[f.key] ?? "").trim()])), ...(secret.trim() ? { secret: secret.trim() } : {}) }); onAdded(); }
    catch (cause) { setError(sentenceOf(cause, fallback())); } finally { setBusy(false); }
  }
  const ready = name.trim() && fields.config.every((f) => (values[f.key] ?? "").trim());
  return <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{i18n._({ id: "ui.Add a channel", message: "Add a channel" })}</DialogTitle>
        <DialogDescription>{i18n._({ id: "ui.Nothing leaves this computer until you add a channel. The Stack sends the message text and nothing else.", message: "Nothing leaves this computer until you add a channel. The Stack sends the message text and nothing else." })}</DialogDescription>
      </DialogHeader>
      <div className="grid min-w-0 gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label={i18n._({ id: "ui.Kind of channel", message: "Kind of channel" })}>
          {ADD_KINDS.map((k) => <Button key={k} size="sm" variant={kind === k ? "default" : "outline"} aria-pressed={kind === k} onClick={() => { setKind(k); setValues({}); setSecret(""); }}>{kindWord(k)}</Button>)}
        </div>
        <div className="grid gap-1.5"><Label htmlFor="ntf-name">{i18n._({ id: "ui.Name", message: "Name" })}</Label><Input id="ntf-name" value={name} onChange={(e) => setName(e.target.value)} /></div>
        {fields.config.map((f) => <div key={f.key} className="grid gap-1.5"><Label htmlFor={`ntf-${f.key}`}>{f.label}</Label><Input id={`ntf-${f.key}`} value={values[f.key] ?? ""} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} /></div>)}
        {fields.secret && <div className="grid gap-1.5"><Label htmlFor="ntf-secret">{fields.secret}</Label><Input id="ntf-secret" type="password" autoComplete="off" value={secret} onChange={(e) => setSecret(e.target.value)} /></div>}
        {error && <p role="alert" className="min-w-0 break-words text-sm text-destructive">{error}</p>}
      </div>
      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>{i18n._({ id: "ui.Cancel", message: "Cancel" })}</Button>
        <Button disabled={busy || !ready} onClick={() => { void save(); }}>{busy ? i18n._({ id: "ui.Saving", message: "Saving" }) : i18n._({ id: "ui.Add channel", message: "Add channel" })}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}

function Row({ record, children }: { record: StackNotifierRecord; children: ReactNode }) {
  const state = stateOf(record);
  const used = record.last_used_at ? i18n._({ id: "ui.Last used {date}", message: "Last used {date}", values: { date: when(record.last_used_at) } }) : i18n._({ id: "ui.Not used yet", message: "Not used yet" });
  const detail = [kindWord(record.kind), record.secret_set ? i18n._({ id: "ui.Secret set", message: "Secret set" }) : "", used].filter(Boolean).join(" · ");
  return <li><Card className="gap-0 py-0"><div className="flex min-w-0 flex-wrap items-center gap-3 p-4">
    <IconChip icon={record.kind === "bell" ? "bell" : "send"} tone={state.tone} size="sm" />
    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
      <div className="flex min-w-0 flex-wrap items-center gap-2"><span className="break-words text-sm font-medium">{record.name}</span><Pill tone={state.tone}>{state.word}</Pill></div>
      <span className="min-w-0 break-all text-xs text-muted-foreground">{detail}</span>
      {record.last_error && <span className="min-w-0 break-words text-xs text-destructive">{record.last_error}</span>}
    </div>
    <div className="flex flex-wrap gap-2">{children}</div>
  </div></Card></li>;
}

export function StackNotificationsPage({ client, mode = "stack" }: { client: StackClient; mode?: "stack" | "home" }) {
  const notifications = client.notifications;
  const [tab, setTab] = useState<Tab>("channels");
  const [records, setRecords] = useState<StackNotifierRecord[] | null>(null);
  const [events, setEvents] = useState<StackNotificationEvent[] | null>(null);
  const [log, setLog] = useState<StackNotificationLogRow[] | null>(null);
  const [inbox, setInbox] = useState<StackNotificationInboxRow[]>([]);
  const [loadError, setLoadError] = useState(""); const [notice, setNotice] = useState<Notice | null>(null);
  const [adding, setAdding] = useState(false); const [removing, setRemoving] = useState<StackNotifierRecord | null>(null);
  const showSent = mode === "stack" && Boolean(notifications?.log);
  const showInbox = mode === "stack" && Boolean(notifications?.inbox);
  const refresh = useCallback(async () => {
    if (!notifications) return;
    setRecords((await notifications.notifiers()).notifiers); setEvents((await notifications.events()).events);
    if (mode === "stack" && notifications.log) setLog((await notifications.log()).entries);
    if (mode === "stack" && notifications.inbox) setInbox((await notifications.inbox()).items);
    setLoadError("");
  }, [notifications, mode]);
  useEffect(() => { void refresh().catch((cause) => setLoadError(sentenceOf(cause, i18n._({ id: "ui.The notifications could not be read. Reload the page.", message: "The notifications could not be read. Reload the page." })))); }, [refresh]);
  if (!notifications) return <p className="rounded-xl bg-muted/40 p-4 text-sm text-muted-foreground">{i18n._({ id: "ui.This Stack does not offer notifications yet.", message: "This Stack does not offer notifications yet." })}</p>;

  const fail = (cause: unknown) => setNotice({ kind: "error", text: sentenceOf(cause, fallback()) });
  async function change(text: string, work: () => Promise<unknown>) { try { await work(); await refresh(); setNotice({ kind: "ok", text }); } catch (cause) { fail(cause); } }
  async function test(n: StackNotifierRecord) { try { const r = await notifications!.test(n.id); await refresh(); setNotice({ kind: r.ok ? "ok" : "error", text: r.why }); } catch (cause) { fail(cause); } }
  const tabs: Array<{ id: Tab; label: string }> = [{ id: "channels", label: i18n._({ id: "ui.Channels", message: "Channels" }) }, { id: "events", label: i18n._({ id: "ui.Events", message: "Events" }) }, ...(showSent ? [{ id: "sent" as const, label: i18n._({ id: "ui.Sent", message: "Sent" }) }] : [])];
  const unread = inbox.filter((i) => !i.read);

  return <div className="flex min-w-0 flex-col gap-6">
    <NoticeLine notice={notice} onDismiss={() => setNotice(null)} />
    {loadError && !records && <p role="alert" className="text-sm text-destructive">{loadError}</p>}
    {!records && !loadError && <div className="flex flex-col gap-3" aria-busy="true"><Skeleton className="h-16 w-full" /><Skeleton className="h-16 w-full" /></div>}
    {records && <>
      {showInbox && unread.length > 0 && <section aria-label={i18n._({ id: "ui.Bell inbox", message: "Bell inbox" })} className="flex min-w-0 flex-col gap-2">
        <h3 className="text-base font-semibold">{i18n._({ id: "ui.Bell inbox", message: "Bell inbox" })}</h3>
        <ul className="flex min-w-0 flex-col gap-2">{unread.map((i) => <li key={i.id}><Card className="gap-0 py-0"><div className="flex min-w-0 flex-wrap items-center gap-3 p-4">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5"><span className="break-words text-sm font-medium">{i.title}</span><span className="break-words text-xs text-muted-foreground">{i.text} · {when(i.at)}</span></div>
          <Button size="sm" variant="outline" onClick={() => { void change(i18n._({ id: "ui.Marked as read.", message: "Marked as read." }), () => notifications.markRead!(i.id)); }}>{i18n._({ id: "ui.Mark as read", message: "Mark as read" })}</Button>
        </div></Card></li>)}</ul>
      </section>}
      <div className="flex flex-wrap gap-2" role="group" aria-label={i18n._({ id: "ui.Notification sections", message: "Notification sections" })}>
        {tabs.map((t) => <Button key={t.id} size="sm" variant={tab === t.id ? "default" : "outline"} aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</Button>)}
      </div>
      {tab === "channels" && <section aria-labelledby="channels-heading" className="flex min-w-0 flex-col gap-3">
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1"><h3 id="channels-heading" className="text-base font-semibold">{i18n._({ id: "ui.Channels", message: "Channels" })}</h3><p className="text-sm text-muted-foreground">{i18n._({ id: "ui.Where the Stack tells you when something needs you. A channel stays off until you add it.", message: "Where the Stack tells you when something needs you. A channel stays off until you add it." })}</p></div>
          <Button onClick={() => setAdding(true)}><PlusIcon aria-hidden="true" />{i18n._({ id: "ui.Add a channel", message: "Add a channel" })}</Button>
        </div>
        <ul className="flex min-w-0 flex-col gap-2" aria-label={i18n._({ id: "ui.Channels", message: "Channels" })}>{records.map((n) => <Row key={n.id} record={n}>
          {n.kind !== "bell" && <>
            <Button size="sm" variant="outline" onClick={() => { void test(n); }}>{i18n._({ id: "ui.Test", message: "Test" })}</Button>
            <Button size="sm" variant="outline" onClick={() => { void change(n.enabled ? i18n._({ id: "ui.Paused {name}.", message: "Paused {name}.", values: { name: n.name } }) : i18n._({ id: "ui.Resumed {name}.", message: "Resumed {name}.", values: { name: n.name } }), () => n.enabled ? notifications.pause(n.id) : notifications.resume(n.id)); }}>{n.enabled ? i18n._({ id: "ui.Pause", message: "Pause" }) : i18n._({ id: "ui.Resume", message: "Resume" })}</Button>
            <Button size="sm" variant="destructive" onClick={() => setRemoving(n)}>{i18n._({ id: "ui.Remove", message: "Remove" })}</Button>
          </>}
        </Row>)}</ul>
      </section>}
      {tab === "events" && <section aria-labelledby="events-heading" className="flex min-w-0 flex-col gap-3">
        <div className="flex min-w-0 flex-col gap-1"><h3 id="events-heading" className="text-base font-semibold">{i18n._({ id: "ui.Events", message: "Events" })}</h3><p className="text-sm text-muted-foreground">{i18n._({ id: "ui.Choose which events reach your channels.", message: "Choose which events reach your channels." })}</p></div>
        <ul className="flex min-w-0 flex-col gap-2" aria-label={i18n._({ id: "ui.Events", message: "Events" })}>{(events ?? []).map((e) => <li key={e.id}><Card className="gap-0 py-0"><div className="flex min-w-0 items-center gap-3 p-4">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5"><span className="break-words text-sm font-medium">{e.template}</span><span className="break-all text-xs text-muted-foreground">{e.group} · {e.id}</span></div>
          <Switch checked={e.enabled} aria-label={e.template} onCheckedChange={(next) => { void change(i18n._({ id: "ui.Saved.", message: "Saved." }), () => notifications.setEvent(e.id, next)); }} />
        </div></Card></li>)}</ul>
      </section>}
      {tab === "sent" && showSent && <section aria-labelledby="sent-heading" className="flex min-w-0 flex-col gap-3">
        <div className="flex min-w-0 flex-col gap-1"><h3 id="sent-heading" className="text-base font-semibold">{i18n._({ id: "ui.Sent", message: "Sent" })}</h3><p className="text-sm text-muted-foreground">{i18n._({ id: "ui.What the Stack sent in the last 30 days. The message text is not kept.", message: "What the Stack sent in the last 30 days. The message text is not kept." })}</p></div>
        {(log ?? []).length === 0 ? <p className="rounded-xl bg-muted/40 p-4 text-sm text-muted-foreground">{i18n._({ id: "ui.Nothing has been sent yet.", message: "Nothing has been sent yet." })}</p>
          : <ul className="flex min-w-0 flex-col gap-2" aria-label={i18n._({ id: "ui.Sent messages", message: "Sent messages" })}>{(log ?? []).map((l) => <li key={l.id}><Card className="gap-0 py-0"><div className="flex min-w-0 flex-wrap items-center gap-3 p-4">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5"><span className="break-all text-sm font-medium">{l.entry_id} · {l.key}</span><span className="break-words text-xs text-muted-foreground">{l.notifier} · {when(l.at)}{l.error_code ? ` · ${l.error_code}` : ""}</span></div>
            <Pill tone={l.result === "sent" ? "ok" : l.result === "failed" ? "bad" : "muted"}>{l.result}</Pill>
          </div></Card></li>)}</ul>}
      </section>}
    </>}
    <AddDialog open={adding} notifications={notifications} onClose={() => setAdding(false)} onAdded={() => { setAdding(false); void refresh().then(() => setNotice({ kind: "ok", text: i18n._({ id: "ui.Channel added. Press Test to check it.", message: "Channel added. Press Test to check it." }) })).catch(fail); }} />
    <Dialog open={removing !== null} onOpenChange={(next) => { if (!next) setRemoving(null); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{i18n._({ id: "ui.Remove {name}?", message: "Remove {name}?", values: { name: removing?.name ?? "" } })}</DialogTitle><DialogDescription>{i18n._({ id: "ui.The Stack stops sending to it and forgets its secret.", message: "The Stack stops sending to it and forgets its secret." })}</DialogDescription></DialogHeader>
        <DialogFooter><Button variant="ghost" onClick={() => setRemoving(null)}>{i18n._({ id: "ui.Cancel", message: "Cancel" })}</Button><Button variant="destructive" onClick={() => { const n = removing; setRemoving(null); if (n) void change(i18n._({ id: "ui.Removed {name}.", message: "Removed {name}.", values: { name: n.name } }), () => notifications.remove(n.id)); }}>{i18n._({ id: "ui.Remove", message: "Remove" })}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </div>;
}
