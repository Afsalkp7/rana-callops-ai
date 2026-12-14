import type { Metadata } from "next";
import { ServiceUnavailableView } from "@/features/health/service-unavailable-view";

export const metadata: Metadata = { title: "Service unavailable" };

/** S24 — System unavailable. */
export default function ServiceUnavailablePage() {
  return <ServiceUnavailableView />;
}
