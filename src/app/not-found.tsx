import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SystemState } from "@/components/shared/system-state";

/** S22 — Page not found. */
export default function NotFound() {
  return (
    <SystemState
      fullPage
      icon={FileQuestion}
      code="HTTP 404"
      title="Page not found"
      description="The page you are looking for does not exist or has been moved. Check the URL or return to your dashboard."
      actions={
        <Button asChild>
          <Link href="/">Return to dashboard</Link>
        </Button>
      }
    />
  );
}
