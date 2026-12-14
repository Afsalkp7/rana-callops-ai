"use client";

import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CloudOff, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { SystemState } from "@/components/shared/system-state";
import { api } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/query/keys";

export function ServiceUnavailableView() {
  const router = useRouter();
  const health = useQuery({
    queryKey: queryKeys.health(),
    queryFn: ({ signal }) => api.health(signal),
    retry: false,
  });

  return (
    <SystemState
      fullPage
      icon={CloudOff}
      code="HTTP 503"
      tone="error"
      title="Service temporarily unavailable"
      description="CallOps cannot reach its backend services right now. Your data is safe; try again in a few moments."
      actions={
        <>
          <Button
            onClick={() => {
              router.replace("/");
              router.refresh();
            }}
          >
            <RefreshCw className="size-4" aria-hidden />
            Try again
          </Button>
          <Button variant="secondary" onClick={() => health.refetch()} loading={health.isFetching}>
            Re-check status
          </Button>
        </>
      }
    >
      {health.data ? (
        <dl className="flex flex-wrap justify-center gap-4 text-body-sm">
          <div className="flex items-center gap-2">
            <dt className="text-text-secondary">MongoDB</dt>
            <dd>
              <StatusBadge domain="service" value={health.data.services.mongodb} />
            </dd>
          </div>
          <div className="flex items-center gap-2">
            <dt className="text-text-secondary">Redis</dt>
            <dd>
              <StatusBadge domain="service" value={health.data.services.redis} />
            </dd>
          </div>
        </dl>
      ) : health.isError ? (
        <p className="text-body-sm text-text-muted">The health endpoint is not responding.</p>
      ) : null}
    </SystemState>
  );
}
