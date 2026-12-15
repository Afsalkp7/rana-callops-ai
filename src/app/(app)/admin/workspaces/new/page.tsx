import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { CreateWorkspace } from "@/features/admin/create-workspace";

export const metadata: Metadata = { title: "Create workspace" };

/** S05 — Create workspace; S06 — one-time credentials (in-memory only). */
export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CreateWorkspace />
    </Suspense>
  );
}
