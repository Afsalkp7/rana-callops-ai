/**
 * UTC calendar-date helpers. The backend aggregates usage by UTC date
 * (YYYY-MM-DD) and rejects ranges spanning more than 366 days.
 */

export const MAX_RANGE_DAYS = 366;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

export type DatePreset = "today" | "last7" | "last30" | "thisMonth" | "custom";

export const DATE_PRESETS: { value: Exclude<DatePreset, "custom">; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "last7", label: "Last 7 days" },
  { value: "last30", label: "Last 30 days" },
  { value: "thisMonth", label: "This month" },
];

export interface DateRange {
  fromDate: string;
  toDate: string;
}

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function toUtcDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function todayUtc(now: Date = new Date()): string {
  return toUtcDateString(now);
}

function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return toUtcDateString(date);
}

export function presetRange(preset: Exclude<DatePreset, "custom">, now: Date = new Date()): DateRange {
  const today = todayUtc(now);
  switch (preset) {
    case "today":
      return { fromDate: today, toDate: today };
    case "last7":
      return { fromDate: addDays(today, -6), toDate: today };
    case "last30":
      return { fromDate: addDays(today, -29), toDate: today };
    case "thisMonth":
      return { fromDate: `${today.slice(0, 7)}-01`, toDate: today };
  }
}

/** Inclusive number of calendar days in the range. */
export function rangeLengthDays(range: DateRange): number {
  const from = new Date(`${range.fromDate}T00:00:00.000Z`).getTime();
  const to = new Date(`${range.toDate}T00:00:00.000Z`).getTime();
  return Math.round((to - from) / DAY_MS) + 1;
}

/** Returns an error message, or null when the range is acceptable to the backend. */
export function validateRange(range: Partial<DateRange>): string | null {
  if (!isIsoDate(range.fromDate) || !isIsoDate(range.toDate)) {
    return "Select a valid start and end date.";
  }
  if (range.fromDate > range.toDate) {
    return "The start date must be on or before the end date.";
  }
  if (rangeLengthDays(range as DateRange) > MAX_RANGE_DAYS) {
    return `The date range cannot exceed ${MAX_RANGE_DAYS} days.`;
  }
  return null;
}

/** Detect which preset (if any) matches the range. */
export function detectPreset(range: DateRange, now: Date = new Date()): DatePreset {
  for (const { value } of DATE_PRESETS) {
    const candidate = presetRange(value, now);
    if (candidate.fromDate === range.fromDate && candidate.toDate === range.toDate) return value;
  }
  return "custom";
}

/** Start of a UTC day as a full ISO timestamp (inclusive lower bound). */
export function utcStartOfDayIso(isoDate: string): string {
  return `${isoDate}T00:00:00.000Z`;
}

/** End of a UTC day as a full ISO timestamp (inclusive upper bound). */
export function utcEndOfDayIso(isoDate: string): string {
  return `${isoDate}T23:59:59.999Z`;
}

export function formatRangeLabel(range: DateRange): string {
  if (range.fromDate === range.toDate) return `${range.fromDate} (UTC)`;
  return `${range.fromDate} → ${range.toDate} (UTC)`;
}
