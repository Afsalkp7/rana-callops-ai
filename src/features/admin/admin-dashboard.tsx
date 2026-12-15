"use client";

import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Building2, Database, Plus, RefreshCw, Server } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/feedback";
import { MetricCard } from "@/components/ui/metric-card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { PageContainer, PageHeader, SectionHeading } from "@/components/layout/page-header";
import { useHealth } from "@/features/health/health-hooks";
import { useWorkspaces } from "@/features/workspaces/hooks";
import { workspaceColumns } from "@/features/workspaces/workspace-columns";
import { useSession } from "@/providers/session-provider";
import { formatNumber } from "@/lib/utils/format";

/**
 * S03 — Platform admin dashboard. Only metrics the backend can actually
 * provide: workspace count (pagination.total) and dependency health.
 * No global call, usage or delivery metrics exist in the API.
 */
export function AdminDashboard() {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const recent = useWorkspaces({ page: 1, limit: 5 });
  const health = useHealth();

  return (
    <PageContainer>
      <PageHeader
        title="Platform overview"
        description={`Welcome back, ${user.firstName}. Manage customer workspaces and monitor core backend dependencies.`}
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                void queryClient.invalidateQueries({ queryKey: ["workspaces"] });
                void queryClient.invalidateQueries({ queryKey: ["health"] });
              }}
              loading={recent.isFetching || health.isFetching}
            >
              {recent.isFetching || health.isFetching ? null : <RefreshCw className="size-3.5" aria-hidden />}
              Refresh
            </Button>
            <Button asChild size="sm">
              <Link href="/admin/workspaces/new">
                <Plus className="size-4" aria-hidden />
                Create workspace
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <MetricCard
          label="Total workspaces"
          value={recent.isLoadingError ? "—" : formatNumber(recent.data?.pagination.total)}
          loading={recent.isPending}
          hint={
            <Link href="/admin/workspaces" className="text-primary hover:underline">
              View all workspaces →
            </Link>
          }
        />
        {[
          { key: "mongodb" as const, name: "MongoDB", icon: Database, desc: "Primary data store & outbox" },
          { key: "redis" as const, name: "Redis", icon: Server, desc: "Webhook delivery queue" },
        ].map((s) => (
          <Card key={s.key}>
            <CardBody className="flex flex-col gap-2 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-label-md text-text-secondary">
                  <s.icon className="size-4 text-primary" aria-hidden />
                  {s.name}
                </span>
                {health.isError ? (
                  // The probe itself failed, so the last result no longer applies.
                  <StatusBadge domain="service" value={null} />
                ) : health.data ? (
                  <StatusBadge domain="service" value={health.data.services[s.key]} />
                ) : (
                  <Skeleton className="h-5 w-20" />
                )}
              </div>
              <p className="text-body-sm text-text-muted">{s.desc}</p>
              <Link href="/admin/health" className="text-body-sm text-primary hover:underline">
                System health details →
              </Link>
            </CardBody>
          </Card>
        ))}
      </div>

      <section className="flex flex-col gap-3">
        <SectionHeading
          title="Recent workspaces"
          action={
            <Link href="/admin/workspaces" className="text-label-md text-primary hover:underline">
              Manage all workspaces
            </Link>
          }
        />
        <DataTable
          caption="Recently created workspaces"
          columns={workspaceColumns}
          rows={recent.data?.data}
          getRowKey={(w) => w.id}
          loading={recent.isPending}
          error={recent.error}
          onRetry={() => recent.refetch()}
          empty={
            <EmptyState
              icon={Building2}
              title="No workspaces yet"
              description="Create the first customer workspace to start ingesting call events."
              action={
                <Button asChild>
                  <Link href="/admin/workspaces/new">Create workspace</Link>
                </Button>
              }
            />
          }
        />
      </section>
    </PageContainer>
  );
}
