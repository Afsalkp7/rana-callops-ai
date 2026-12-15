import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { WorkspaceOverview } from "@/features/admin/workspace-overview";

export const metadata: Metadata = { title: "Workspace overview" };

/** S07 — Workspace overview. */
export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <WorkspaceOverview />
    </Suspense>
  );
}
