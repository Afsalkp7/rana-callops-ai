"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { SearchInput } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { useWorkspaces } from "@/features/workspaces/hooks";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useSession } from "@/providers/session-provider";
import { formatDateUtc } from "@/lib/utils/format";

const PAGE_SIZE = 12;

export function WorkspaceSelection() {
  const router = useRouter();
  const { isAdmin, logout } = useSession();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debounced = useDebouncedValue(search.trim(), 300);
  const query = useWorkspaces({ page, limit: PAGE_SIZE, search: debounced || undefined });

  // Platform admins manage workspaces from the admin console.
  useEffect(() => {
    if (isAdmin) router.replace("/admin/workspaces");
  }, [isAdmin, router]);

  // A single accessible workspace opens directly (unfiltered first page only).
  const only =
    !debounced && page === 1 && query.data && !query.isPlaceholderData && query.data.pagination.total === 1
      ? query.data.data[0]
      : undefined;
  useEffect(() => {
    if (only && !isAdmin) router.replace(`/workspaces/${only.id}/dashboard`);
  }, [only, isAdmin, router]);

  const hasNoAccess = !debounced && query.data?.pagination.total === 0;

  return (
    <PageContainer className="max-w-5xl">
      <PageHeader
        title="Select workspace"
        description="Choose an authorized workspace to inspect call events, usage, and webhook deliveries."
      />

      {hasNoAccess ? (
        <div className="rounded-lg border border-border bg-surface">
          <EmptyState
            icon={Building2}
            title="No workspace access"
            description="Your account is not assigned to any active CallOps workspace. Contact your platform administrator to request workspace onboarding."
            action={
              <Button variant="secondary" onClick={() => void logout()}>
                Return to sign in
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="max-w-sm">
            <SearchInput
              aria-label="Search workspaces by name or slug"
              placeholder="Search by name or slug"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              maxLength={100}
            />
          </div>

          {query.isPending ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-36" />
              ))}
            </div>
          ) : query.isLoadingError ? (
            <div className="rounded-lg border border-border bg-surface">
              <ErrorState error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />
            </div>
          ) : query.data.data.length === 0 ? (
            <div className="rounded-lg border border-border bg-surface">
              <EmptyState icon={SearchX} title="No matching workspaces" description="Try a different name or slug." />
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Accessible workspaces">
              {query.data.data.map((workspace) => (
                <li key={workspace.id}>
                  <Link
                    href={`/workspaces/${workspace.id}/dashboard`}
                    className="group flex h-full flex-col gap-4 rounded-lg border border-border bg-surface p-5 transition-colors duration-100 hover:border-primary"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-secondary-container font-headline text-label-lg text-on-secondary-container">
                        {workspace.name.slice(0, 2).toUpperCase()}
                      </span>
                      <StatusBadge domain="workspace" value={workspace.status} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-headline text-title-md text-text">{workspace.name}</p>
                      <p className="truncate font-mono text-mono-sm text-text-muted">{workspace.slug}</p>
                    </div>
                    <div className="mt-auto flex items-center justify-between text-body-sm text-text-secondary">
                      <span>Created {formatDateUtc(workspace.createdAt)}</span>
                      <span className="inline-flex items-center gap-1 text-label-md text-primary">
                        Open workspace
                        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {query.data && query.data.pagination.totalPages > 1 ? (
            <Pagination meta={query.data.pagination} onPageChange={setPage} noun="workspaces" disabled={query.isFetching} />
          ) : null}
        </>
      )}
    </PageContainer>
  );
}
