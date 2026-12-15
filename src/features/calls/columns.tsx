import Link from "next/link";
import { PhoneIncoming, PhoneOutgoing } from "lucide-react";
import type { Column } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import type { Call, CallDirection } from "@/lib/api/types";
import { workspacePaths } from "@/lib/navigation";
import { formatDateTimeUtc, formatDuration, formatPhone } from "@/lib/utils/format";

export function DirectionLabel({ direction }: { direction: CallDirection | string }) {
  const inbound = direction === "inbound";
  const Icon = inbound ? PhoneIncoming : PhoneOutgoing;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-text">
      <Icon className={inbound ? "size-3.5 text-[#0D9488]" : "size-3.5 text-[#8B5CF6]"} aria-hidden />
      {inbound ? "Inbound" : direction === "outbound" ? "Outbound" : direction}
    </span>
  );
}

export function callColumns(workspaceId: string, variant: "full" | "compact" = "full"): Column<Call>[] {
  const p = workspacePaths(workspaceId);
  const id: Column<Call> = {
    key: "externalCallId",
    header: "External call ID",
    cell: (c) => (
      <Link href={p.call(c.id)} className="font-mono text-mono-sm text-primary hover:underline">
        {c.externalCallId}
      </Link>
    ),
  };
  const direction: Column<Call> = { key: "direction", header: "Direction", cell: (c) => <DirectionLabel direction={c.direction} /> };
  const duration: Column<Call> = {
    key: "duration",
    header: "Duration",
    cell: (c) => <span className="font-mono text-mono-sm">{formatDuration(c.durationSeconds)}</span>,
  };
  const status: Column<Call> = { key: "status", header: "Status", cell: (c) => <StatusBadge domain="call" value={c.status} /> };

  if (variant === "compact") {
    return [
      id,
      direction,
      duration,
      {
        key: "completedAt",
        header: "Completed at",
        cell: (c) => <span className="whitespace-nowrap font-mono text-mono-sm">{formatDateTimeUtc(c.completedAt)}</span>,
      },
    ];
  }

  return [
    id,
    direction,
    { key: "from", header: "From", cell: (c) => <span className="whitespace-nowrap font-mono text-mono-sm">{formatPhone(c.from)}</span> },
    { key: "to", header: "To", cell: (c) => <span className="whitespace-nowrap font-mono text-mono-sm">{formatPhone(c.to)}</span> },
    duration,
    {
      key: "completedAt",
      header: "Completed at",
      cell: (c) => <span className="whitespace-nowrap font-mono text-mono-sm">{formatDateTimeUtc(c.completedAt)}</span>,
    },
    {
      key: "receivedAt",
      header: "Received at",
      cell: (c) => <span className="whitespace-nowrap font-mono text-mono-sm">{formatDateTimeUtc(c.receivedAt)}</span>,
    },
    status,
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      align: "right",
      cell: (c) => (
        <Link href={p.call(c.id)} className="whitespace-nowrap text-label-md text-primary hover:underline">
          View details<span className="sr-only"> for call {c.externalCallId}</span>
        </Link>
      ),
    },
  ];
}
