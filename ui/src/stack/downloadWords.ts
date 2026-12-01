// DOWNLOADS-01. The words and sums behind the Downloads panel and its chip: one place, so the chip on every page and the panel say the same thing.
import { i18n } from "@/kit/i18n";
import type { StackDownload } from "./StackClient";
import { gb } from "./stackWords";

/** What is still being fetched: paused ones count as open but not as moving. */
export function downloadTotals(rows: readonly StackDownload[]): { open: number; moving: number; paused: number; percent: number } {
  const paused = rows.filter((r) => r.state === "paused").length;
  const total = rows.reduce((sum, r) => sum + r.totalBytes, 0);
  const done = rows.reduce((sum, r) => sum + Math.min(r.completedBytes, r.totalBytes || r.completedBytes), 0);
  const percent = total > 0 ? Math.min(100, Math.floor((done / total) * 100)) : 0;
  return { open: rows.length, moving: rows.length - paused, paused, percent };
}

/** "Downloading 2 of 3, 41%": two of the three open downloads are moving. All moving reads "Downloading 3, 41%"; all paused reads "3 paused". */
export function chipText(rows: readonly StackDownload[]): string {
  const t = downloadTotals(rows);
  if (t.open === 0) return "";
  if (t.moving === 0) return i18n._({ id: "ui.{count, plural, one {# download paused} other {# downloads paused}}", message: "{count, plural, one {# download paused} other {# downloads paused}}", values: { count: t.paused } });
  if (t.paused === 0) return i18n._({ id: "ui.Downloading {count}, {percent}%", message: "Downloading {count}, {percent}%", values: { count: t.open, percent: t.percent } });
  return i18n._({ id: "ui.Downloading {moving} of {open}, {percent}%", message: "Downloading {moving} of {open}, {percent}%", values: { moving: t.moving, open: t.open, percent: t.percent } });
}

/** "2.1 GB of 4.7 GB". */
export function sizeText(row: StackDownload): string {
  if (row.totalBytes <= 0) return gb(row.completedBytes);
  return i18n._({ id: "ui.{done} of {total}", message: "{done} of {total}", values: { done: gb(row.completedBytes), total: gb(row.totalBytes) } });
}

/** "42 MB/s", or an empty string when the Stack has no speed. */
export function speedText(row: StackDownload): string {
  if (row.state !== "running" || !row.bytesPerSecond || row.bytesPerSecond <= 0) return "";
  const mb = row.bytesPerSecond / 1_000_000;
  const speed = new Intl.NumberFormat(undefined, { maximumFractionDigits: mb < 10 ? 1 : 0 }).format(mb);
  return i18n._({ id: "ui.{speed} MB/s", message: "{speed} MB/s", values: { speed } });
}

/** "About 3 min left", or an empty string when it cannot be known. */
export function timeLeftText(row: StackDownload): string {
  if (row.state !== "running" || !row.bytesPerSecond || row.bytesPerSecond <= 0 || row.totalBytes <= row.completedBytes) return "";
  const seconds = Math.ceil((row.totalBytes - row.completedBytes) / row.bytesPerSecond);
  if (seconds < 60) return i18n._({ id: "ui.Under a minute left", message: "Under a minute left" });
  if (seconds < 3600) return i18n._({ id: "ui.About {count, plural, one {# min} other {# min}} left", message: "About {count, plural, one {# min} other {# min}} left", values: { count: Math.round(seconds / 60) } });
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  return i18n._({ id: "ui.About {hours} h {minutes} min left", message: "About {hours} h {minutes} min left", values: { hours, minutes } });
}
