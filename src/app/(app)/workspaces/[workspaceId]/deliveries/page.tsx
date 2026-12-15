import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { DeliveryList } from "@/features/deliveries/delivery-list";

export const metadata: Metadata = { title: "Webhook deliveries" };

/** S13 — Webhook deliveries. */
export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DeliveryList />
    </Suspense>
  );
}
