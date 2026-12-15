"use client";

import { useMemo } from "react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/data-table";
import { ErrorState } from "@/components/ui/feedback";
import { MetricCard } from "@/components/ui/metric-card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { DateRangeControl } from "@/components/shared/date-range-control";
import { DailyDurationChart, DailyVolumeChart, DirectionStackedChart } from "@/components/charts";
import { useUsageHistory, useUsageSummary } from "@/features/usage/hooks";
import { useWorkspaceContext } from "@/features/workspaces/workspace-context";
import { useUrlState } from "@/hooks/use-url-state";
import type { UsageDay } from "@/lib/api/types";
import { formatRangeLabel, presetRange, validateRange, type DateRange } from "@/lib/utils/date-range";
import { formatDurationHuman, formatMinutes, formatMinutesDecimal, formatNumber } from "@/lib/utils/format";

export function rangeFromParams(params: URLSearchParams): DateRange {
  const candidate = { fromDate: params.get("from") ?? "", toDate: params.get("to") ?? "" };
  return validateRange(candidate) ? presetRange("last30") : candidate;
}

const DAY_COLUMNS: Column<UsageDay>[] = [
  { key: "date", header: "Date (UTC)", cell: (d) => <span className="font-mono text-mono-sm">{d.date}</span> },
  { key: "total", header: "Total calls", align: "right", cell: (d) => formatNumber(d.totalCalls) },
  { key: "inbound", header: "Inbound", align: "right", cell: (d) => formatNumber(d.inboundCalls) },
  { key: "outbound", header: "Outbound", align: "right", cell: (d) => formatNumber(d.outboundCalls) },
  { key: "seconds", header: "Duration (seconds)", align: "right", cell: (d) => formatNumber(d.totalDurationSeconds) },
  { key: "minutes", header: "Duration (minutes)", align: "right", cell: (d) => formatMinutesDecimal(d.totalDurationSeconds) },
];

/** S12 — Usage analytics. All aggregation is by UTC calendar date (backend rule). */
export function UsageAnalytics() {
  const { workspaceId } = useWorkspaceContext();
  const { params, update } = useUrlState();
  const range = rangeFromParams(params);

  const summary = useUsageSummary(workspaceId, range);
  const history = useUsageHistory(workspaceId, range);
  const rowsDesc = useMemo(() => (history.data ? [...history.data].reverse() : undefined), [history.data]);

  const chart = (render: (data: UsageDay[]) => React.ReactNode, height = 200) =>
    history.isPending ? (
      <Skeleton className="h-[200px] w-full" />
    ) : history.isLoadingError ? (
      <ErrorState error={history.error} onRetry={() => history.refetch()} compact />
    ) : (
      <div style={{ minHeight: height }}>{render(history.data)}</div>
    );

  return (
    <PageContainer>
      <PageHeader
        title="Usage analytics"
        description="Daily call volume and duration aggregated by UTC calendar date."
        meta={<span className="font-mono text-mono-sm text-text-muted">{formatRangeLabel(range)}</span>}
      />

      <DateRangeControl value={range} onChange={(r) => update({ from: r.fromDate, to: r.toDate })} />

      {summary.isLoadingError ? (
        <Card>
          <ErrorState error={summary.error} onRetry={() => summary.refetch()} retrying={summary.isFetching} compact />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <MetricCard label="Total calls" value={formatNumber(summary.data?.totalCalls)} loading={summary.isPending} />
          <MetricCard label="Total duration" value={formatMinutes(summary.data?.totalDurationSeconds)} loading={summary.isPending} />
          <MetricCard
            label="Average duration"
            value={formatDurationHuman(summary.data?.averageDurationSeconds)}
            loading={summary.isPending}
          />
          <MetricCard label="Inbound calls" value={formatNumber(summary.data?.inboundCalls)} loading={summary.isPending} />
          <MetricCard label="Outbound calls" value={formatNumber(summary.data?.outboundCalls)} loading={summary.isPending} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Daily call volume" description="Completed calls per UTC day" />
          <CardBody>{chart((d) => <DailyVolumeChart history={d} height={200} />)}</CardBody>
        </Card>
        <Card>
          <CardHeader title="Daily call duration" description="Minutes per UTC day" />
          <CardBody>{chart((d) => <DailyDurationChart history={d} height={200} />)}</CardBody>
        </Card>
      </div>
      <Card>
        <CardHeader title="Inbound vs outbound" description="Stacked daily calls by direction (UTC)" />
        <CardBody>{chart((d) => <DirectionStackedChart history={d} height={240} />, 270)}</CardBody>
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="font-headline text-headline-md text-text">Daily usage</h2>
        <DataTable
          caption="Daily usage by UTC date"
          columns={DAY_COLUMNS}
          rows={rowsDesc}
          getRowKey={(d) => d.date}
          loading={history.isPending}
          error={history.error}
          onRetry={() => history.refetch()}
          className="max-h-[520px] overflow-y-auto"
        />
      </section>
    </PageContainer>
  );
}
