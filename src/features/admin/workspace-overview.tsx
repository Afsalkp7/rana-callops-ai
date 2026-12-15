"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { BarChart3, LayoutDashboard, OctagonAlert, Phone, PhoneOff, SlidersHorizontal, Webhook } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, DetailItem, DetailList } from "@/components/ui/card";
import { CopyableId } from "@/components/ui/copy-button";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { PageContainer, PageHeader, SectionHeading } from "@/components/layout/page-header";
import { callColumns } from "@/features/calls/columns";
import { useCalls } from "@/features/calls/hooks";
import { deliveryColumns } from "@/features/deliveries/columns";
import { useDeliveries } from "@/features/deliveries/hooks";
import { useUsageSummary } from "@/features/usage/hooks";
import { useDeadLetterCount } from "@/features/workspaces/hooks";
import { WorkspaceGate, useWorkspaceContext } from "@/features/workspaces/workspace-context";
import { workspacePaths } from "@/lib/navigation";
import { formatRangeLabel, presetRange } from "@/lib/utils/date-range";
import { formatDateTimeShortUtc, formatMinutes, formatMs, formatNumber, formatText } from "@/lib/utils/format";

function Overview() {
  const { workspaceId, workspace } = useWorkspaceContext();
  const p = workspacePaths(workspaceId);
  const range = presetRange("last30");
  const usage = useUsageSummary(workspaceId, range);
  const calls = useCalls(workspaceId, { page: 1, limit: 5 });
  const deliveries = useDeliveries(workspaceId, { page: 1, limit: 5 });
  const deadLetters = useDeadLetterCount(workspaceId);
  const { organization: org, contact } = workspace;
  const hasOrgContact = Boolean(org?.legalName || org?.industry || contact?.name || contact?.email || contact?.phone);

  const tiles = [
    { href: p.dashboard, label: "Dashboard", icon: LayoutDashboard },
    { href: p.calls, label: "Calls", icon: Phone },
    { href: p.usage, label: "Usage analytics", icon: BarChart3 },
    { href: p.deliveries, label: "Webhook deliveries", icon: Webhook },
    { href: p.deadLetter, label: "Dead letter queue", icon: OctagonAlert, badge: deadLetters.data },
    { href: p.webhookSettings, label: "Webhook settings", icon: SlidersHorizontal },
  ];

  return (
    <PageContainer>
      <PageHeader
        title={workspace.name}
        meta={
          <>
            <StatusBadge domain="workspace" value={workspace.status} />
            <CopyableId value={workspace.id} label="Workspace ID" />
            <span className="text-body-sm text-text-muted">· Created {formatDateTimeShortUtc(workspace.createdAt)}</span>
          </>
        }
        actions={
          <>
            <Button variant="secondary" asChild>
              <Link href={p.webhookSettings}>Configure webhooks</Link>
            </Button>
            <Button asChild>
              <Link href={p.dashboard}>Open workspace dashboard</Link>
            </Button>
          </>
        }
      />

      <nav aria-label="Workspace operations" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {tiles.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-3 text-label-md text-text hover:border-primary"
          >
            <span className="flex items-center gap-2">
              <t.icon className="size-4 text-primary" aria-hidden />
              {t.label}
            </span>
            {t.badge ? (
              <span className="rounded-full bg-error-container px-1.5 text-label-sm text-on-error-container">{t.badge}</span>
            ) : null}
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Organization & contact" />
          <CardBody>
            {hasOrgContact ? (
              <DetailList className="sm:grid-cols-1">
                <DetailItem label="Organization">
                  {formatText(org?.legalName)}
                  {org?.industry ? <span className="text-text-muted"> ({org.industry})</span> : null}
                </DetailItem>
                <DetailItem label="Contact">
                  {formatText(contact?.name)}
                  {contact?.email ? <span className="block text-text-secondary">{contact.email}</span> : null}
                  {contact?.phone ? <span className="block font-mono text-mono-sm text-text-secondary">{contact.phone}</span> : null}
                </DetailItem>
              </DetailList>
            ) : (
              <p className="text-body-sm text-text-muted">No organization or contact details were provided.</p>
            )}
            <p className="mt-4 text-body-sm text-text-muted">
              Owner details are only shown at creation time; the workspace API does not return them.
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Webhook configuration" actions={<StatusBadge domain="webhook" value={workspace.webhook.enabled} />} />
          <CardBody className="flex flex-col gap-3">
            <CopyableId value={workspace.webhook.url} label="Webhook URL" />
            <p className="text-body-sm text-text-secondary">
              Max attempts {workspace.webhook.maxAttempts} · Initial backoff {formatMs(workspace.webhook.backoffDelayMs)} ·
              Timeout {formatMs(workspace.webhook.timeoutMs)}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader
            title="Usage summary"
            description={formatRangeLabel(range)}
            actions={
              <Link href={p.usage} className="text-label-md text-primary hover:underline">
                Analytics →
              </Link>
            }
          />
          <CardBody>
            {usage.isPending ? (
              <Skeleton className="h-14" />
            ) : usage.isLoadingError ? (
              <ErrorState error={usage.error} onRetry={() => usage.refetch()} compact />
            ) : (
              <div className="flex flex-col gap-1">
                <p className="font-headline text-headline-md tabular-nums text-text">
                  {formatNumber(usage.data.totalCalls)} calls · {formatMinutes(usage.data.totalDurationSeconds)}
                </p>
                <p className="text-body-sm tabular-nums text-text-secondary">
                  {formatNumber(usage.data.inboundCalls)} inbound · {formatNumber(usage.data.outboundCalls)} outbound
                </p>
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="flex min-w-0 flex-col gap-3">
          <SectionHeading
            title="Recent calls"
            action={
              <Link href={p.calls} className="text-label-md text-primary hover:underline">
                View all calls
              </Link>
            }
          />
          <DataTable
            caption="Recent calls"
            columns={callColumns(workspaceId, "compact")}
            rows={calls.data?.data}
            getRowKey={(c) => c.id}
            loading={calls.isPending}
            error={calls.error}
            onRetry={() => calls.refetch()}
            empty={<EmptyState icon={PhoneOff} title="No calls yet" />}
          />
        </section>
        <section className="flex min-w-0 flex-col gap-3">
          <SectionHeading
            title="Recent webhook deliveries"
            action={
              <Link href={p.deliveries} className="text-label-md text-primary hover:underline">
                View all deliveries
              </Link>
            }
          />
          <DataTable
            caption="Recent webhook deliveries"
            columns={deliveryColumns(workspaceId, "compact")}
            rows={deliveries.data?.data}
            getRowKey={(d) => d.id}
            loading={deliveries.isPending}
            error={deliveries.error}
            onRetry={() => deliveries.refetch()}
            empty={<EmptyState icon={Webhook} title="No deliveries yet" />}
          />
        </section>
      </div>
    </PageContainer>
  );
}

/** S07 — Admin workspace overview. */
export function WorkspaceOverview() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  return (
    <WorkspaceGate workspaceId={workspaceId}>
      <Overview />
    </WorkspaceGate>
  );
}
