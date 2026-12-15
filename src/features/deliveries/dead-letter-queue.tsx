"use client";

import Link from "next/link";
import { CheckCircle2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/feedback";
import { MetricCard } from "@/components/ui/metric-card";
import { Pagination, PAGE_SIZES } from "@/components/ui/pagination";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { HttpStatus, TargetUrl } from "@/features/deliveries/columns";
import { useDeadLetters } from "@/features/deliveries/hooks";
import { ReplayButton } from "@/features/deliveries/replay-dialog";
import { useWorkspaceContext } from "@/features/workspaces/workspace-context";
import { parsePositiveInt, useUrlState } from "@/hooks/use-url-state";
import type { Delivery } from "@/lib/api/types";
import { workspacePaths } from "@/lib/navigation";
import { EMPTY_VALUE, formatDateTimeUtc, formatNumber, truncateId } from "@/lib/utils/format";

function columns(workspaceId: string): Column<Delivery>[] {
  const p = workspacePaths(workspaceId);
  return [
    {
      key: "id",
      header: "Delivery ID",
      cell: (d) => (
        <Link href={p.delivery(d.id)} className="font-mono text-mono-sm text-primary hover:underline" title={d.deliveryId}>
          {truncateId(d.deliveryId)}
        </Link>
      ),
    },
    { key: "event", header: "Event type", cell: (d) => <code className="font-mono text-mono-sm">{d.eventType}</code> },
    { key: "target", header: "Target URL", cell: (d) => <TargetUrl url={d.targetUrl} /> },
    {
      key: "attempts",
      header: "Attempts exhausted",
      cell: (d) => (
        <span className="font-mono text-mono-sm">
          {d.attempts}/{d.maxAttempts}
        </span>
      ),
    },
    { key: "http", header: "Last HTTP", cell: (d) => <HttpStatus value={d.lastHttpStatus} /> },
    {
      key: "error",
      header: "Failure reason",
      cell: (d) => (
        <span className="block max-w-[220px] truncate text-error" title={d.lastError ?? undefined}>
          {d.lastError ?? EMPTY_VALUE}
        </span>
      ),
    },
    {
      key: "failed",
      header: "Failed at",
      cell: (d) => <span className="whitespace-nowrap font-mono text-mono-sm">{formatDateTimeUtc(d.deadLetteredAt)}</span>,
    },
    { key: "replays", header: "Replays", align: "right", cell: (d) => formatNumber(d.replayCount) },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      align: "right",
      cell: (d) => (
        <div className="flex items-center justify-end gap-2">
          <Link href={p.delivery(d.id)} className="whitespace-nowrap text-label-md text-primary hover:underline">
            Details<span className="sr-only"> for delivery {d.deliveryId}</span>
          </Link>
          <ReplayButton workspaceId={workspaceId} delivery={d} size="sm" variant="secondary" />
        </div>
      ),
    },
  ];
}

/** S15 — Dead letter queue. Single-delivery replay only (no bulk replay). */
export function DeadLetterQueue() {
  const { workspaceId } = useWorkspaceContext();
  const { params, update } = useUrlState();
  const filters = {
    page: parsePositiveInt(params.get("page"), 1, 10_000),
    limit: (PAGE_SIZES as readonly number[]).includes(Number(params.get("limit"))) ? Number(params.get("limit")) : 25,
  };
  const query = useDeadLetters(workspaceId, filters);

  return (
    <PageContainer>
      <PageHeader
        title="Dead letter queue"
        description="Deliveries that exhausted every retry attempt. Inspect the failure, fix the receiving endpoint, then replay."
        actions={
          <Button variant="secondary" size="sm" onClick={() => query.refetch()} loading={query.isFetching}>
            {query.isFetching ? null : <RefreshCw className="size-3.5" aria-hidden />}
            Refresh
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          label="Dead-letter deliveries"
          value={formatNumber(query.data?.pagination.total)}
          loading={query.isPending}
          hint="Awaiting manual replay"
        />
      </div>

      <DataTable
        caption="Dead-letter deliveries"
        columns={columns(workspaceId)}
        rows={query.data?.data}
        getRowKey={(d) => d.id}
        loading={query.isPending}
        error={query.error}
        onRetry={() => query.refetch()}
        retrying={query.isFetching}
        stale={query.isPlaceholderData}
        empty={
          <EmptyState
            icon={CheckCircle2}
            title="No dead-letter deliveries"
            description="Every webhook delivery in this workspace has either succeeded or is still being retried."
          />
        }
      />

      <Pagination
        meta={query.data?.pagination}
        onPageChange={(page) => update({ page })}
        onLimitChange={(limit) => update({ limit, page: null })}
        noun="dead-letter deliveries"
        disabled={query.isFetching && query.isPlaceholderData}
      />
    </PageContainer>
  );
}
