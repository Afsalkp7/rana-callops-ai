import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { DeadLetterQueue } from "@/features/deliveries/dead-letter-queue";

export const metadata: Metadata = { title: "Dead letter queue" };

/** S15 — Dead letter queue. */
export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DeadLetterQueue />
    </Suspense>
  );
}
