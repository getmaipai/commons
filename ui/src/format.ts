// Shared formatters (spec: "Implementation reuse standards" > Shared
// functions). Pure string functions; tabular-figure styling is the
// caller's CSS, not this file's job.

import { i18n, kitLocaleTag } from "@/kit/i18n";

const notReported = () => i18n._({ id: "ui.Not reported", message: "Not reported" });

function trimmed(value: number, digits: number): string {
  const rounded = Number(value.toFixed(digits));
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(digits);
}

const BYTE_UNITS = ["B", "KB", "MB", "GB", "TB", "PB"] as const;

function byteMagnitude(bytes: number, digits = 1): { value: number; unit: (typeof BYTE_UNITS)[number] } {
  if (bytes === 0) return { value: 0, unit: "B" };
  const top = BYTE_UNITS.length - 1;
  // Under one byte the logarithm is negative; bytes is the smallest unit.
  let exponent = Math.max(0, Math.min(top, Math.floor(Math.log(Math.abs(bytes)) / Math.log(1024))));
  // Rounding can reach 1024 of the unit (1048575 B is 1024 KB), so promote when it does.
  while (exponent < top && Math.abs(Number((bytes / 1024 ** exponent).toFixed(digits))) >= 1024) exponent += 1;
  return { value: bytes / 1024 ** exponent, unit: BYTE_UNITS[exponent]! };
}

export function formatBytes(bytes: number | null, digits = 1): string {
  if (bytes === null || !Number.isFinite(bytes)) return notReported();
  if (bytes === 0) return "0 B";
  const { value, unit } = byteMagnitude(bytes, digits);
  return `${value.toLocaleString(kitLocaleTag(), { maximumFractionDigits: digits, useGrouping: false })} ${unit}`;
}

export function formatPercent(value: number | null): string {
  if (value === null) return notReported();
  const clamped = Math.min(100, Math.max(0, value));
  return clamped < 10 ? `${clamped.toFixed(1)}%` : `${Math.round(clamped)}%`;
}

const ONE_DECIMAL_RATE_UNITS = new Set(["Gbps", "Mbps"]);

export function formatRate(value: number | null, unit: "tok/s" | "req/s" | "Gbps" | "Mbps" | "ms"): string {
  if (value === null) return notReported();
  const number = ONE_DECIMAL_RATE_UNITS.has(unit) ? trimmed(value, 1) : String(Math.round(value));
  return `${number} ${unit}`;
}

export function formatDuration(seconds: number | null): string {
  if (seconds === null) return notReported();
  const whole = Math.max(0, Math.floor(seconds));
  if (whole < 60) return `${whole}s`;
  if (whole < 3600) return `${Math.floor(whole / 60)}m`;
  if (whole < 86400) {
    const hours = Math.floor(whole / 3600);
    const minutes = Math.floor((whole % 3600) / 60);
    return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
  }
  const days = Math.floor(whole / 86400);
  const hours = Math.floor((whole % 86400) / 3600);
  return hours === 0 ? `${days}d` : `${days}d ${hours}h`;
}

export function formatUsedOfTotal(used: number | null, total: number | null): string {
  if (used === null || total === null || total === 0) return notReported();
  const { unit, value: totalValue } = byteMagnitude(total);
  const exponent = BYTE_UNITS.indexOf(unit);
  const usedValue = used / 1024 ** exponent;
  return `${trimmed(usedValue, 1)} / ${trimmed(totalValue, 1)} ${unit}`;
}

export function formatVersion(current: string | null, available: string | null): string {
  if (current === null) return notReported();
  if (available && available !== current) return `v${current} → v${available}`;
  return `v${current}`;
}

export function absoluteTime(iso: string): string {
  return new Date(iso).toLocaleString(kitLocaleTag(), { dateStyle: "medium", timeStyle: "short" });
}

/** A tile value (21.5 degrees) in the person's language: decimal mark and grouping follow the active kit locale. A degree or percent unit hugs the number; any other unit follows a space. */
export function formatTileNumber(value: number, options: { unit?: string; maximumFractionDigits?: number } = {}): string {
  if (!Number.isFinite(value)) return notReported();
  const { unit = "", maximumFractionDigits = 1 } = options;
  const number = new Intl.NumberFormat(kitLocaleTag(), { maximumFractionDigits }).format(value);
  return unit === "" ? number : /^[°%]/.test(unit) ? `${number}${unit}` : `${number} ${unit}`;
}

/** A playback clock: "0:59", "12:40", "1:02:03". Floors to whole seconds; negative and non-finite values read "0:00". */
export function formatClock(seconds: number): string {
  const whole = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const rest = String(whole % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}
