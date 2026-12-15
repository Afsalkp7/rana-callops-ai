"use client";

import { useCallback } from "react";
import Link from "next/link";
import { Building2, Plus, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/feedback";
import { SearchInput } from "@/components/ui/input";
import { Pagination, PAGE_SIZES } from "@/components/ui/pagination";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { useWorkspaces } from "@/features/workspaces/hooks";
import { workspaceColumns } from "@/features/workspaces/workspace-columns";
import { useSearchDraft } from "@/hooks/use-search-draft";
import { parsePositiveInt, useUrlState } from "@/hooks/use-url-state";
import { formatNumber } from "@/lib/utils/format";

/** S04 — All workspaces. Search and pagination live in the URL. */
export function WorkspaceList() {
  const { params, update } = useUrlState();
  const page = parsePositiveInt(params.get("page"), 1, 10_000);
  const limit = (PAGE_SIZES as readonly number[]).includes(Number(params.get("limit"))) ? Number(params.get("limit")) : 10;
  const search = params.get("search")?.trim().slice(0, 100) || undefined;

  const commitSearch = useCallback((value: string | null) => update({ search: value, page: null }), [update]);
  const { draft, setDraft } = useSearchDraft(search, commitSearch);

  const query = useWorkspaces({ page, limit, search });

  return (
    <PageContainer>
      <PageHeader
        title="Workspaces"
        description="All customer workspaces on the platform, newest first."
        meta={
          query.data ? (
            <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-label-md tabular-nums text-text-secondary">
              {formatNumber(query.data.pagination.total)} {search ? "matching" : "total"}
            </span>
          ) : null
        }
        actions={
          <Button asChild>
            <Link href="/admin/workspaces/new">
              <Plus className="size-4" aria-hidden />
              Create workspace
            </Link>
          </Button>
        }
      />
      <div className="max-w-sm">
        <SearchInput
          aria-label="Search workspaces by name or slug"
          placeholder="Search by name or slug"
          value={draft}
          maxLength={100}
          onChange={(e) => setDraft(e.target.value)}
        />
      </div>
      <DataTable
        caption="Workspaces"
        columns={workspaceColumns}
        rows={query.data?.data}
        getRowKey={(w) => w.id}
        loading={query.isPending}
        error={query.error}
        onRetry={() => query.refetch()}
        retrying={query.isFetching}
        stale={query.isPlaceholderData}
        empty={
          search ? (
            <EmptyState icon={SearchX} title="No workspaces match your search" description={`Nothing matched “${search}”.`} />
          ) : (
            <EmptyState
              icon={Building2}
              title="No workspaces yet"
              action={
                <Button asChild>
                  <Link href="/admin/workspaces/new">Create workspace</Link>
                </Button>
              }
            />
          )
        }
      />
      <Pagination
        meta={query.data?.pagination}
        onPageChange={(p) => update({ page: p })}
        onLimitChange={(l) => update({ limit: l, page: null })}
        noun="workspaces"
        disabled={query.isFetching && query.isPlaceholderData}
      />
    </PageContainer>
  );
}
