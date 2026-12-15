"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Activity, ArrowLeft, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, DetailItem, DetailList } from "@/components/ui/card";
import { JsonViewer } from "@/components/ui/code-block";
import { CopyableId } from "@/components/ui/copy-button";
import { Alert, ErrorState } from "@/components/ui/feedback";
import { StatusBadge } from "@/components/ui/status-badge";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { HttpStatus } from "@/features/deliveries/columns";
import { ACTIVE_POLL_MS, isActiveDelivery, useDelivery } from "@/features/deliveries/hooks";
import { ReplayButton } from "@/features/deliveries/replay-dialog";
import { useWorkspaceContext } from "@/features/workspaces/workspace-context";
import { ApiError, isNonRetryable } from "@/lib/api/errors";
import { OBJECT_ID_PATTERN, workspacePaths } from "@/lib/navigation";
import { EMPTY_VALUE, formatDateTimeUtc, formatMs, formatMsCompact, formatNumber, formatRelative } from "@/lib/utils/format";
import { retrySchedule } from "@/lib/validation/workspace";

/** S14 — Webhook delivery details. Routed by the MongoDB document id, not the logical UUID. */
export function DeliveryDetails() {
  const { workspaceId } = useWorkspaceContext();
  const { deliveryId } = useParams<{ deliveryId: string }>();
  const valid = OBJECT_ID_PATTERN.test(deliveryId);
  const p = workspacePaths(workspaceId);
  const query = useDelivery(workspaceId, valid ? deliveryId : "invalid");

  const back = (
    <Button variant="ghost" size="sm" asChild className="-ml-2 self-start">
      <Link href={p.deliveries}>
        <ArrowLeft className="size-4" aria-hidden />
        Back to deliveries
      </Link>
    </Button>
  );

  if (!valid || (query.error instanceof ApiError && query.error.kind === "not_found")) {
    return (
      <PageContainer>
        {back}
        <Card>
          <ErrorState
            error={new ApiError({ status: 404, kind: "not_found", message: "This delivery was not found in the current workspace." })}
          />
        </Card>
      </PageContainer>
    );
  }
  if (query.isPending) return <PageSkeleton />;
  // A failed background refetch keeps the loaded data on screen, unless access was lost.
  if (query.isLoadingError || isNonRetryable(query.error)) {
    return (
      <PageContainer>
        {back}
        <Card>
          <ErrorState error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />
        </Card>
      </PageContainer>
    );
  }

  const d = query.data;
  const active = isActiveDelivery(d);
  const schedule = retrySchedule(d.maxAttempts, d.backoffDelayMs).map((s, i, all) => ({
    ...s,
    cumulativeMs: all.slice(0, i + 1).reduce((sum, x) => sum + x.delayMs, 0),
  }));

  return (
    <PageContainer>
      {back}
      <PageHeader
        title={<span className="break-all font-mono text-[22px] leading-8">{d.deliveryId}</span>}
        description={
          <>
            Event type <code className="font-mono text-mono-sm">{d.eventType}</code>
          </>
        }
        meta={
          <>
            <StatusBadge domain="delivery" value={d.status} />
            {active ? (
              <span className="flex items-center gap-1.5 text-body-sm text-text-secondary" role="status">
                <Activity className="size-4 text-info" aria-hidden />
                Refreshing every {ACTIVE_POLL_MS / 1000}s
              </span>
            ) : null}
          </>
        }
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => query.refetch()} loading={query.isFetching}>
              {query.isFetching ? null : <RefreshCw className="size-3.5" aria-hidden />}
              Refresh
            </Button>
            <ReplayButton workspaceId={workspaceId} delivery={d} size="sm" />
          </>
        }
      />

      {query.isRefetchError ? (
        <Alert tone="warning" title="Unable to refresh">
          Showing the last loaded status from {formatDateTimeUtc(new Date(query.dataUpdatedAt))}.
        </Alert>
      ) : null}
      {d.status === "dead_letter" ? (
        <Alert tone="error" title="Delivery moved to the dead-letter queue">
          All {d.maxAttempts} attempts failed. Replay requires workspace owner or platform administrator access.
        </Alert>
      ) : null}
      {d.status === "skipped" ? (
        <Alert tone="info" title="Delivery skipped">
          {d.lastError ?? "Webhook delivery was disabled for this workspace when the event was processed."}
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Delivery" />
          <CardBody>
            <DetailList>
              <DetailItem label="Logical delivery ID (X-Webhook-Id)">
                <CopyableId value={d.deliveryId} label="Delivery ID" />
              </DetailItem>
              <DetailItem label="Internal delivery ID">
                <CopyableId value={d.id} label="Internal delivery ID" />
              </DetailItem>
              <DetailItem label="Associated call">
                <span className="inline-flex items-center gap-2">
                  <Link href={p.call(d.callId)} className="font-mono text-mono-sm text-primary hover:underline">
                    {d.callId}
                  </Link>
                </span>
              </DetailItem>
              <DetailItem label="Workspace ID">
                <CopyableId value={d.workspaceId} label="Workspace ID" />
              </DetailItem>
              <DetailItem label="Target URL" className="sm:col-span-2">
                <CopyableId value={d.targetUrl} label="Target URL" />
              </DetailItem>
              <DetailItem label="Attempts">
                <span className="font-mono text-mono-sm tabular-nums">
                  {d.attempts} / {d.maxAttempts}
                </span>
              </DetailItem>
              <DetailItem label="Last HTTP status">
                <HttpStatus value={d.lastHttpStatus} />
              </DetailItem>
              <DetailItem label="Last error" className="sm:col-span-2">
                {d.lastError ? <span className="font-mono text-mono-sm text-error">{d.lastError}</span> : EMPTY_VALUE}
              </DetailItem>
              <DetailItem label="Replay count">{formatNumber(d.replayCount)}</DetailItem>
              <DetailItem label="Generation">{formatNumber(d.generation)}</DetailItem>
              <DetailItem label="Backoff delay">{formatMs(d.backoffDelayMs)}</DetailItem>
              <DetailItem label="Timeout">{formatMs(d.timeoutMs)}</DetailItem>
            </DetailList>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Timestamps (UTC)" />
          <CardBody>
            <dl className="flex flex-col gap-3 text-body-sm">
              {[
                ["Created at", d.createdAt],
                ["Next attempt", d.nextAttemptAt],
                ["Last attempted at", d.lastAttemptAt],
                ["Delivered at", d.deliveredAt],
                ["Dead-lettered at", d.deadLetteredAt],
                ["Last replayed at", d.lastReplayedAt],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-label-md text-text-muted">{label}</dt>
                  <dd className="font-mono text-mono-sm text-text">
                    {formatDateTimeUtc(value)}
                    {label === "Next attempt" && value ? (
                      <span className="ml-2 text-text-muted">({formatRelative(value)})</span>
                    ) : null}
                  </dd>
                </div>
              ))}
            </dl>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Retry schedule (estimate)"
          description="Calculated from this delivery's backoff settings: delay = backoff × 2^(attempt − 2), capped at 1 hour. Actual timing depends on worker scheduling. This is not a record of past attempts."
        />
        <CardBody>
          <ol className="flex flex-wrap gap-2">
            {schedule.map((s) => {
              const done = s.attempt <= d.attempts;
              return (
                <li
                  key={s.attempt}
                  className={`rounded-md border px-3 py-2 text-body-sm ${done ? "border-border bg-surface-muted text-text-secondary" : "border-border bg-surface text-text"}`}
                >
                  <span className="text-label-md">Attempt {s.attempt}</span>
                  <span className="ml-2 font-mono text-mono-sm">
                    {s.attempt === 1 ? "immediate" : `+${formatMsCompact(s.delayMs)}`}
                  </span>
                  <span className="ml-1 font-mono text-mono-sm text-text-muted">(T+{formatMsCompact(s.cumulativeMs)})</span>
                  {done ? <span className="sr-only"> (attempted)</span> : null}
                </li>
              );
            })}
          </ol>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Webhook payload" description="Original JSON body sent to the target URL (unchanged on replay)." />
        <CardBody>
          {d.payload ? <JsonViewer value={d.payload} label="Webhook payload" /> : <p className="text-body-sm text-text-muted">Payload unavailable.</p>}
        </CardBody>
      </Card>
    </PageContainer>
  );
}
