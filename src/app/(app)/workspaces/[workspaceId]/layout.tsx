import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { WorkspaceGate } from "@/features/workspaces/workspace-context";

export default function WorkspaceLayout({ children }: LayoutProps<"/workspaces/[workspaceId]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <WorkspaceGate>{children}</WorkspaceGate>
    </Suspense>
  );
}
