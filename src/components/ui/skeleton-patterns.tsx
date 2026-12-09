import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { Skeleton } from "./skeleton";

/**
 * Reusable Layout-Matched Skeleton Patterns for property25.
 * Dimensions mirror final rendered components to avoid CLS while respecting
 * prefers-reduced-motion via globals.css.
 */

export function PropertyCardSkeleton({
  variant = "grid",
  className,
}: {
  variant?: "grid" | "list";
  className?: string;
}) {
  const isList = variant === "list";

  return (
    <div
      aria-hidden="true"
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-surface shadow-subtle",
        isList
          ? "grid grid-cols-1 md:grid-cols-[310px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)]"
          : "flex flex-col",
        className
      )}
    >
      <Skeleton
        className={cn(
          "w-full rounded-none",
          isList ? "h-56 md:h-full md:min-h-[240px]" : "aspect-[16/10]"
        )}
      />
      <div className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-5 w-32 rounded-md" />
            <Skeleton className="h-5 w-24 rounded-full" />
          </div>
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-5 w-4/5" />
          <Skeleton className="h-4 w-3/5" />
        </div>
        <div className="grid grid-cols-3 gap-2 border-t border-border/70 pt-3">
          <Skeleton className="h-7 w-full rounded-md" />
          <Skeleton className="h-7 w-full rounded-md" />
          <Skeleton className="h-7 w-full rounded-md" />
        </div>
        <div className="flex items-center justify-between border-t border-border pt-3">
          <div className="space-y-1">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3 w-32" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-28 rounded-lg" />
            <Skeleton className="h-8 w-24 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function PropertySearchSkeleton({
  cardCount = 6,
  label = "Loading property search results...",
}: {
  cardCount?: number;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="min-h-screen bg-section pb-16"
    >
      {/* Top search & taxonomy bar */}
      <div className="border-b border-border bg-surface shadow-subtle">
        <div className="mx-auto max-w-[1440px] space-y-4 px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Skeleton className="h-10 w-56 rounded-xl" />
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-8 w-24 rounded-full" />
              <Skeleton className="h-8 w-24 rounded-full" />
              <Skeleton className="h-8 w-24 rounded-full" />
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-12">
            <Skeleton className="h-11 rounded-xl md:col-span-3" />
            <Skeleton className="h-11 rounded-xl md:col-span-4" />
            <Skeleton className="h-11 rounded-xl md:col-span-3" />
            <Skeleton className="h-11 rounded-xl md:col-span-2" />
          </div>
        </div>
      </div>

      {/* Main grid: desktop filter sidebar + property cards */}
      <div className="mx-auto max-w-[1440px] space-y-5 px-4 pt-6 sm:px-6 lg:px-8">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[288px_minmax(0,1fr)]">
          <aside className="hidden space-y-4 lg:block">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-80 w-full rounded-xl" />
          </aside>
          <div className="space-y-4">
            <Skeleton className="h-14 w-full rounded-xl" />
            <div className="flex flex-col gap-5">
              {Array.from({ length: Math.min(cardCount, 4) }).map((_, idx) => (
                <PropertyCardSkeleton key={idx} variant="list" />
              ))}
            </div>
          </div>
        </div>
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function PropertyDetailSkeleton({
  label = "Loading property details...",
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="min-h-screen bg-section pb-24 pt-5 sm:pt-7"
    >
      <div className="mx-auto max-w-[1440px] space-y-6 px-4 sm:px-6 lg:px-8">
        <Skeleton className="h-4 w-72" />
        {/* Gallery Mosaic Skeleton */}
        <div className="grid gap-2.5 rounded-2xl border border-border bg-surface p-2.5 shadow-subtle lg:grid-cols-12">
          <Skeleton className="aspect-[16/10] w-full rounded-xl lg:col-span-7 lg:aspect-[16/11]" />
          <div className="hidden grid-cols-2 gap-2.5 lg:col-span-5 lg:grid">
            <Skeleton className="aspect-[16/10] h-full w-full rounded-xl" />
            <Skeleton className="aspect-[16/10] h-full w-full rounded-xl" />
            <Skeleton className="aspect-[16/10] h-full w-full rounded-xl" />
            <Skeleton className="aspect-[16/10] h-full w-full rounded-xl" />
          </div>
        </div>
        {/* Hero header */}
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle">
          <div className="flex flex-col justify-between gap-5 lg:flex-row">
            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap gap-2">
                <Skeleton className="h-6 w-20 rounded-full" />
                <Skeleton className="h-6 w-28 rounded-full" />
                <Skeleton className="h-6 w-24 rounded-full" />
              </div>
              <Skeleton className="h-9 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
            <div className="space-y-2.5 lg:text-right">
              <Skeleton className="h-10 w-44 lg:ml-auto" />
              <Skeleton className="h-4 w-32 lg:ml-auto" />
              <div className="flex gap-2 pt-1 lg:justify-end">
                <Skeleton className="h-9 w-24 rounded-lg" />
                <Skeleton className="h-9 w-24 rounded-lg" />
              </div>
            </div>
          </div>
        </div>
        {/* Two-column body */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-24 rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-56 w-full rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-[420px] w-full rounded-2xl" />
          </div>
        </div>
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function TableSkeleton({
  rows = 6,
  columns = 5,
  className,
  label = "Loading records...",
}: {
  rows?: number;
  columns?: number;
  className?: string;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-surface shadow-subtle",
        className
      )}
    >
      <div className="border-b border-border bg-surface-muted/60 px-4 py-3">
        <div
          className="grid gap-4"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: columns }).map((_, idx) => (
            <Skeleton key={idx} className="h-3.5 w-20" />
          ))}
        </div>
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <div
            key={rowIdx}
            className="grid items-center gap-4 px-4 py-3.5"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns }).map((_, colIdx) => (
              <Skeleton
                key={colIdx}
                className={cn("h-4", colIdx === 0 ? "w-4/5" : "w-3/5")}
              />
            ))}
          </div>
        ))}
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function DashboardSkeleton({
  metricCount = 4,
  showChart = true,
  tableRows = 5,
  label = "Loading dashboard workspace...",
}: {
  metricCount?: number;
  showChart?: boolean;
  tableRows?: number;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="space-y-6"
    >
      {/* Header banner */}
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle">
        <Skeleton className="h-3.5 w-36" />
        <Skeleton className="mt-2 h-8 w-64" />
        <Skeleton className="mt-2 h-4 w-96 max-w-full" />
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: metricCount }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-border bg-surface p-5 shadow-subtle"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-8 w-8 rounded-lg" />
            </div>
            <Skeleton className="mt-3 h-8 w-20" />
            <Skeleton className="mt-2 h-3 w-32" />
          </div>
        ))}
      </div>

      {/* Chart / Pipeline Region */}
      {showChart ? (
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-8 w-28 rounded-lg" />
          </div>
          <Skeleton className="mt-4 h-52 w-full rounded-xl" />
        </div>
      ) : null}

      {/* Data Table */}
      <TableSkeleton rows={tableRows} columns={5} label={label} />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function MediaLibrarySkeleton({
  itemCount = 8,
  label = "Loading media library...",
}: {
  itemCount?: number;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="space-y-5 p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-10 w-32 rounded-xl" />
          <Skeleton className="h-10 w-28 rounded-xl" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)_320px]">
        <div className="hidden space-y-2 rounded-2xl border border-border bg-surface p-4 lg:block">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-9 w-full rounded-lg" />
          ))}
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: itemCount }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-xl border border-border bg-surface p-2.5 shadow-subtle"
            >
              <Skeleton className="aspect-square w-full rounded-lg" />
              <Skeleton className="mt-2.5 h-4 w-4/5" />
              <Skeleton className="mt-1.5 h-3 w-1/2" />
            </div>
          ))}
        </div>

        <div className="hidden space-y-3 rounded-2xl border border-border bg-surface p-5 xl:block">
          <Skeleton className="aspect-[16/10] w-full rounded-xl" />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-20 w-full rounded-lg" />
        </div>
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function EditorialHubSkeleton({
  cardCount = 6,
  label = "Loading editorial content...",
}: {
  cardCount?: number;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8"
    >
      <Skeleton className="h-44 w-full rounded-3xl" />
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 5 }).map((_, idx) => (
          <Skeleton key={idx} className="h-9 w-24 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cardCount }).map((_, idx) => (
          <div
            key={idx}
            className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
          >
            <Skeleton className="aspect-[16/10] w-full rounded-none" />
            <div className="space-y-3 p-5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-6 w-11/12" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function FormWizardSkeleton({
  label = "Loading property workspace...",
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="mt-2 h-8 w-72" />
        <div className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-8">
          {Array.from({ length: 8 }).map((_, idx) => (
            <Skeleton key={idx} className="h-2.5 w-full rounded-full" />
          ))}
        </div>
      </div>
      <div className="space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-subtle">
        <Skeleton className="h-6 w-52" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-11 w-full rounded-lg" />
          <Skeleton className="h-11 w-full rounded-lg" />
          <Skeleton className="h-11 w-full rounded-lg" />
          <Skeleton className="h-11 w-full rounded-lg" />
        </div>
        <Skeleton className="h-28 w-full rounded-lg" />
        <div className="flex justify-end gap-3 pt-2">
          <Skeleton className="h-10 w-28 rounded-lg" />
          <Skeleton className="h-10 w-36 rounded-lg" />
        </div>
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}
