"use client";

import { useCallback } from "react";
import { PhoneOff, SearchX, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/feedback";
import { SearchInput, Select } from "@/components/ui/input";
import { Pagination, PAGE_SIZES } from "@/components/ui/pagination";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { callColumns } from "@/features/calls/columns";
import { useCalls } from "@/features/calls/hooks";
import { useWorkspaceContext } from "@/features/workspaces/workspace-context";
import { useSearchDraft } from "@/hooks/use-search-draft";
import { parseEnum, parsePositiveInt, useUrlState } from "@/hooks/use-url-state";
import { CALL_DIRECTIONS } from "@/lib/api/types";
import type { CallFilters } from "@/lib/query/keys";
import { isIsoDate, utcEndOfDayIso, utcStartOfDayIso } from "@/lib/utils/date-range";
import { formatNumber } from "@/lib/utils/format";

/** Build backend filters from URL params. Dates are inclusive UTC days. */
export function callFiltersFromParams(params: URLSearchParams): CallFilters & { from?: string; to?: string } {
  const from = isIsoDate(params.get("from")) ? params.get("from")! : undefined;
  const to = isIsoDate(params.get("to")) ? params.get("to")! : undefined;
  const search = params.get("search")?.trim().slice(0, 150) || undefined;
  return {
    page: parsePositiveInt(params.get("page"), 1, 10_000),
    limit: (PAGE_SIZES as readonly number[]).includes(Number(params.get("limit"))) ? Number(params.get("limit")) : 25,
    search,
    direction: parseEnum(params.get("direction"), CALL_DIRECTIONS),
    fromDate: from ? utcStartOfDayIso(from) : undefined,
    toDate: to ? utcEndOfDayIso(to) : undefined,
    from,
    to,
  };
}

/** S10 — Call history. */
export function CallHistory() {
  const { workspaceId, workspace } = useWorkspaceContext();
  const { params, update } = useUrlState();
  const { from, to, ...filters } = callFiltersFromParams(params);

  const commitSearch = useCallback((search: string | null) => update({ search, page: null }), [update]);
  const search = useSearchDraft(filters.search, commitSearch);

  const rangeError = from && to && from > to ? "The start date must be on or before the end date." : null;
  const query = useCalls(workspaceId, rangeError ? { ...filters, fromDate: undefined, toDate: undefined } : filters);
  const hasFilters = Boolean(filters.search || filters.direction || from || to);

  return (
    <PageContainer>
      <PageHeader
        title="Call history"
        description={`Completed call events ingested for ${workspace.name}. All timestamps are in UTC.`}
        meta={
          query.data ? (
            <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-label-md tabular-nums text-text-secondary">
              {formatNumber(query.data.pagination.total)} {hasFilters ? "matching" : "total"} records
            </span>
          ) : null
        }
      />

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 lg:flex-row lg:items-end">
        <div className="flex-1 lg:max-w-sm">
          <label htmlFor="call-search" className="mb-1.5 block text-label-md text-text-secondary">
            Search
          </label>
          <SearchInput
            id="call-search"
            placeholder="External call ID or phone number"
            value={search.draft}
            maxLength={150}
            onChange={(e) => search.setDraft(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="call-direction" className="mb-1.5 block text-label-md text-text-secondary">
            Direction
          </label>
          <Select
            id="call-direction"
            value={filters.direction ?? ""}
            onChange={(e) => update({ direction: e.target.value || null, page: null })}
            className="lg:w-40"
          >
            <option value="">All directions</option>
            <option value="inbound">Inbound</option>
            <option value="outbound">Outbound</option>
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5 text-label-md text-text-secondary">
            Completed from (UTC)
            <input
              type="date"
              value={from ?? ""}
              onChange={(e) => update({ from: e.target.value || null, page: null })}
              className="h-9 rounded-md border border-border bg-surface px-2 font-mono text-mono-sm text-text"
              aria-invalid={Boolean(rangeError) || undefined}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-label-md text-text-secondary">
            Completed to (UTC)
            <input
              type="date"
              value={to ?? ""}
              onChange={(e) => update({ to: e.target.value || null, page: null })}
              className="h-9 rounded-md border border-border bg-surface px-2 font-mono text-mono-sm text-text"
              aria-invalid={Boolean(rangeError) || undefined}
            />
          </label>
        </div>
        {hasFilters ? (
          <Button
            variant="ghost"
            onClick={() => {
              search.clear();
              update({ search: null, direction: null, from: null, to: null, page: null });
            }}
          >
            <X className="size-4" aria-hidden />
            Clear
          </Button>
        ) : null}
      </div>
      {rangeError ? (
        <p className="-mt-3 text-body-sm text-error" role="alert">
          {rangeError} The date filter is ignored until it is corrected.
        </p>
      ) : null}

      <DataTable
        caption="Call history"
        columns={callColumns(workspaceId)}
        rows={query.data?.data}
        getRowKey={(c) => c.id}
        loading={query.isPending}
        error={query.error}
        onRetry={() => query.refetch()}
        retrying={query.isFetching}
        stale={query.isPlaceholderData}
        empty={
          hasFilters ? (
            <EmptyState icon={SearchX} title="No calls match these filters" description="Adjust the search, direction, or date range." />
          ) : (
            <EmptyState
              icon={PhoneOff}
              title="No calls yet"
              description="Completed calls appear here once your provider sends call.completed events."
            />
          )
        }
      />

      <Pagination
        meta={query.data?.pagination}
        onPageChange={(page) => update({ page })}
        onLimitChange={(limit) => update({ limit, page: null })}
        noun="calls"
        disabled={query.isFetching}
      />
    </PageContainer>
  );
}
