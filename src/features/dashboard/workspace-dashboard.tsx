"use client";

import { useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { OctagonAlert, PhoneOff, RefreshCw, Webhook } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { MetricCard } from "@/components/ui/metric-card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { PageContainer, PageHeader, SectionHeading } from "@/components/layout/page-header";
import { DailyDurationChart, DailyVolumeChart, SERIES_COLORS } from "@/components/charts";
import { useCalls } from "@/features/calls/hooks";
import { callColumns } from "@/features/calls/columns";
import { deliveryColumns } from "@/features/deliveries/columns";
import { useDeliveries } from "@/features/deliveries/hooks";
import { useUsageHistory, useUsageSummary } from "@/features/usage/hooks";
import { useDeadLetterCount } from "@/features/workspaces/hooks";
import { useWorkspaceContext } from "@/features/workspaces/workspace-context";
import { useSession } from "@/providers/session-provider";
import { workspacePaths } from "@/lib/navigation";
import { presetRange, formatRangeLabel, type DatePreset } from "@/lib/utils/date-range";
import { formatDurationHuman, formatMinutes, formatNumber, percent } from "@/lib/utils/format";
import type { UsageSummary } from "@/lib/api/types";

const DASHBOARD_PRESETS: { value: Exclude<DatePreset, "custom">; label: string }[] = [
  { value: "last30", label: "Last 30 days (UTC)" },
  { value: "last7", label: "Last 7 days (UTC)" },
  { value: "thisMonth", label: "This month (UTC)" },
  { value: "today", label: "Today (UTC)" },
];

function DirectionSplit({ summary }: { summary: UsageSummary }) {
  const total = summary.inboundCalls + summary.outboundCalls;
  const inPct = percent(summary.inboundCalls, total);
  const outPct = total ? Math.round((100 - inPct) * 10) / 10 : 0;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-body-sm">
        <span className="flex items-center gap-2">
          <span className="size-2.5 rounded-sm" style={{ background: SERIES_COLORS.inbound }} aria-hidden />
          Inbound ({inPct}%)
        </span>
        <span className="font-mono text-mono-sm tabular-nums">{formatNumber(summary.inboundCalls)}</span>
      </div>
      <div
        className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-surface-strong"
        role="img"
        aria-label={`Inbound ${inPct} percent, outbound ${outPct} percent`}
      >
        {total ? (
          <>
            <div style={{ width: `${inPct}%`, background: SERIES_COLORS.inbound }} />
            <div style={{ width: `${outPct}%`, background: SERIES_COLORS.outbound }} />
          </>
        ) : null}
      </div>
      <div className="flex items-center justify-between text-body-sm">
        <span className="flex items-center gap-2">
          <span className="size-2.5 rounded-sm" style={{ background: SERIES_COLORS.outbound }} aria-hidden />
          Outbound ({outPct}%)
        </span>
        <span className="font-mono text-mono-sm tabular-nums">{formatNumber(summary.outboundCalls)}</span>
      </div>
    </div>
  );
}

/** S09 — Workspace dashboard (customer and platform admin). */
export function WorkspaceDashboard() {
  const { workspaceId, workspace } = useWorkspaceContext();
  const { user, isAdmin } = useSession();
  const queryClient = useQueryClient();
  const [preset, setPreset] = useState<Exclude<DatePreset, "custom">>("last30");
  const range = presetRange(preset);
  const p = workspacePaths(workspaceId);

  const summary = useUsageSummary(workspaceId, range);
  const history = useUsageHistory(workspaceId, range);
  const calls = useCalls(workspaceId, { page: 1, limit: 5 });
  const deliveries = useDeliveries(workspaceId, { page: 1, limit: 5 });
  const deadLetters = useDeadLetterCount(workspaceId);

  const refreshing = summary.isFetching || history.isFetching || calls.isFetching || deliveries.isFetching;
  const refresh = () => {
    for (const key of ["usage-summary", "usage-history", "calls", "deliveries", "dead-letters", "workspace"]) {
      void queryClient.invalidateQueries({ queryKey: [key, workspaceId] });
    }
  };

  const noCallsEver = calls.data?.pagination.total === 0;

  return (
    <PageContainer>
      <PageHeader
        title={workspace.name}
        description={
          isAdmin
            ? "Workspace operations overview: completed call events, UTC usage and webhook delivery health."
            : `Welcome back, ${user.firstName}. Monitor completed call events, UTC usage, and webhook delivery health.`
        }
        actions={
          <>
            <label className="sr-only" htmlFor="dashboard-range">
              Date range
            </label>
            <select
              id="dashboard-range"
              value={preset}
              onChange={(e) => setPreset(e.target.value as Exclude<DatePreset, "custom">)}
              className="h-8 rounded-md border border-border bg-surface px-2 text-label-md text-text"
            >
              {DASHBOARD_PRESETS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <Button variant="secondary" size="sm" onClick={refresh} loading={refreshing}>
              {refreshing ? null : <RefreshCw className="size-3.5" aria-hidden />}
              Refresh
            </Button>
          </>
        }
      />

      {summary.isLoadingError ? (
        <Card>
          <ErrorState error={summary.error} onRetry={() => summary.refetch()} retrying={summary.isFetching} compact />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <MetricCard label="Total calls" value={formatNumber(summary.data?.totalCalls)} loading={summary.isPending} />
          <MetricCard
            label="Total call duration"
            value={formatMinutes(summary.data?.totalDurationSeconds)}
            loading={summary.isPending}
          />
          <MetricCard label="Inbound calls" value={formatNumber(summary.data?.inboundCalls)} loading={summary.isPending} />
          <MetricCard label="Outbound calls" value={formatNumber(summary.data?.outboundCalls)} loading={summary.isPending} />
          <MetricCard
            label="Average call duration"
            value={formatDurationHuman(summary.data?.averageDurationSeconds)}
            loading={summary.isPending}
          />
        </div>
      )}
      <p className="-mt-3 text-body-sm text-text-muted">{formatRangeLabel(range)} · aggregated by UTC calendar date</p>

      {deadLetters.data ? (
        <DeadLetterBanner count={deadLetters.data} href={p.deadLetter} />
      ) : null}

      {noCallsEver ? (
        <Card>
          <EmptyState
            icon={Webhook}
            title="No call events received yet"
            description={
              <>
                Send your first <code className="font-mono text-mono-sm">call.completed</code> event to{" "}
                <code className="font-mono text-mono-sm">POST /api/v1/webhooks/provider/call-completed</code> to start
                tracking usage and webhook deliveries.
              </>
            }
            action={
              <Button asChild>
                <Link href={p.integrations}>Open integration guide</Link>
              </Button>
            }
          />
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Daily call volume" description="Calls per UTC day" />
          <CardBody>
            {history.isPending ? (
              <Skeleton className="h-[180px]" />
            ) : history.isLoadingError ? (
              <ErrorState error={history.error} onRetry={() => history.refetch()} compact />
            ) : (
              <DailyVolumeChart history={history.data} />
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Daily usage duration" description="Minutes per UTC day" />
          <CardBody>
            {history.isPending ? (
              <Skeleton className="h-[180px]" />
            ) : history.isLoadingError ? (
              <ErrorState error={history.error} onRetry={() => history.refetch()} compact />
            ) : (
              <DailyDurationChart history={history.data} />
            )}
          </CardBody>
        </Card>
        <Card className="flex flex-col">
          <CardHeader title="Inbound vs outbound" />
          <CardBody className="flex flex-1 flex-col justify-between gap-4">
            {summary.data ? <DirectionSplit summary={summary.data} /> : <Skeleton className="h-20" />}
            <div className="flex items-center justify-between border-t border-divider pt-3">
              <span className="text-label-md text-text-secondary">Webhook status</span>
              <StatusBadge domain="webhook" value={workspace.webhook.enabled} />
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="flex min-w-0 flex-col gap-3">
          <SectionHeading
            title="Recent calls"
            action={
              <Link href={p.calls} className="text-label-md text-primary hover:underline">
                View all
              </Link>
            }
          />
          <DataTable
            caption="Recent calls"
            columns={callColumns(workspaceId, "compact")}
            rows={calls.data?.data}
            getRowKey={(c) => c.id}
            loading={calls.isPending}
            error={calls.error}
            onRetry={() => calls.refetch()}
            empty={<EmptyState icon={PhoneOff} title="No calls yet" />}
          />
        </section>
        <section className="flex min-w-0 flex-col gap-3">
          <SectionHeading
            title="Recent webhook deliveries"
            action={
              <Link href={p.deliveries} className="text-label-md text-primary hover:underline">
                View all
              </Link>
            }
          />
          <DataTable
            caption="Recent webhook deliveries"
            columns={deliveryColumns(workspaceId, "compact")}
            rows={deliveries.data?.data}
            getRowKey={(d) => d.id}
            loading={deliveries.isPending}
            error={deliveries.error}
            onRetry={() => deliveries.refetch()}
            empty={<EmptyState icon={Webhook} title="No deliveries yet" />}
          />
        </section>
      </div>
    </PageContainer>
  );
}

function DeadLetterBanner({ count, href }: { count: number; href: string }) {
  return (
    <div className="flex flex-col justify-between gap-3 rounded-lg border border-error/50 bg-error-container px-5 py-3.5 sm:flex-row sm:items-center" role="status">
      <div className="flex items-center gap-3">
        <OctagonAlert className="size-5 shrink-0 text-error" aria-hidden />
        <p className="text-label-lg tabular-nums text-on-error-container">
          {formatNumber(count)} dead-letter {count === 1 ? "delivery requires" : "deliveries require"} attention in this
          workspace.
        </p>
      </div>
      <Button asChild size="sm" variant="danger">
        <Link href={href}>Open dead-letter queue</Link>
      </Button>
    </div>
  );
}
