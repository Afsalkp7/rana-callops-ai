import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { WorkspaceInformation } from "@/features/workspaces/workspace-information";

export const metadata: Metadata = { title: "Workspace information" };

/** S18 — Workspace information. */
export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <WorkspaceInformation />
    </Suspense>
  );
}
