import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/shell-skeleton";
import { AccessDenied } from "@/components/shared/access-denied";
import { getSession } from "@/lib/auth/server-session";

/** Server-side platform-admin gate. Customers receive S21 (access denied). */
async function AdminGate({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (session.state !== "authenticated" || session.user.platformRole !== "admin") {
    return <AccessDenied homeHref="/" />;
  }
  return <>{children}</>;
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}
