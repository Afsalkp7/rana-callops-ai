"use client";

import { Activity, RefreshCw, SearchX, Webhook } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/feedback";
import { Select } from "@/components/ui/input";
import { Pagination, PAGE_SIZES } from "@/components/ui/pagination";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { deliveryColumns } from "@/features/deliveries/columns";
import { ACTIVE_POLL_MS, listPollInterval, useDeliveries } from "@/features/deliveries/hooks";
import { useWorkspaceContext } from "@/features/workspaces/workspace-context";
import { parseEnum, parsePositiveInt, useUrlState } from "@/hooks/use-url-state";
import { DELIVERY_STATUSES, type DeliveryStatus } from "@/lib/api/types";
import type { DeliveryFilters } from "@/lib/query/keys";
import { DELIVERY_STATUS_MAP } from "@/lib/utils/status";
import { formatNumber } from "@/lib/utils/format";

export function deliveryFiltersFromParams(params: URLSearchParams): DeliveryFilters {
  return {
    page: parsePositiveInt(params.get("page"), 1, 10_000),
    limit: (PAGE_SIZES as readonly number[]).includes(Number(params.get("limit"))) ? Number(params.get("limit")) : 25,
    status: parseEnum(params.get("status"), DELIVERY_STATUSES),
  };
}

/** S13 — Webhook deliveries. */
export function DeliveryList() {
  const { workspaceId, workspace } = useWorkspaceContext();
  const { params, update } = useUrlState();
  const filters = deliveryFiltersFromParams(params);
  const query = useDeliveries(workspaceId, filters);
  const polling = Boolean(listPollInterval(query.data));

  return (
    <PageContainer>
      <PageHeader
        title="Webhook deliveries"
        description="Signed call.completed deliveries to your configured endpoint, newest first."
        meta={
          <>
            {query.data ? (
              <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-label-md tabular-nums text-text-secondary">
                {formatNumber(query.data.pagination.total)} {filters.status ? "matching" : "total"}
              </span>
            ) : null}
            {!workspace.webhook.enabled ? (
              <span className="rounded-full bg-warning-container px-2.5 py-0.5 text-label-md text-on-warning-container">
                Webhook delivery is disabled — new events are skipped
              </span>
            ) : null}
          </>
        }
        actions={
          <Button variant="secondary" size="sm" onClick={() => query.refetch()} loading={query.isFetching}>
            {query.isFetching ? null : <RefreshCw className="size-3.5" aria-hidden />}
            Refresh
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <label htmlFor="delivery-status" className="mb-1.5 block text-label-md text-text-secondary">
            Status
          </label>
          <Select
            id="delivery-status"
            value={filters.status ?? ""}
            onChange={(e) => update({ status: e.target.value || null, page: null })}
            className="sm:w-52"
          >
            <option value="">All statuses</option>
            {DELIVERY_STATUSES.map((status) => (
              <option key={status} value={status}>
                {DELIVERY_STATUS_MAP[status].label}
              </option>
            ))}
          </Select>
        </div>
        {polling ? (
          <p className="flex items-center gap-1.5 text-body-sm text-text-secondary" role="status">
            <Activity className="size-4 text-info" aria-hidden />
            Deliveries in progress — refreshing every {ACTIVE_POLL_MS / 1000}s
          </p>
        ) : null}
      </div>

      <DataTable
        caption="Webhook deliveries"
        columns={deliveryColumns(workspaceId)}
        rows={query.data?.data}
        getRowKey={(d) => d.id}
        loading={query.isPending}
        error={query.error}
        onRetry={() => query.refetch()}
        retrying={query.isFetching}
        stale={query.isPlaceholderData}
        empty={
          filters.status ? (
            <EmptyState
              icon={SearchX}
              title={`No ${DELIVERY_STATUS_MAP[filters.status as DeliveryStatus].label.toLowerCase()} deliveries`}
              description="Choose a different status filter."
            />
          ) : (
            <EmptyState
              icon={Webhook}
              title="No webhook deliveries yet"
              description="A delivery is created for every completed call event received by this workspace."
            />
          )
        }
      />

      <Pagination
        meta={query.data?.pagination}
        onPageChange={(page) => update({ page })}
        onLimitChange={(limit) => update({ limit, page: null })}
        noun="deliveries"
        disabled={query.isFetching && query.isPlaceholderData}
      />
    </PageContainer>
  );
}
