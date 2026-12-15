import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { SystemHealth } from "@/features/health/system-health";

export const metadata: Metadata = { title: "System health" };

/** S08 — System health. */
export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SystemHealth />
    </Suspense>
  );
}
