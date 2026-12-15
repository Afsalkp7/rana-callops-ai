import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { CallHistory } from "@/features/calls/call-history";

export const metadata: Metadata = { title: "Call history" };

/** S10 — Call history. */
export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CallHistory />
    </Suspense>
  );
}
