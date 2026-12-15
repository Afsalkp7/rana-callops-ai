import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { WorkspaceList } from "@/features/admin/workspace-list";

export const metadata: Metadata = { title: "Workspaces" };

/** S04 — All workspaces. */
export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <WorkspaceList />
    </Suspense>
  );
}
