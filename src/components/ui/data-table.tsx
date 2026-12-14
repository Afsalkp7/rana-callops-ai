import type { ReactNode } from "react";
import { ErrorState } from "@/components/ui/feedback";
import { TableSkeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  headerClassName?: string;
  align?: "left" | "right";
}

/**
 * Dense, horizontally scrollable table. Loading/error/empty states are
 * rendered inside the same bordered container to avoid layout shift.
 */
export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  loading,
  error,
  onRetry,
  retrying,
  empty,
  caption,
  className,
  stale,
}: {
  columns: Column<T>[];
  rows: T[] | undefined;
  getRowKey: (row: T) => string;
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  retrying?: boolean;
  empty?: ReactNode;
  caption: string;
  className?: string;
  /** Previous-page data is shown while the next page loads. */
  stale?: boolean;
}) {
  const showSkeleton = loading && !rows;
  const showError = Boolean(error) && !rows;
  const showEmpty = !showSkeleton && !showError && rows?.length === 0;

  return (
    <div className={cn("overflow-hidden rounded-lg border border-border bg-surface", className)}>
      {showSkeleton ? (
        <TableSkeleton columns={Math.min(columns.length, 6)} />
      ) : showError ? (
        <ErrorState error={error} onRetry={onRetry} retrying={retrying} compact />
      ) : showEmpty ? (
        empty
      ) : (
        <div className="overflow-x-auto">
          <table className={cn("w-full border-collapse text-left", stale && "opacity-60 transition-opacity")}>
            <caption className="sr-only">{caption}</caption>
            <thead className="border-b border-border bg-surface-muted">
              <tr>
                {columns.map((column) => (
                  <th
                    key={column.key}
                    scope="col"
                    className={cn(
                      "whitespace-nowrap px-4 py-2.5 text-label-md text-text-secondary",
                      column.align === "right" && "text-right",
                      column.headerClassName,
                    )}
                  >
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-divider">
              {rows?.map((row) => (
                <tr key={getRowKey(row)} className="hover:bg-surface-muted/60">
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={cn(
                        "px-4 py-2.5 align-middle text-body-sm text-text tabular-nums",
                        column.align === "right" && "text-right",
                        column.className,
                      )}
                    >
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
