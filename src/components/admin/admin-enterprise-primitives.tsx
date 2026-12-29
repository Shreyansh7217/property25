"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Inbox,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";

/**
 * Property25 — Super Admin Enterprise Design System Primitives (Prompts 41–47)
 *
 * Strictly governed by the approved Property25 Brand Palette:
 * - Burgundy Prime (#6B0F29 / burgundy-700) for primary actions & active navigation
 * - Slate Blue (#2F4A64 / slate-blue-700) for supporting info & secondary metrics
 * - Soft Gray (#D5D9DD / p25-neutral-200) for crisp enterprise borders
 * - Ivory Creme (#F8F4EA / ivory-50) for restrained elevated accent surfaces
 * - Deep Slate (#1E2936 / p25-neutral-900) for primary typography
 */

export interface AdminPageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  statusBadge?: React.ReactNode;
  controls?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  statusBadge,
  controls,
  actions,
  className,
}: AdminPageHeaderProps) {
  return (
    <header
      className={cn(
        "flex flex-col gap-4 border-b border-p25-neutral-200 pb-5 lg:flex-row lg:items-end lg:justify-between",
        className
      )}
    >
      <div className="min-w-0 space-y-1.5">
        {eyebrow || statusBadge ? (
          <div className="flex flex-wrap items-center gap-2">
            {eyebrow ? (
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-burgundy-700">
                {eyebrow}
              </span>
            ) : null}
            {statusBadge}
          </div>
        ) : null}
        <h1 className="font-display text-2xl font-bold tracking-tight text-p25-neutral-900 sm:text-[30px] sm:leading-[1.18]">
          {title}
        </h1>
        {description ? (
          <p className="max-w-3xl text-[13px] leading-relaxed text-slate-blue-700 sm:text-sm">
            {description}
          </p>
        ) : null}
      </div>

      {controls || actions ? (
        <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
          {controls}
          {actions}
        </div>
      ) : null}
    </header>
  );
}

export type AdminMetricTone = "brand" | "slate" | "success" | "warning" | "danger";

export interface AdminMetricCardProps {
  label: string;
  value: string | number;
  supportingText?: string;
  periodTag?: string;
  icon?: React.ReactNode;
  tone?: AdminMetricTone;
  href?: string;
  className?: string;
  testId?: string;
}

const METRIC_ICON_STYLES: Record<AdminMetricTone, string> = {
  brand: "border-burgundy-200/80 bg-burgundy-50 text-burgundy-700",
  slate: "border-slate-blue-200/80 bg-slate-blue-50 text-slate-blue-700",
  success: "border-emerald-200/80 bg-emerald-50 text-emerald-700",
  warning: "border-amber-200/80 bg-amber-50 text-amber-800",
  danger: "border-rose-200/80 bg-rose-50 text-rose-700",
};

export function AdminMetricCard({
  label,
  value,
  supportingText,
  periodTag,
  icon,
  tone = "slate",
  href,
  className,
  testId,
}: AdminMetricCardProps) {
  const cardBody = (
    <>
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <p className="text-xs font-semibold leading-snug text-slate-blue-700">{label}</p>
          {periodTag ? (
            <span className="mt-1 inline-flex rounded bg-ivory-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-blue-700">
              {periodTag}
            </span>
          ) : null}
        </div>
        {icon ? (
          <span
            className={cn(
              "hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border sm:flex",
              METRIC_ICON_STYLES[tone]
            )}
          >
            {icon}
          </span>
        ) : null}
      </div>

      <p className="mt-3 break-words font-display text-[22px] font-bold leading-none tracking-tight text-p25-neutral-900 tabular-nums sm:text-[28px]">
        {value}
      </p>

      {supportingText ? (
        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-p25-neutral-100 pt-2.5 text-xs text-slate-blue-700">
          <span className="min-w-0 leading-snug">{supportingText}</span>
          {href ? (
            <ArrowUpRight
              className="h-3.5 w-3.5 shrink-0 text-slate-blue-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-burgundy-700"
              aria-hidden="true"
            />
          ) : null}
        </div>
      ) : null}
    </>
  );

  const classes = cn(
    "group flex h-full flex-col justify-between rounded-xl border border-p25-neutral-200 bg-surface p-3.5 shadow-subtle transition-[border-color,box-shadow] duration-150 sm:p-5",
    href && "hover:border-burgundy-300 hover:shadow-architectural focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    className
  );

  if (href) {
    return (
      <Link href={href} data-testid={testId} className={classes}>
        {cardBody}
      </Link>
    );
  }

  return (
    <div data-testid={testId} className={classes}>
      {cardBody}
    </div>
  );
}

export interface AdminPanelProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  action?: React.ReactNode;
  footer?: React.ReactNode;
  noPadding?: boolean;
  children: React.ReactNode;
  className?: string;
  testId?: string;
}

export function AdminPanel({
  title,
  description,
  icon,
  badge,
  action,
  footer,
  noPadding = false,
  children,
  className,
  testId,
}: AdminPanelProps) {
  return (
    <section
      data-testid={testId}
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border border-p25-neutral-200 bg-surface shadow-subtle",
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-p25-neutral-200/80 px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="flex min-w-0 flex-1 basis-56 items-start gap-3">
          {icon ? (
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-p25-neutral-200 bg-ivory-50 text-burgundy-700">
              {icon}
            </span>
          ) : null}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-bold tracking-tight text-p25-neutral-900">
                {title}
              </h2>
              {badge}
            </div>
            {description ? (
              <p className="mt-0.5 text-xs leading-relaxed text-slate-blue-700">
                {description}
              </p>
            ) : null}
          </div>
        </div>
        {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
      </div>

      <div className={cn("flex-1", !noPadding && "p-4 sm:p-5")}>{children}</div>

      {footer ? (
        <div className="border-t border-p25-neutral-200/80 bg-ivory-50/60 px-5 py-3 text-xs text-slate-blue-700">
          {footer}
        </div>
      ) : null}
    </section>
  );
}

export type AdminStatusFamily =
  | "user"
  | "verification"
  | "moderation"
  | "publication"
  | "project"
  | "lead"
  | "transaction"
  | "support"
  | "feature";

export function AdminFamilyStatusBadge({
  status,
  family,
  label,
  className,
}: {
  status: string;
  family?: AdminStatusFamily;
  label?: string;
  className?: string;
}) {
  const normalized = String(status || "UNKNOWN").toUpperCase();

  let toneClasses = "border-p25-neutral-300 bg-p25-neutral-100 text-p25-neutral-800";
  let dotClasses = "bg-p25-neutral-500";

  if (
    [
      "ACTIVE",
      "PUBLISHED",
      "APPROVED",
      "VERIFIED",
      "CAPTURED",
      "RESOLVED",
      "CLOSED_WON",
      "AVAILABLE",
      "COMPLETED",
    ].includes(normalized)
  ) {
    toneClasses = "border-emerald-200 bg-emerald-50 text-emerald-800";
    dotClasses = "bg-emerald-600";
  } else if (
    [
      "PENDING",
      "PENDING_MODERATION",
      "PENDING_REVIEW",
      "PENDING_APPROVAL",
      "PENDING_VERIFICATION",
      "UNDER_REVIEW",
      "CHANGES_REQUESTED",
      "CREATING",
      "NEW",
      "OPEN",
      "IN_PROGRESS",
      "PARTIAL",
    ].includes(normalized)
  ) {
    toneClasses = "border-amber-200 bg-amber-50 text-amber-900";
    dotClasses = "bg-amber-600";
  } else if (
    [
      "REJECTED",
      "SUSPENDED",
      "FAILED",
      "CLOSED_LOST",
      "DEAD_LETTER",
      "BANNED",
      "RESTRICTED",
    ].includes(normalized)
  ) {
    toneClasses = "border-rose-200 bg-rose-50 text-rose-800";
    dotClasses = "bg-rose-600";
  } else if (
    ["CONTACTED", "QUALIFIED", "SITE_VISIT_SCHEDULED", "REFUNDED", "PARTIALLY_REFUNDED"].includes(
      normalized
    )
  ) {
    toneClasses = "border-slate-blue-200 bg-slate-blue-50 text-slate-blue-800";
    dotClasses = "bg-slate-blue-700";
  } else if (["COMING_SOON", "LOCKED"].includes(normalized)) {
    toneClasses = "border-burgundy-200 bg-ivory-100 text-burgundy-700";
    dotClasses = "bg-burgundy-700";
  }

  const humanLabel =
    label ??
    (normalized === "ACTIVE" && family === "publication"
      ? "Published"
      : normalized === "PENDING_MODERATION"
        ? "Pending Review"
        : normalized === "PENDING_REVIEW"
          ? "Pending Review"
          : normalized === "CHANGES_REQUESTED"
            ? "Changes Requested"
            : normalized === "CLOSED_WON"
              ? "Converted"
              : normalized === "COMING_SOON"
                ? "Coming Soon"
                : normalized
                    .toLowerCase()
                    .split("_")
                    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ""))
                    .join(" "));

  return (
    <span
      data-status-family={family}
      className={cn(
        "inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-[11px] font-semibold",
        toneClasses,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotClasses)} aria-hidden="true" />
      <span>{humanLabel}</span>
    </span>
  );
}

export interface AdminDataTableColumn<T> {
  id: string;
  header: string;
  align?: "left" | "right" | "center";
  sortable?: boolean;
  headerClassName?: string;
  cellClassName?: string;
  render: (row: T) => React.ReactNode;
}

export interface AdminDataTableProps<T> {
  columns: readonly AdminDataTableColumn<T>[];
  rows: readonly T[];
  getRowKey: (row: T) => string;
  caption?: string;
  density?: "standard" | "compact";
  sortKey?: string | null;
  sortDirection?: "asc" | "desc";
  onSortChange?: (columnId: string) => void;
  loading?: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
  emptyState?: React.ReactNode;
  pagination?: {
    page: number;
    totalPages: number;
    totalCount: number;
    onPageChange: (nextPage: number) => void;
  };
  minWidthClassName?: string;
  className?: string;
}

export function AdminDataTable<T>({
  columns,
  rows,
  getRowKey,
  caption,
  density = "standard",
  sortKey,
  sortDirection = "desc",
  onSortChange,
  loading = false,
  errorMessage = null,
  onRetry,
  emptyState,
  pagination,
  minWidthClassName = "min-w-[640px]",
  className,
}: AdminDataTableProps<T>) {
  if (loading) {
    return <AdminLoadingPanel rows={5} />;
  }

  if (errorMessage) {
    return <AdminErrorPanel message={errorMessage} onRetry={onRetry} />;
  }

  if (rows.length === 0) {
    return (
      <>
        {emptyState ?? (
          <AdminEmptyPanel
            title="No matching records"
            description="Try a different search or clear the filters."
          />
        )}
      </>
    );
  }

  const rowPadding = density === "compact" ? "px-3 py-2.5" : "px-4 py-3.5";
  const headerPadding = density === "compact" ? "h-10 px-3" : "h-11 px-4";

  const canSort = Boolean(onSortChange) && columns.some((col) => col.sortable);

  // On a phone each row becomes a card: first column on top, then label and value lines,
  // and the header row shrinks to the columns that can be sorted.
  // It is the same markup, so nothing is rendered twice and the roles keep it a table.
  return (
    <div className={cn("overflow-hidden", className)}>
      <div className="overflow-x-auto">
        <table
          role="table"
          className={cn(
            "w-full border-collapse text-left text-[13px] max-md:block max-md:!min-w-0",
            minWidthClassName
          )}
        >
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead
            role="rowgroup"
            className={cn(
              "border-b border-p25-neutral-200 bg-ivory-50/80 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-blue-700",
              canSort ? "max-md:block" : "max-md:hidden"
            )}
          >
            <tr
              role="row"
              className="max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-4 max-md:gap-y-1 max-md:px-4 max-md:py-2 max-md:before:content-['Sort:']"
            >
              {columns.map((col) => {
                const isSorted = sortKey === col.id;
                const alignClass =
                  col.align === "right"
                    ? "text-right"
                    : col.align === "center"
                      ? "text-center"
                      : "text-left";
                return (
                  <th
                    key={col.id}
                    role="columnheader"
                    scope="col"
                    aria-sort={
                      isSorted
                        ? sortDirection === "asc"
                          ? "ascending"
                          : "descending"
                        : undefined
                    }
                    className={cn(
                      headerPadding,
                      alignClass,
                      col.headerClassName,
                      col.sortable && onSortChange
                        ? "max-md:flex max-md:h-8 max-md:w-auto max-md:items-center max-md:px-0"
                        : "max-md:hidden"
                    )}
                  >
                    {col.sortable && onSortChange ? (
                      <button
                        type="button"
                        onClick={() => onSortChange(col.id)}
                        className={cn(
                          "inline-flex items-center gap-1 font-bold uppercase tracking-[0.08em] text-slate-blue-700 transition-colors hover:text-burgundy-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          col.align === "right" && "flex-row-reverse"
                        )}
                      >
                        <span>{col.header}</span>
                        {isSorted ? (
                          sortDirection === "asc" ? (
                            <ArrowUp className="h-3 w-3 text-burgundy-700" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="h-3 w-3 text-burgundy-700" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-60" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody role="rowgroup" className="divide-y divide-p25-neutral-200/70 max-md:block">
            {rows.map((row) => (
              <tr
                key={getRowKey(row)}
                role="row"
                className="transition-colors hover:bg-ivory-50/60 max-md:block max-md:px-4 max-md:py-3"
              >
                {columns.map((col, colIndex) => {
                  const isPlain = colIndex === 0 || /^(actions?|select)$/.test(col.id);
                  const alignClass =
                    col.align === "right"
                      ? "text-right tabular-nums"
                      : col.align === "center"
                        ? "text-center"
                        : "text-left";
                  return (
                    <td
                      key={col.id}
                      role="cell"
                      data-label={isPlain ? undefined : col.header}
                      className={cn(
                        rowPadding,
                        alignClass,
                        col.cellClassName,
                        isPlain
                          ? "max-md:block max-md:px-0 max-md:py-1.5 max-md:text-left"
                          : "max-md:flex max-md:items-center max-md:justify-between max-md:gap-4 max-md:px-0 max-md:py-1.5 max-md:text-right max-md:before:shrink-0 max-md:before:text-[11px] max-md:before:font-semibold max-md:before:text-slate-blue-700 max-md:before:content-[attr(data-label)]"
                      )}
                    >
                      {col.render(row)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-p25-neutral-200 bg-ivory-50/50 px-4 py-3 text-xs text-slate-blue-700">
          <span className="tabular-nums">
            Page <strong className="text-p25-neutral-900">{pagination.page}</strong> of{" "}
            <strong className="text-p25-neutral-900">{pagination.totalPages}</strong> ·{" "}
            <strong className="text-p25-neutral-900">
              {pagination.totalCount.toLocaleString("en-IN")}
            </strong>{" "}
            total
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={pagination.page <= 1}
              onClick={() => pagination.onPageChange(Math.max(1, pagination.page - 1))}
              className="h-8 gap-1 px-2.5 text-xs"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Previous</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() =>
                pagination.onPageChange(Math.min(pagination.totalPages, pagination.page + 1))
              }
              className="h-8 gap-1 px-2.5 text-xs"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export interface AdminFilterChip {
  id: string;
  label: string;
  onRemove: () => void;
}

export function AdminFilterToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search records...",
  filters,
  activeChips = [],
  onClearAll,
  resultCountLabel,
  actions,
  className,
}: {
  searchValue: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder?: string;
  filters?: React.ReactNode;
  activeChips?: readonly AdminFilterChip[];
  onClearAll?: () => void;
  resultCountLabel?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "space-y-3 rounded-xl border border-p25-neutral-200 bg-surface p-4 shadow-subtle",
        className
      )}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-[280px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-blue-600"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="h-10 w-full rounded-lg border border-p25-neutral-200 bg-ivory-50/60 pl-9 pr-8 text-[13px] text-p25-neutral-900 placeholder:text-slate-blue-600/80 transition-colors focus:border-burgundy-700 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-ring/20"
            />
            {searchValue ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => onSearchChange("")}
                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-slate-blue-600 hover:bg-p25-neutral-100 hover:text-p25-neutral-900"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
          {filters}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {resultCountLabel ? (
            <span className="text-xs font-medium text-slate-blue-700 tabular-nums">
              {resultCountLabel}
            </span>
          ) : null}
          {actions}
        </div>
      </div>

      {activeChips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-p25-neutral-100 pt-2.5">
          <span className="text-[11px] font-semibold text-slate-blue-700">Active filters:</span>
          {activeChips.map((chip) => (
            <span
              key={chip.id}
              className="inline-flex items-center gap-1 rounded-full border border-burgundy-200 bg-ivory-100 px-2.5 py-0.5 text-[11px] font-semibold text-burgundy-700"
            >
              <span>{chip.label}</span>
              <button
                type="button"
                aria-label={`Remove ${chip.label}`}
                onClick={chip.onRemove}
                className="rounded-full p-0.5 hover:bg-burgundy-100"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
          {onClearAll ? (
            <button
              type="button"
              onClick={onClearAll}
              className="text-[11px] font-semibold text-slate-blue-700 underline-offset-2 hover:text-burgundy-700 hover:underline"
            >
              Clear all
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function AdminEmptyPanel({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-p25-neutral-300 bg-ivory-50/40 px-6 py-10 text-center",
        className
      )}
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-p25-neutral-200 bg-surface text-slate-blue-700 shadow-subtle">
        {icon ?? <Inbox className="h-5 w-5" aria-hidden="true" />}
      </span>
      <h3 className="mt-3 font-display text-sm font-bold text-p25-neutral-900">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-blue-700">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function AdminErrorPanel({
  title = "This could not be loaded",
  message,
  onRetry,
  className,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/80 p-4 sm:flex-row sm:items-center",
        className
      )}
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-rose-700"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="text-xs font-bold text-rose-900">{title}</p>
          <p className="mt-0.5 text-xs text-rose-800/90">{message}</p>
        </div>
      </div>
      {onRetry ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onRetry}
          className="h-8 shrink-0 gap-1.5 border-rose-300 bg-surface text-xs font-semibold text-rose-800 hover:bg-rose-100"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Retry</span>
        </Button>
      ) : null}
    </div>
  );
}

export function AdminLoadingPanel({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-busy="true" aria-label="Loading panel data" className="space-y-3 p-4">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="flex items-center gap-3">
          <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function AdminExecutiveSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading Property25 Executive Dashboard"
      data-testid="admin-executive-skeleton"
      className="space-y-6"
    >
      {/* Header Skeleton */}
      <div className="flex flex-col justify-between gap-4 border-b border-p25-neutral-200 pb-5 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Skeleton className="h-3 w-36" />
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-44 rounded-lg" />
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>
      </div>

      {/* KPI Grid Skeleton */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-p25-neutral-200 bg-surface p-5 shadow-subtle"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-9 w-9 rounded-xl" />
            </div>
            <Skeleton className="mt-4 h-8 w-20" />
            <Skeleton className="mt-3 h-3 w-32" />
          </div>
        ))}
      </div>

      {/* Chart + Distribution Row Skeleton */}
      <div className="grid gap-6 xl:grid-cols-12">
        <div className="rounded-xl border border-p25-neutral-200 bg-surface p-5 xl:col-span-8">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="mt-2 h-3 w-72" />
          <Skeleton className="mt-6 h-[280px] w-full rounded-xl" />
        </div>
        <div className="rounded-xl border border-p25-neutral-200 bg-surface p-5 xl:col-span-4">
          <Skeleton className="h-5 w-40" />
          <div className="mt-5 space-y-4">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex justify-between">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-3 w-10" />
                </div>
                <Skeleton className="h-2.5 w-full rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Reusable Confirmation Dialog prepared for Prompt 42–47 Administrative Actions.
 */
export function AdminConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  busy = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl border-p25-neutral-200 bg-surface p-6">
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-bold text-p25-neutral-900">
            {title}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-slate-blue-700 sm:text-sm">
            {description}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="mt-4 gap-2 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={destructive ? "destructive" : "default"}
            disabled={busy}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
