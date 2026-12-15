"use client";

import { createContext, Fragment, useContext, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/feedback";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { AccessDenied } from "@/components/shared/access-denied";
import { SystemState } from "@/components/shared/system-state";
import { useWorkspace } from "@/features/workspaces/hooks";
import { useSession } from "@/providers/session-provider";
import { ApiError, isNonRetryable } from "@/lib/api/errors";
import type { Workspace } from "@/lib/api/types";
import { OBJECT_ID_PATTERN } from "@/lib/navigation";

interface WorkspaceContextValue {
  workspaceId: string;
  workspace: Workspace;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function useWorkspaceContext(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspaceContext must be used inside WorkspaceGate");
  return ctx;
}

function WorkspaceNotFound() {
  const { isAdmin } = useSession();
  return (
    <SystemState
      icon={SearchX}
      code="HTTP 404"
      title="Workspace not found"
      description="This workspace does not exist, is not active, or you do not have access to it."
      actions={
        <Button asChild>
          <Link href={isAdmin ? "/admin/workspaces" : "/select-workspace"}>
            {isAdmin ? "View all workspaces" : "Select a workspace"}
          </Link>
        </Button>
      }
    />
  );
}

/**
 * Validates the workspace in the URL against the backend before rendering
 * any workspace-scoped page. Children are keyed by workspaceId so no
 * component state (filters, selections) carries over between workspaces,
 * and nothing renders until the new workspace is confirmed accessible.
 */
export function WorkspaceGate({ children, workspaceId: explicitId }: { children: ReactNode; workspaceId?: string }) {
  const params = useParams<{ workspaceId?: string }>();
  const workspaceId = explicitId ?? params.workspaceId ?? "";
  const valid = OBJECT_ID_PATTERN.test(workspaceId);
  const query = useWorkspace(valid ? workspaceId : null);

  if (!valid) return <WorkspaceNotFound />;
  if (query.isPending) return <PageSkeleton />;
  // A failed background refetch keeps the loaded data on screen, unless access was lost.
  if (query.isLoadingError || isNonRetryable(query.error)) {
    if (query.error instanceof ApiError && query.error.kind === "not_found") return <WorkspaceNotFound />;
    if (query.error instanceof ApiError && query.error.kind === "forbidden") return <AccessDenied />;
    return (
      <ErrorState error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />
    );
  }
  // Defensive: never render data for a different workspace than the URL.
  if (query.data.id !== workspaceId) return <WorkspaceNotFound />;

  return (
    <WorkspaceContext.Provider value={{ workspaceId, workspace: query.data }}>
      <Fragment key={workspaceId}>{children}</Fragment>
    </WorkspaceContext.Provider>
  );
}
