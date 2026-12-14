"use client";

import Link from "next/link";
import { OctagonAlert, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SystemState } from "@/components/shared/system-state";

/** Route-level error boundary. Never renders error details or stack traces. */
export default function RouteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <SystemState
      icon={OctagonAlert}
      tone="error"
      title="Something went wrong"
      description="An unexpected error occurred while rendering this page. Try again, or return to your dashboard."
      actions={
        <>
          <Button onClick={reset}>
            <RefreshCw className="size-4" aria-hidden />
            Try again
          </Button>
          <Button variant="secondary" asChild>
            <Link href="/">Return to dashboard</Link>
          </Button>
        </>
      }
    />
  );
}
