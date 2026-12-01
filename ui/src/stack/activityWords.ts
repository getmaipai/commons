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
