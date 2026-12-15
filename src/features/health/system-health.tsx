"use client";

import { CheckCircle2, Database, OctagonAlert, RefreshCw, Server } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Alert, ErrorState } from "@/components/ui/feedback";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { useHealth } from "@/features/health/health-hooks";
import { formatDateTimeUtc } from "@/lib/utils/format";

const SERVICES = [
  {
    key: "mongodb" as const,
    name: "MongoDB",
    icon: Database,
    description: "Primary document database for workspaces, call records, usage and the transactional outbox.",
  },
  {
    key: "redis" as const,
    name: "Redis",
    icon: Server,
    description: "BullMQ job broker for asynchronous webhook delivery and exponential backoff retries.",
  },
];

/** S08 — System health. Only the checks the backend exposes; no fabricated metrics. */
export function SystemHealth() {
  const health = useHealth();
  // If the latest probe failed, earlier results say nothing about the current state.
  const services = health.isError ? undefined : health.data?.services;
  const checkedAt = health.dataUpdatedAt ? new Date(health.dataUpdatedAt) : null;

  return (
    <PageContainer className="max-w-5xl">
      <PageHeader
        title="System health"
        description="Live connectivity status for core CallOps backend dependencies."
        actions={
          <Button variant="secondary" size="sm" onClick={() => health.refetch()} loading={health.isFetching}>
            {health.isFetching ? null : <RefreshCw className="size-3.5" aria-hidden />}
            Refresh
          </Button>
        }
      />

      {health.isPending ? (
        <Skeleton className="h-20" />
      ) : health.isError ? (
        <Card>
          <ErrorState error={health.error} onRetry={() => health.refetch()} retrying={health.isFetching} />
        </Card>
      ) : health.data.status === "healthy" ? (
        <Alert tone="success" title="All systems operational">
          MongoDB and Redis connectivity checks passed. Last checked {formatDateTimeUtc(checkedAt)}.
        </Alert>
      ) : (
        <Alert tone="error" title="Degraded system health">
          One or more backend dependencies failed the health probe (HTTP 503). Last checked {formatDateTimeUtc(checkedAt)}.
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {SERVICES.map((service) => {
          const state = services?.[service.key];
          return (
            <Card key={service.key}>
              <CardBody className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-md bg-surface-muted text-primary">
                      <service.icon className="size-5" aria-hidden />
                    </span>
                    <h2 className="font-headline text-title-md text-text">{service.name}</h2>
                  </div>
                  {health.isPending ? <Skeleton className="h-5 w-20" /> : <StatusBadge domain="service" value={state} />}
                </div>
                <p className="text-body-sm text-text-secondary">{service.description}</p>
                {state ? (
                  <p className="flex items-center gap-1.5 text-body-sm text-text-muted">
                    {state === "up" ? (
                      <CheckCircle2 className="size-4 text-success" aria-hidden />
                    ) : (
                      <OctagonAlert className="size-4 text-error" aria-hidden />
                    )}
                    {state === "up" ? "Ping succeeded" : "Ping failed or timed out (2 s limit)"}
                  </p>
                ) : null}
              </CardBody>
            </Card>
          );
        })}
      </div>
      <p className="text-body-sm text-text-muted">
        The backend health endpoint reports dependency connectivity only. Historical uptime, CPU and memory metrics are
        not available.
      </p>
    </PageContainer>
  );
}
