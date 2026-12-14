import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { ShellSkeleton } from "@/components/layout/shell-skeleton";
import { getSession } from "@/lib/auth/server-session";

/**
 * Server-side authentication gate for every authenticated route. The session
 * is verified against the backend (GET /auth/me) on each request — proxy.ts
 * only performs an optimistic cookie-presence check.
 */
async function AuthGate({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  switch (session.state) {
    case "anonymous":
      redirect("/login");
    case "expired":
      redirect("/session-expired");
    case "unavailable":
      redirect("/service-unavailable");
    case "authenticated":
      return <AppShell user={session.user}>{children}</AppShell>;
  }
}

export default function AuthenticatedLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AuthGate>{children}</AuthGate>
    </Suspense>
  );
}
