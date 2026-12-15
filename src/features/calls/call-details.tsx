"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Clock, Webhook } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, DetailItem, DetailList } from "@/components/ui/card";
import { JsonViewer } from "@/components/ui/code-block";
import { CopyableId } from "@/components/ui/copy-button";
import { Alert, ErrorState } from "@/components/ui/feedback";
import { StatusBadge } from "@/components/ui/status-badge";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { DirectionLabel } from "@/features/calls/columns";
import { useCall } from "@/features/calls/hooks";
import { useWorkspaceContext } from "@/features/workspaces/workspace-context";
import { OBJECT_ID_PATTERN, workspacePaths } from "@/lib/navigation";
import { ApiError, isNonRetryable } from "@/lib/api/errors";
import { formatDateTimeUtc, formatDuration, formatDurationHuman, formatPhone, secondsBetween } from "@/lib/utils/format";

/** Delay between call completion and CallOps receiving the event. */
export function arrivalDelay(completedAt: string, receivedAt: string): { seconds: number; late: boolean } | null {
  const seconds = secondsBetween(completedAt, receivedAt);
  if (seconds === null) return null;
  return { seconds, late: seconds > 60 };
}

/** S11 — Call details. Routed by the MongoDB call document id. */
export function CallDetails() {
  const { workspaceId } = useWorkspaceContext();
  const { callId } = useParams<{ callId: string }>();
  const valid = OBJECT_ID_PATTERN.test(callId);
  const p = workspacePaths(workspaceId);
  const query = useCall(workspaceId, valid ? callId : "invalid");

  const back = (
    <Button variant="ghost" size="sm" asChild className="-ml-2 self-start">
      <Link href={p.calls}>
        <ArrowLeft className="size-4" aria-hidden />
        Back to call history
      </Link>
    </Button>
  );

  if (!valid || (query.error instanceof ApiError && ["not_found", "validation"].includes(query.error.kind))) {
    return (
      <PageContainer>
        {back}
        <Card>
          <ErrorState error={new ApiError({ status: 404, kind: "not_found", message: "This call was not found in the current workspace." })} />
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

  const call = query.data;
  const arrival = arrivalDelay(call.completedAt, call.receivedAt);
  const callDuration = secondsBetween(call.startedAt, call.completedAt);

  return (
    <PageContainer>
      {back}
      <PageHeader
        title={<span className="font-mono text-[24px]">{call.externalCallId}</span>}
        description="Completed call event received from the provider."
        meta={
          <>
            <StatusBadge domain="call" value={call.status} />
            <DirectionLabel direction={call.direction} />
          </>
        }
        actions={
          <Button variant="secondary" asChild>
            <Link href={p.deliveries}>
              <Webhook className="size-4" aria-hidden />
              View webhook deliveries
            </Link>
          </Button>
        }
      />

      {arrival?.late ? (
        <Alert tone="warning" title="Late arrival">
          This event reached CallOps {formatDurationHuman(arrival.seconds)} after the call completed. Usage is still
          attributed to the UTC date of completion ({call.completedAt.slice(0, 10)}).
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Call information" />
          <CardBody>
            <DetailList>
              <DetailItem label="External call ID">
                <CopyableId value={call.externalCallId} label="External call ID" />
              </DetailItem>
              <DetailItem label="Internal call ID">
                <CopyableId value={call.id} label="Internal call ID" />
              </DetailItem>
              <DetailItem label="Provider event ID">
                <CopyableId value={call.providerEventId} label="Provider event ID" />
              </DetailItem>
              <DetailItem label="Provider">
                <code className="font-mono text-mono-sm">{call.provider}</code>
              </DetailItem>
              <DetailItem label="Direction">
                <DirectionLabel direction={call.direction} />
              </DetailItem>
              <DetailItem label="Duration">
                <span className="font-mono text-mono-sm tabular-nums">{formatDuration(call.durationSeconds)}</span>
                <span className="ml-2 text-body-sm text-text-muted">({call.durationSeconds.toLocaleString("en-US")} s)</span>
              </DetailItem>
              <DetailItem label="From">
                <span className="font-mono text-mono-sm">{formatPhone(call.from)}</span>
              </DetailItem>
              <DetailItem label="To">
                <span className="font-mono text-mono-sm">{formatPhone(call.to)}</span>
              </DetailItem>
            </DetailList>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Timeline (UTC)" />
          <CardBody>
            <ol className="relative flex flex-col gap-5 border-l border-border pl-5">
              {[
                { label: "Started at", value: call.startedAt },
                { label: "Completed at", value: call.completedAt },
                { label: "Received by CallOps", value: call.receivedAt },
              ].map((item) => (
                <li key={item.label} className="relative">
                  <span className="absolute -left-[25px] top-1 size-2.5 rounded-full border-2 border-surface bg-primary" aria-hidden />
                  <p className="text-label-md text-text-muted">{item.label}</p>
                  <p className="font-mono text-mono-sm text-text">{formatDateTimeUtc(item.value)}</p>
                </li>
              ))}
            </ol>
            <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-divider pt-4 text-body-sm">
              <div>
                <dt className="text-text-muted">Start → completion</dt>
                <dd className="font-mono text-mono-sm">{formatDurationHuman(callDuration)}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-text-muted">
                  <Clock className="size-3" aria-hidden />
                  Completion → received
                </dt>
                <dd className="font-mono text-mono-sm">{arrival ? formatDurationHuman(Math.max(0, arrival.seconds)) : "—"}</dd>
              </div>
            </dl>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Metadata" description="Provider-supplied metadata stored with the call record." />
        <CardBody>
          {call.metadata && Object.keys(call.metadata).length > 0 ? (
            <JsonViewer value={call.metadata} label="Call metadata" />
          ) : (
            <p className="text-body-sm text-text-muted">No metadata was provided for this call.</p>
          )}
        </CardBody>
      </Card>
    </PageContainer>
  );
}
