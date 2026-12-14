/**
 * Shared display formatting. Every helper returns EMPTY_VALUE for
 * null/undefined/invalid input so the UI never renders "undefined",
 * "NaN", "null" or "Invalid Date".
 */

export const EMPTY_VALUE = "—";

const numberFormatter = new Intl.NumberFormat("en-US");
const decimalFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function toDate(value: string | Date | null | undefined): Date | null {
  if (value === null || value === undefined || value === "") return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function pad(n: number): string {
  return n.toString().padStart(2, "0");
}

/** 2026-12-14 11:42:10 UTC */
export function formatDateTimeUtc(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return EMPTY_VALUE;
  const iso = date.toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 19)} UTC`;
}

/** 2026-12-14 11:42 UTC */
export function formatDateTimeShortUtc(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return EMPTY_VALUE;
  const iso = date.toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}

/** 2026-12-14 */
export function formatDateUtc(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return EMPTY_VALUE;
  return date.toISOString().slice(0, 10);
}

/** 03m 42s, 1h 02m 03s */
export function formatDuration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return EMPTY_VALUE;
  }
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${pad(m)}m ${pad(s)}s`;
  return `${pad(m)}m ${pad(s)}s`;
}

/** Seconds to minutes with one decimal: 4,494.0 */
export function secondsToMinutes(seconds: number | null | undefined): number | null {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return null;
  return Math.round((seconds / 60) * 10) / 10;
}

/** "4,494 min" — whole minutes for KPI display. */
export function formatMinutes(seconds: number | null | undefined): string {
  const minutes = secondsToMinutes(seconds);
  if (minutes === null) return EMPTY_VALUE;
  return `${numberFormatter.format(Math.round(minutes))} min`;
}

/** "189.0" — minutes with one decimal for tables. */
export function formatMinutesDecimal(seconds: number | null | undefined): string {
  const minutes = secondsToMinutes(seconds);
  if (minutes === null) return EMPTY_VALUE;
  return decimalFormatter.format(minutes);
}

/** "2 h 5 min", "3 min 42 s", "45 s" */
export function formatDurationHuman(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return EMPTY_VALUE;
  }
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return m > 0 ? `${h} h ${m} min` : `${h} h`;
  if (m > 0) return s > 0 ? `${m} min ${s} s` : `${m} min`;
  return `${s} s`;
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return EMPTY_VALUE;
  return numberFormatter.format(value);
}

/** 5,000 ms */
export function formatMs(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return EMPTY_VALUE;
  return `${numberFormatter.format(value)} ms`;
}

/** Compact milliseconds: 500ms, 5s, 2m 30s */
export function formatMsCompact(value: number): string {
  if (!Number.isFinite(value) || value < 0) return EMPTY_VALUE;
  if (value < 1000) return `${value}ms`;
  const seconds = value / 1000;
  if (seconds < 60) return `${Number.isInteger(seconds) ? seconds : seconds.toFixed(1)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  if (m < 60) return s ? `${m}m ${s}s` : `${m}m`;
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return rm ? `${h}h ${rm}m` : `${h}h`;
}

/** Phone numbers are shown as received (E.164 or provider format). */
export function formatPhone(value: string | null | undefined): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : EMPTY_VALUE;
}

export function formatText(value: string | null | undefined): string {
  const trimmed = typeof value === "string" ? value.trim() : "";
  return trimmed ? trimmed : EMPTY_VALUE;
}

/** Truncate a long identifier for compact display: abcdef12…9f3c */
export function truncateId(value: string | null | undefined, head = 8, tail = 4): string {
  if (!value) return EMPTY_VALUE;
  if (value.length <= head + tail + 1) return value;
  return `${value.slice(0, head)}…${value.slice(-tail)}`;
}

/** Relative time: "in 12s", "5m ago". */
export function formatRelative(value: string | Date | null | undefined, now: Date = new Date()): string {
  const date = toDate(value);
  if (!date) return EMPTY_VALUE;
  const diffMs = date.getTime() - now.getTime();
  const abs = Math.abs(diffMs);
  let label: string;
  if (abs < 1000) return "now";
  if (abs < 60_000) label = `${Math.round(abs / 1000)}s`;
  else if (abs < 3_600_000) label = `${Math.round(abs / 60_000)}m`;
  else if (abs < 86_400_000) label = `${Math.round(abs / 3_600_000)}h`;
  else label = `${Math.round(abs / 86_400_000)}d`;
  return diffMs > 0 ? `in ${label}` : `${label} ago`;
}

/** Difference between two timestamps in seconds, or null if either is invalid. */
export function secondsBetween(
  start: string | Date | null | undefined,
  end: string | Date | null | undefined,
): number | null {
  const a = toDate(start);
  const b = toDate(end);
  if (!a || !b) return null;
  return Math.round((b.getTime() - a.getTime()) / 1000);
}

export function initials(firstName?: string | null, lastName?: string | null): string {
  const a = firstName?.trim()?.[0] ?? "";
  const b = lastName?.trim()?.[0] ?? "";
  const result = `${a}${b}`.toUpperCase();
  return result || "?";
}

export function fullName(firstName?: string | null, lastName?: string | null): string {
  const name = [firstName, lastName].filter((p) => p && p.trim()).join(" ").trim();
  return name || EMPTY_VALUE;
}

export function percent(part: number, total: number): number {
  if (!total || !Number.isFinite(part) || !Number.isFinite(total)) return 0;
  return Math.round((part / total) * 1000) / 10;
}
