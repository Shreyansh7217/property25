"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

export interface PropertyPaginationProps {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
  rangeStart: number;
  rangeEnd: number;
  loading?: boolean;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange?: (nextPageSize: number) => void;
}

const SUPPORTED_PAGE_SIZES = [12, 24] as const;

/**
 * Computes windowed page numbers with ellipsis tokens (`"ellipsis"`),
 * always showing page 1, final page, and neighbors around currentPage.
 */
export function buildPaginationTokens(
  currentPage: number,
  totalPages: number
): Array<number | "ellipsis"> {
  if (totalPages <= 1) return [1];
  const visible = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1
  );

  const tokens: Array<number | "ellipsis"> = [];
  for (let i = 0; i < visible.length; i++) {
    const page = visible[i]!;
    const prev = visible[i - 1];
    if (prev !== undefined && page - prev > 1) {
      tokens.push("ellipsis");
    }
    tokens.push(page);
  }
  return tokens;
}

/**
 * Premium Property25 Pagination Bar (Phase 14 — Concept C):
 * - 40px WCAG touch target controls with Burgundy Prime active page indicator.
 * - Accurate `Showing X–Y of Z properties · Page A of B` summary.
 * - Optional Per-Page switcher (`12` / `24`, backed by `search-config.ts` `1..40` contract)
 *   only when total matching inventory exceeds 12.
 * - Explicit recovery banner when a deep-linked `page` exceeds `totalPages`.
 */
export function PropertyPagination({
  currentPage,
  totalPages,
  totalCount,
  pageSize,
  rangeStart,
  rangeEnd,
  loading = false,
  onPageChange,
  onPageSizeChange,
}: PropertyPaginationProps) {
  const isOutOfRange = totalPages > 0 && currentPage > totalPages;

  if (isOutOfRange) {
    return (
      <nav
        aria-label="Results pagination"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-warm/70 px-4 py-3.5 shadow-subtle"
      >
        <p className="text-xs font-medium text-foreground">
          Page <strong className="font-bold tabular-nums">{currentPage}</strong>{" "}
          exceeds the{" "}
          <strong className="font-bold tabular-nums">{totalPages}</strong>{" "}
          available {totalPages === 1 ? "page" : "pages"} for this search.
        </p>
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={loading}
          onClick={() => onPageChange(1)}
          className="h-10 px-4 text-xs font-semibold"
        >
          Go to Page 1
        </Button>
      </nav>
    );
  }

  if (totalPages <= 1) return null;

  const tokens = buildPaginationTokens(currentPage, totalPages);

  return (
    <nav
      aria-label="Results pagination"
      className="flex flex-col gap-3 rounded-xl border border-border bg-surface px-4 py-3.5 shadow-subtle sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <p className="text-xs font-medium text-muted-foreground tabular-nums">
          Showing{" "}
          <strong className="font-semibold text-foreground">
            {rangeStart}–{rangeEnd}
          </strong>{" "}
          of{" "}
          <strong className="font-semibold text-foreground">{totalCount}</strong>{" "}
          {totalCount === 1 ? "property" : "properties"} · Page{" "}
          <strong className="font-semibold text-foreground">
            {currentPage}
          </strong>{" "}
          of{" "}
          <strong className="font-semibold text-foreground">{totalPages}</strong>
        </p>

        {onPageSizeChange && totalCount > 12 ? (
          <div
            role="group"
            aria-label="Properties per page"
            className="inline-flex items-center gap-1 text-xs text-muted-foreground"
          >
            <span className="text-[11px] font-semibold text-slate-blue-700">
              Show:
            </span>
            {SUPPORTED_PAGE_SIZES.map((size) => {
              const active = pageSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  disabled={loading}
                  aria-pressed={active}
                  onClick={() => {
                    if (!active) onPageSizeChange(size);
                  }}
                  className={cn(
                    "min-h-7 rounded-md border px-2 text-[11px] font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "border-primary bg-primary-subtle text-primary"
                      : "border-border bg-surface text-foreground hover:bg-surface-muted"
                  )}
                >
                  {size}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={currentPage <= 1 || loading}
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          className="h-10 gap-1 rounded-lg border-border bg-surface px-3 text-xs font-semibold text-foreground hover:border-primary/40 hover:bg-primary-subtle hover:text-primary disabled:border-border disabled:bg-surface-muted/70 disabled:text-muted-foreground"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>Previous</span>
        </Button>

        {tokens.map((token, idx) =>
          token === "ellipsis" ? (
            <span
              key={`ellipsis-${idx}`}
              aria-hidden="true"
              className="px-1.5 text-xs font-semibold text-muted-foreground"
            >
              …
            </span>
          ) : (
            <Button
              key={token}
              type="button"
              size="sm"
              disabled={loading}
              variant={token === currentPage ? "primary" : "outline"}
              aria-label={`Page ${token}`}
              aria-current={token === currentPage ? "page" : undefined}
              onClick={() => onPageChange(token)}
              className={cn(
                "h-10 min-w-[40px] rounded-lg px-3 text-xs font-bold tabular-nums",
                token !== currentPage &&
                  "border-border bg-surface text-foreground hover:border-primary/40 hover:bg-primary-subtle hover:text-primary"
              )}
            >
              {token}
            </Button>
          )
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={currentPage >= totalPages || loading}
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          className="h-10 gap-1 rounded-lg border-border bg-surface px-3 text-xs font-semibold text-foreground hover:border-primary/40 hover:bg-primary-subtle hover:text-primary disabled:border-border disabled:bg-surface-muted/70 disabled:text-muted-foreground"
        >
          <span>Next</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
