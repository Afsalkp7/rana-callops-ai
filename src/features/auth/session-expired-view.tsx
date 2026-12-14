"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SystemState } from "@/components/shared/system-state";
import { api } from "@/lib/api/endpoints";

export function SessionExpiredView() {
  const queryClient = useQueryClient();

  useEffect(() => {
    // Drop any cached tenant data and the stale HttpOnly cookie.
    queryClient.clear();
    api.auth.logout().catch(() => undefined);
  }, [queryClient]);

  return (
    <SystemState
      fullPage
      icon={Clock}
      tone="warning"
      title="Your session has expired"
      description="For your security, you have been signed out. Sign in again to continue where you left off."
      actions={
        <Button asChild>
          <Link href="/login?reason=expired">Sign in again</Link>
        </Button>
      }
    />
  );
}
