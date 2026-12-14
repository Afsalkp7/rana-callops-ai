import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";

export function MetricCard({
  label,
  value,
  hint,
  loading,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  loading?: boolean;
  className?: string;
}) {
  return (
    <article className={cn("flex min-w-0 flex-col gap-1 rounded-lg border border-border bg-surface p-4", className)}>
      <span className="text-label-md text-text-secondary">{label}</span>
      {loading ? (
        <Skeleton className="mt-1 h-8 w-28" />
      ) : (
        <p className="truncate font-headline text-headline-lg tabular-nums text-text">{value}</p>
      )}
      {hint ? <span className="text-body-sm text-text-muted">{hint}</span> : null}
    </article>
  );
}
