import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { AdminDashboard } from "@/features/admin/admin-dashboard";

export const metadata: Metadata = { title: "Platform admin" };

/** S03 — Platform admin dashboard. */
export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AdminDashboard />
    </Suspense>
  );
}
