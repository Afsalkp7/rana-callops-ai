"use client";

import { useState } from "react";
import { CalendarRange } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import {
  DATE_PRESETS,
  MAX_RANGE_DAYS,
  detectPreset,
  presetRange,
  todayUtc,
  validateRange,
  type DateRange,
} from "@/lib/utils/date-range";

/**
 * UTC date range picker: presets (Today, Last 7/30 days, This month) and a
 * custom range validated against the backend's 366-day limit.
 */
export function DateRangeControl({
  value,
  onChange,
  className,
}: {
  value: DateRange;
  onChange: (range: DateRange) => void;
  className?: string;
}) {
  const preset = detectPreset(value);
  const [customOpen, setCustomOpen] = useState(preset === "custom");
  const [draft, setDraft] = useState<DateRange>(value);
  const error = customOpen ? validateRange(draft) : null;
  const today = todayUtc();

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-wrap items-center gap-1 rounded-md border border-border bg-surface-muted p-0.5" role="group" aria-label="Date range (UTC)">
        {DATE_PRESETS.map((p) => {
          const active = !customOpen && preset === p.value;
          return (
            <button
              key={p.value}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setCustomOpen(false);
                const range = presetRange(p.value);
                setDraft(range);
                onChange(range);
              }}
              className={cn(
                "rounded px-3 py-1 text-label-md transition-colors duration-100",
                active ? "bg-surface text-text shadow-sm" : "text-text-secondary hover:text-text",
              )}
            >
              {p.label}
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={customOpen || preset === "custom"}
          aria-expanded={customOpen}
          onClick={() => {
            setDraft(value);
            setCustomOpen((v) => !v);
          }}
          className={cn(
            "inline-flex items-center gap-1.5 rounded px-3 py-1 text-label-md transition-colors duration-100",
            customOpen || preset === "custom" ? "bg-surface text-text shadow-sm" : "text-text-secondary hover:text-text",
          )}
        >
          <CalendarRange className="size-3.5" aria-hidden />
          Custom
        </button>
      </div>
      {customOpen ? (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!validateRange(draft)) onChange(draft);
          }}
        >
          <label className="flex flex-col gap-1 text-label-md text-text-secondary">
            From (UTC)
            <input
              type="date"
              value={draft.fromDate}
              max={today}
              onChange={(e) => setDraft((d) => ({ ...d, fromDate: e.target.value }))}
              className="h-9 rounded-md border border-border bg-surface px-2 font-mono text-mono-sm text-text"
              aria-invalid={Boolean(error) || undefined}
            />
          </label>
          <label className="flex flex-col gap-1 text-label-md text-text-secondary">
            To (UTC)
            <input
              type="date"
              value={draft.toDate}
              onChange={(e) => setDraft((d) => ({ ...d, toDate: e.target.value }))}
              className="h-9 rounded-md border border-border bg-surface px-2 font-mono text-mono-sm text-text"
              aria-invalid={Boolean(error) || undefined}
            />
          </label>
          <Button type="submit" size="sm" disabled={Boolean(error)}>
            Apply
          </Button>
          <p className={cn("w-full text-body-sm", error ? "text-error" : "text-text-muted")} role={error ? "alert" : undefined}>
            {error ?? `Inclusive UTC calendar dates, up to ${MAX_RANGE_DAYS} days.`}
          </p>
        </form>
      ) : null}
    </div>
  );
}
