import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { CallDetails } from "@/features/calls/call-details";

export const metadata: Metadata = { title: "Call details" };

/** S11 — Call details. */
export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CallDetails />
    </Suspense>
  );
}
