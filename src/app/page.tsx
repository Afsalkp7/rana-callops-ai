import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ShellSkeleton } from "@/components/layout/shell-skeleton";
import { getSession } from "@/lib/auth/server-session";

/** Role-based landing redirect. */
async function RoleRedirect(): Promise<never> {
  const session = await getSession();
  if (session.state === "expired") redirect("/session-expired");
  if (session.state === "unavailable") redirect("/service-unavailable");
  if (session.state !== "authenticated") redirect("/login");
  redirect(session.user.platformRole === "admin" ? "/admin/dashboard" : "/select-workspace");
}

export default function HomePage() {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <RoleRedirect />
    </Suspense>
  );
}
