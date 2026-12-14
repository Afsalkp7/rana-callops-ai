import Link from "next/link";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SystemState } from "@/components/shared/system-state";

/** S21 — Access denied. Reveals nothing about the requested resource. */
export function AccessDenied({ homeHref = "/" }: { homeHref?: string }) {
  return (
    <SystemState
      icon={Lock}
      code="HTTP 403"
      title="Access denied"
      tone="error"
      description="You do not have permission to view this resource. If you believe this is an error, contact your platform administrator."
      actions={
        <Button asChild>
          <Link href={homeHref}>Return to dashboard</Link>
        </Button>
      }
    />
  );
}
