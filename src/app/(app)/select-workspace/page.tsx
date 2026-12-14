import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { WorkspaceSelection } from "@/features/workspaces/workspace-selection";

export const metadata: Metadata = { title: "Select workspace" };

/** S02 — Workspace selection. */
export default function SelectWorkspacePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <WorkspaceSelection />
    </Suspense>
  );
}
