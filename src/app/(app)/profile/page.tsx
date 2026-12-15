import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { ProfileView } from "@/features/profile/profile-view";

export const metadata: Metadata = { title: "My profile" };

/** S20 — User profile. */
export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProfileView />
    </Suspense>
  );
}
