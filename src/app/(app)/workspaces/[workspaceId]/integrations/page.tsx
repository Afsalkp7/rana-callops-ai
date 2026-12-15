import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { IntegrationGuide } from "@/features/integrations/integration-guide";

export const metadata: Metadata = { title: "Integration guide" };

/** S19 — Integration guide. */
export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <IntegrationGuide />
    </Suspense>
  );
}
