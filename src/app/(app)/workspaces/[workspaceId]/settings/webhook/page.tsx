import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { WebhookSettings } from "@/features/workspaces/webhook-settings";

export const metadata: Metadata = { title: "Webhook configuration" };

/** S17 — Webhook configuration. */
export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <WebhookSettings />
    </Suspense>
  );
}
