// ACTIVITY-01. The words behind the Activity page: one place, so the page and any chip say the same thing.
import { i18n } from "@/kit/i18n";
import type { StackActivity, StackActivityItem } from "@maipai/spec/stack/ts/stack-activity";

/** "5 min", "1 h 20 min", "40 s". Null in, empty out: the Stack says nothing it does not know. */
export function durationText(seconds: number | null): string {
  if (seconds === null) return "";
  if (seconds < 60) return i18n._({ id: "ui.{n} s", message: "{n} s", values: { n: seconds } });
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return i18n._({ id: "ui.{n} min", message: "{n} min", values: { n: minutes } });
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? i18n._({ id: "ui.{h} h", message: "{h} h", values: { h } }) : i18n._({ id: "ui.{h} h {m} min", message: "{h} h {m} min", values: { h, m } });
}

/** "42%, 7 min left" for a running item; the Stack's own numbers only. */
export function progressText(item: StackActivityItem): string {
  const parts: string[] = [];
  if (item.percent !== null) parts.push(`${item.percent}%`);
  if (item.eta_s !== null) parts.push(i18n._({ id: "ui.{time} left", message: "{time} left", values: { time: durationText(item.eta_s) } }));
  if (item.elapsed_s !== null && item.eta_s === null) parts.push(i18n._({ id: "ui.{time} so far", message: "{time} so far", values: { time: durationText(item.elapsed_s) } }));
  return parts.join(", ");
}

/** The one-line headline: "Making 1 thing, 2 waiting" or "Idle". */
export function activityHeadline(a: Pick<StackActivity, "running" | "queued">): string {
  const running = a.running.length;
  const waiting = a.queued.length;
  if (running === 0 && waiting === 0) return i18n._({ id: "ui.Idle. Nothing is running or waiting.", message: "Idle. Nothing is running or waiting." });
  const r = i18n._({ id: "ui.{count, plural, one {# job running} other {# jobs running}}", message: "{count, plural, one {# job running} other {# jobs running}}", values: { count: running } });
  if (waiting === 0) return r;
  return `${r}, ${i18n._({ id: "ui.{count} waiting", message: "{count} waiting", values: { count: waiting } })}`;
}

/** A feature's plain name by its role id: "Chat", "Voice", "Listening". Unknown roles are shown as written, capitalised. */
export function roleLabel(role: string | null): string {
  switch (role) {
    case "chat": return i18n._({ id: "ui.Chat", message: "Chat" });
    case "judge": return i18n._({ id: "ui.Safety check", message: "Safety check" });
    case "tts": return i18n._({ id: "ui.Voice", message: "Voice" });
    case "stt": return i18n._({ id: "ui.Listening", message: "Listening" });
    case "embed": return i18n._({ id: "ui.Memory search", message: "Memory search" });
    case "wakeword": return i18n._({ id: "ui.Wake word", message: "Wake word" });
    case "image": return i18n._({ id: "ui.Pictures", message: "Pictures" });
    case "video": return i18n._({ id: "ui.Video", message: "Video" });
    case "music": return i18n._({ id: "ui.Music", message: "Music" });
    case null: return "";
    default: return role.charAt(0).toUpperCase() + role.slice(1);
  }
}

/** The Stack writes "Finished in 1 seconds."; this says it through plural rules ("1 second") without changing what it means. */
export function outcomeText(outcome: string): string {
  const m = /^Finished in (\d+) (second|minute|hour)s?\.?$/.exec(outcome);
  if (!m) return outcome;
  const count = Number(m[1]);
  switch (m[2]) {
    case "second": return i18n._({ id: "ui.{count, plural, one {Finished in # second.} other {Finished in # seconds.}}", message: "{count, plural, one {Finished in # second.} other {Finished in # seconds.}}", values: { count } });
    case "minute": return i18n._({ id: "ui.{count, plural, one {Finished in # minute.} other {Finished in # minutes.}}", message: "{count, plural, one {Finished in # minute.} other {Finished in # minutes.}}", values: { count } });
    default: return i18n._({ id: "ui.{count, plural, one {Finished in # hour.} other {Finished in # hours.}}", message: "{count, plural, one {Finished in # hour.} other {Finished in # hours.}}", values: { count } });
  }
}

export const engineStateWord = (state: string): string => {
  switch (state) {
    case "loaded": return i18n._({ id: "ui.In memory", message: "In memory" });
    case "loading": return i18n._({ id: "ui.Loading", message: "Loading" });
    case "idle": return i18n._({ id: "ui.Idle", message: "Idle" });
    case "crashed": return i18n._({ id: "ui.Stopped unexpectedly", message: "Stopped unexpectedly" });
    default: return i18n._({ id: "ui.Off", message: "Off" });
  }
};

/** "Video generation (Boost)": the label, with the finer word when the Stack gave one. */
export function itemTitle(item: Pick<StackActivityItem, "label" | "detail">): string {
  return item.detail ? i18n._({ id: "ui.{label} ({detail})", message: "{label} ({detail})", values: { label: item.label, detail: item.detail } }) : item.label;
}

/** "Asked by MaiPai Home": the app that asked, never a person. Empty when the Stack did not say. */
export function sourceText(item: Pick<StackActivityItem, "source">): string {
  return item.source ? i18n._({ id: "ui.Asked by {source}", message: "Asked by {source}", values: { source: item.source } }) : "";
}
