import Link from "next/link";
import type { ReactNode } from "react";
import type { Column } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import type { Delivery } from "@/lib/api/types";
import { workspacePaths } from "@/lib/navigation";
import { EMPTY_VALUE, formatDateTimeUtc, formatRelative, truncateId } from "@/lib/utils/format";

export function HttpStatus({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined) return <span className="text-text-muted">{EMPTY_VALUE}</span>;
  const ok = value >= 200 && value < 300;
  return <span className={ok ? "font-mono text-mono-sm text-success" : "font-mono text-mono-sm text-error"}>{value}</span>;
}

export function Attempts({ delivery }: { delivery: Pick<Delivery, "attempts" | "maxAttempts"> }) {
  return (
    <span className="font-mono text-mono-sm tabular-nums">
      {delivery.attempts}/{delivery.maxAttempts}
    </span>
  );
}

export function TargetUrl({ url }: { url: string }) {
  return (
    <span className="block max-w-[260px] truncate font-mono text-mono-sm text-text-secondary" title={url}>
      {url}
    </span>
  );
}

function idCell(workspaceId: string, d: Delivery) {
  return (
    <Link
      href={workspacePaths(workspaceId).delivery(d.id)}
      className="font-mono text-mono-sm text-primary hover:underline"
      title={d.deliveryId}
    >
      {truncateId(d.deliveryId, 8, 4)}
    </Link>
  );
}

function detailsLink(workspaceId: string, d: Delivery): ReactNode {
  return (
    <Link
      href={workspacePaths(workspaceId).delivery(d.id)}
      className="whitespace-nowrap text-label-md text-primary hover:underline"
    >
      Details<span className="sr-only"> for delivery {d.deliveryId}</span>
    </Link>
  );
}

export function deliveryColumns(workspaceId: string, variant: "full" | "compact" = "full"): Column<Delivery>[] {
  const base: Column<Delivery>[] = [
    { key: "deliveryId", header: "Delivery ID", cell: (d) => idCell(workspaceId, d) },
    { key: "status", header: "Status", cell: (d) => <StatusBadge domain="delivery" value={d.status} /> },
    { key: "attempts", header: "Attempts", cell: (d) => <Attempts delivery={d} /> },
    { key: "http", header: "HTTP", cell: (d) => <HttpStatus value={d.lastHttpStatus} /> },
  ];
  if (variant === "compact") return base;

  return [
    base[0]!,
    { key: "eventType", header: "Event type", cell: (d) => <code className="font-mono text-mono-sm">{d.eventType}</code> },
    { key: "target", header: "Target endpoint", cell: (d) => <TargetUrl url={d.targetUrl} /> },
    base[1]!,
    base[2]!,
    { key: "http", header: "Last HTTP", cell: (d) => <HttpStatus value={d.lastHttpStatus} /> },
    {
      key: "nextAttempt",
      header: "Next attempt",
      cell: (d) =>
        d.nextAttemptAt ? (
          <span className="whitespace-nowrap font-mono text-mono-sm" title={formatDateTimeUtc(d.nextAttemptAt)}>
            {formatRelative(d.nextAttemptAt)}
          </span>
        ) : (
          <span className="text-text-muted">{EMPTY_VALUE}</span>
        ),
    },
    {
      key: "createdAt",
      header: "Created at",
      cell: (d) => <span className="whitespace-nowrap font-mono text-mono-sm">{formatDateTimeUtc(d.createdAt)}</span>,
    },
    { key: "actions", header: <span className="sr-only">Actions</span>, align: "right", cell: (d) => detailsLink(workspaceId, d) },
  ];
}
