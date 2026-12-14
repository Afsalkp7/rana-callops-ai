"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Pagination as PaginationMeta } from "@/lib/api/types";
import { formatNumber } from "@/lib/utils/format";

export const PAGE_SIZES = [10, 25, 50, 100] as const;

export function paginationRange(meta: Pick<PaginationMeta, "page" | "limit" | "total">): { from: number; to: number } {
  if (meta.total === 0) return { from: 0, to: 0 };
  const from = (meta.page - 1) * meta.limit + 1;
  const to = Math.min(meta.page * meta.limit, meta.total);
  return { from: Math.min(from, meta.total), to };
}

export function Pagination({
  meta,
  onPageChange,
  onLimitChange,
  noun = "records",
  disabled,
}: {
  meta: PaginationMeta | undefined;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  noun?: string;
  disabled?: boolean;
}) {
  if (!meta) return null;
  const { from, to } = paginationRange(meta);
  const totalPages = Math.max(1, meta.totalPages);
  const hasPrevious = meta.page > 1;
  const hasNext = meta.hasNextPage;

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col gap-3 text-body-sm text-text-secondary sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="tabular-nums" aria-live="polite">
        Showing {formatNumber(from)}–{formatNumber(to)} of {formatNumber(meta.total)} {noun}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {onLimitChange ? (
          <label className="flex items-center gap-2">
            <span className="sr-only">Rows per page</span>
            <select
              value={meta.limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              disabled={disabled}
              className="h-8 rounded-md border border-border bg-surface px-2 text-label-md text-text"
            >
              {PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size} per page
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <span className="tabular-nums">
          Page {formatNumber(meta.page)} of {formatNumber(totalPages)}
        </span>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(meta.page - 1)}
          disabled={!hasPrevious || disabled}
          aria-label="Previous page"
        >
          <ChevronLeft className="size-4" aria-hidden />
          <span className="hidden sm:inline">Previous</span>
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(meta.page + 1)}
          disabled={!hasNext || disabled}
          aria-label="Next page"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="size-4" aria-hidden />
        </Button>
      </div>
    </nav>
  );
}
