"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { SERIES_COLORS } from "@/components/charts/colors";
import type { UsageDay } from "@/lib/api/types";
import { formatMinutesDecimal, formatNumber, secondsToMinutes } from "@/lib/utils/format";

const AXIS = { stroke: "#6e7977", fontSize: 11, fontFamily: "var(--font-geist-mono)" };
const GRID = "#e5e9e7";

function shortDate(date: string) {
  return date.slice(5); // MM-DD
}

interface Row {
  date: string;
  calls: number;
  minutes: number;
  inbound: number;
  outbound: number;
  seconds: number;
}

function toRows(history: UsageDay[]): Row[] {
  return history.map((d) => ({
    date: d.date,
    calls: d.totalCalls,
    minutes: secondsToMinutes(d.totalDurationSeconds) ?? 0,
    inbound: d.inboundCalls,
    outbound: d.outboundCalls,
    seconds: d.totalDurationSeconds,
  }));
}

interface TooltipBoxProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: unknown }>;
  label?: unknown;
  kind: "calls" | "minutes" | "split";
}

function TooltipBox({ active, payload, label, kind }: TooltipBoxProps) {
  if (!active || !payload?.length) return null;
  const row = payload[0]!.payload as Row;
  return (
    <div className="rounded-md border border-border bg-surface px-3 py-2 text-body-sm shadow-overlay">
      <p className="font-mono text-mono-sm text-text-muted">{String(label)} UTC</p>
      {kind === "calls" ? <p className="tabular-nums text-text">{formatNumber(row.calls)} calls</p> : null}
      {kind === "minutes" ? (
        <p className="tabular-nums text-text">{formatMinutesDecimal(row.seconds)} min</p>
      ) : null}
      {kind === "split" ? (
        <ul className="mt-0.5 space-y-0.5 tabular-nums text-text">
          <li className="flex items-center gap-2">
            <span className="size-2 rounded-sm" style={{ background: SERIES_COLORS.inbound }} aria-hidden />
            Inbound {formatNumber(row.inbound)}
          </li>
          <li className="flex items-center gap-2">
            <span className="size-2 rounded-sm" style={{ background: SERIES_COLORS.outbound }} aria-hidden />
            Outbound {formatNumber(row.outbound)}
          </li>
        </ul>
      ) : null}
    </div>
  );
}

function Frame({ height, children }: { height: number; children: React.ReactElement }) {
  return (
    <div style={{ height }} className="w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
}

const barSize = (n: number) => (n > 45 ? undefined : 28);

/** Single-series daily call volume. */
export function DailyVolumeChart({ history, height = 180 }: { history: UsageDay[]; height?: number }) {
  const rows = toRows(history);
  return (
    <Frame height={height}>
      <BarChart data={rows} margin={{ top: 8, right: 4, left: -16, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="date" tickFormatter={shortDate} tickLine={false} axisLine={false} tick={AXIS} minTickGap={12} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={AXIS} width={44} />
        <Tooltip cursor={{ fill: "rgba(13,148,136,0.08)" }} content={(p) => <TooltipBox active={p.active} payload={p.payload} label={p.label} kind="calls" />} />
        <Bar dataKey="calls" fill={SERIES_COLORS.single} radius={[4, 4, 0, 0]} maxBarSize={barSize(rows.length)} isAnimationActive={false} />
      </BarChart>
    </Frame>
  );
}

/** Single-series daily duration in minutes. */
export function DailyDurationChart({ history, height = 180 }: { history: UsageDay[]; height?: number }) {
  const rows = toRows(history);
  return (
    <Frame height={height}>
      <BarChart data={rows} margin={{ top: 8, right: 4, left: -16, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="date" tickFormatter={shortDate} tickLine={false} axisLine={false} tick={AXIS} minTickGap={12} />
        <YAxis tickLine={false} axisLine={false} tick={AXIS} width={44} />
        <Tooltip cursor={{ fill: "rgba(13,148,136,0.08)" }} content={(p) => <TooltipBox active={p.active} payload={p.payload} label={p.label} kind="minutes" />} />
        <Bar dataKey="minutes" fill={SERIES_COLORS.single} radius={[4, 4, 0, 0]} maxBarSize={barSize(rows.length)} isAnimationActive={false} />
      </BarChart>
    </Frame>
  );
}

/** Stacked inbound vs outbound with legend (identity never by colour alone). */
export function DirectionStackedChart({ history, height = 220 }: { history: UsageDay[]; height?: number }) {
  const rows = toRows(history);
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-wrap items-center gap-4 text-body-sm text-text-secondary" aria-label="Legend">
        <li className="flex items-center gap-2">
          <span className="size-2.5 rounded-sm" style={{ background: SERIES_COLORS.inbound }} aria-hidden />
          Inbound
        </li>
        <li className="flex items-center gap-2">
          <span className="size-2.5 rounded-sm" style={{ background: SERIES_COLORS.outbound }} aria-hidden />
          Outbound
        </li>
      </ul>
      <Frame height={height}>
        <BarChart data={rows} margin={{ top: 8, right: 4, left: -16, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="date" tickFormatter={shortDate} tickLine={false} axisLine={false} tick={AXIS} minTickGap={12} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={AXIS} width={44} />
          <Tooltip cursor={{ fill: "rgba(13,148,136,0.08)" }} content={(p) => <TooltipBox active={p.active} payload={p.payload} label={p.label} kind="split" />} />
          {/* 2px surface-coloured stroke separates stacked segments. */}
          <Bar dataKey="inbound" stackId="d" fill={SERIES_COLORS.inbound} stroke="#ffffff" strokeWidth={2} maxBarSize={barSize(rows.length)} isAnimationActive={false} />
          <Bar dataKey="outbound" stackId="d" fill={SERIES_COLORS.outbound} stroke="#ffffff" strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={barSize(rows.length)} isAnimationActive={false} />
        </BarChart>
      </Frame>
    </div>
  );
}

