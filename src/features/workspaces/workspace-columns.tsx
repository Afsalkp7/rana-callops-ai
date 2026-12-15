import Link from "next/link";
import type { Column } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import type { Workspace } from "@/lib/api/types";
import { formatDateTimeShortUtc } from "@/lib/utils/format";

export const workspaceColumns: Column<Workspace>[] = [
  {
    key: "name",
    header: "Workspace name",
    cell: (w) => (
      <Link href={`/admin/workspaces/${w.id}`} className="text-label-lg text-text hover:text-primary hover:underline">
        {w.name}
      </Link>
    ),
  },
  { key: "slug", header: "Slug", cell: (w) => <code className="font-mono text-mono-sm text-text-secondary">{w.slug}</code> },
  { key: "status", header: "Status", cell: (w) => <StatusBadge domain="workspace" value={w.status} /> },
  { key: "webhook", header: "Webhook", cell: (w) => <StatusBadge domain="webhook" value={w.webhook?.enabled} /> },
  {
    key: "created",
    header: "Created",
    cell: (w) => <span className="whitespace-nowrap font-mono text-mono-sm">{formatDateTimeShortUtc(w.createdAt)}</span>,
  },
  {
    key: "action",
    header: <span className="sr-only">Actions</span>,
    align: "right",
    cell: (w) => (
      <Link href={`/admin/workspaces/${w.id}`} className="whitespace-nowrap text-label-md text-primary hover:underline">
        View workspace<span className="sr-only"> {w.name}</span>
      </Link>
    ),
  },
];
