// NOTIFY-01. The in-memory notifiers, event switches, sent log and bell inbox behind `createFakeStackClient`. It keeps the refusals the page depends on
// (a duplicate name, a missing secret for Telegram, the bell cannot be paused or removed) and says its sentences like the Stack does.
import { i18n } from "@/kit/i18n";
import { StackClientError } from "./StackClient";
import type { StackNotificationEvent, StackNotificationInboxRow, StackNotificationLogRow, StackNotificationsClient, StackNotifierRecord } from "./StackClient";

type Gate = (method: string, args: unknown[]) => Promise<void>;
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const refuse = (message: string, code: string) => new StackClientError(message, code);

export interface FakeNotifications extends StackNotificationsClient {
  snapshot(): { notifiers: StackNotifierRecord[]; events: StackNotificationEvent[]; log: StackNotificationLogRow[] };
  log(): Promise<{ entries: StackNotificationLogRow[] }>;
  inbox(): Promise<{ items: StackNotificationInboxRow[]; unread: number }>;
  markRead(id: string): Promise<{ ok: true }>;
}

export function createFakeNotifications(gate: Gate): FakeNotifications {
  let seq = 1;
  const notifiers: StackNotifierRecord[] = [
    { id: "ntf_bell000", kind: "bell", name: "Admin bell", enabled: true, state: "active", short_messages: false, route: null, events: null, config: {}, secret_set: false, last_used_at: null, last_error: null, created_at: "2026-12-01T09:00:00Z" },
  ];
  const events: StackNotificationEvent[] = [
    { id: "engine.down", group: "engines", level: "immediate", template: "The {role} engine stopped and could not be restarted.", default_on: true, enabled: true },
    { id: "update.available", group: "updates", level: "passive", template: "An update is available for {name}.", default_on: false, enabled: false },
    { id: "network.route-down", group: "network", level: "time_sensitive", template: "The route {name} is down.", default_on: true, enabled: true },
  ];
  const log: StackNotificationLogRow[] = [{ id: "nlg_aaaa01", at: "2026-12-01T09:30:00Z", entry_id: "engine.down", key: "chat", notifier: "Admin bell", result: "sent", attempts: 1, error_code: null }];
  const inbox: StackNotificationInboxRow[] = [{ id: "nin_aaaa01", at: "2026-12-01T09:30:00Z", entry_id: "engine.down", key: "chat", level: "immediate", title: i18n._({ id: "ui.Chat engine down", message: "Chat engine down" }), text: "The chat engine stopped and could not be restarted.", read: false, resolved: false }];
  const find = (id: string) => { const n = notifiers.find((x) => x.id === id); if (!n) throw refuse("No channel has that id, so nothing was changed. Reload the page.", "unknown_notifier"); return n; };
  const notBell = (n: StackNotifierRecord) => { if (n.kind === "bell") throw refuse("The bell is always on. It cannot be paused or removed.", "bell_fixed"); return n; };
  return {
    async notifiers() { await gate("notifications.notifiers", []); return { notifiers: clone(notifiers) }; },
    async add(body) {
      await gate("notifications.add", [{ ...body, secret: body.secret ? "set" : undefined }]);
      if (notifiers.some((n) => n.name === body.name)) throw refuse(`A channel named ${body.name} already exists. Pick another name.`, "duplicate_name");
      if (body.kind === "telegram" && !body.secret) throw refuse("Telegram needs the bot token from BotFather. Paste it and try again.", "secret_required");
      const record: StackNotifierRecord = { id: `ntf_new${String(seq++).padStart(4, "0")}`, kind: body.kind, name: body.name, enabled: true, state: "not_tested", short_messages: body.short_messages ?? (body.kind === "telegram" || body.kind === "ntfy"), route: null, events: null, config: clone(body.config), secret_set: Boolean(body.secret), last_used_at: null, last_error: null, created_at: "2026-12-01T10:00:00Z" };
      notifiers.push(record); return clone(record);
    },
    async pause(id) { await gate("notifications.pause", [id]); const n = notBell(find(id)); n.enabled = false; n.state = "paused"; return clone(n); },
    async resume(id) { await gate("notifications.resume", [id]); const n = notBell(find(id)); n.enabled = true; n.state = "not_tested"; return clone(n); },
    async remove(id) { await gate("notifications.remove", [id]); const n = notBell(find(id)); notifiers.splice(notifiers.indexOf(n), 1); return { ok: true as const }; },
    async test(id) {
      await gate("notifications.test", [id]); const n = find(id);
      const ok = !n.name.includes("broken");
      n.state = ok ? "active" : "failing"; n.last_error = ok ? null : "telegram_refused_token";
      return { ok, why: ok ? "The test message was sent." : "Telegram refused the bot token. Paste a new one from BotFather." };
    },
    async events() { await gate("notifications.events", []); return { events: clone(events) }; },
    async setEvent(id, enabled) { await gate("notifications.setEvent", [id, enabled]); const e = events.find((x) => x.id === id); if (!e) throw refuse("No event has that id. Reload the page.", "unknown_event"); e.enabled = enabled; return { ok: true as const }; },
    async log() { await gate("notifications.log", []); return { entries: clone(log) }; },
    async inbox() { await gate("notifications.inbox", []); return { items: clone(inbox), unread: inbox.filter((i) => !i.read).length }; },
    async markRead(id) { await gate("notifications.markRead", [id]); const i = inbox.find((x) => x.id === id); if (i) i.read = true; return { ok: true as const }; },
    snapshot: () => ({ notifiers: clone(notifiers), events: clone(events), log: clone(log) }),
  };
}
