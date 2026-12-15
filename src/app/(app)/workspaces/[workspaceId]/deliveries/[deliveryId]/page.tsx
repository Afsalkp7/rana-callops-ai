import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { DeliveryDetails } from "@/features/deliveries/delivery-details";

export const metadata: Metadata = { title: "Delivery details" };

/** S14 — Webhook delivery details (S16 replay dialog). */
export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DeliveryDetails />
    </Suspense>
  );
}
