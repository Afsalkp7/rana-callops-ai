import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { UsageAnalytics } from "@/features/usage/usage-analytics";

export const metadata: Metadata = { title: "Usage analytics" };

/** S12 — Usage analytics. */
export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <UsageAnalytics />
    </Suspense>
  );
}
