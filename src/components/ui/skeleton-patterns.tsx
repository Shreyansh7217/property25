import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { Skeleton } from "./skeleton";
import {
  PropertyCardSkeleton,
  PropertyDetailsSkeleton,
  SearchResultsLoadingState,
} from "@/components/loading/property-skeletons";

export {
  PropertyCardSkeleton,
  PropertyDetailsSkeleton as PropertyDetailSkeleton,
  SearchResultsLoadingState as PropertySearchSkeleton,
};

/**
 * Reusable Layout-Matched Skeleton Patterns for property25.
 * Dimensions mirror final rendered components to avoid CLS while respecting
 * prefers-reduced-motion via globals.css.
 */

export function ProjectCardSkeleton({
  featuredSingle = false,
  className,
}: {
  featuredSingle?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle",
        featuredSingle ? "grid grid-cols-1 lg:grid-cols-12" : "flex flex-col",
        className
      )}
    >
      <Skeleton
        className={cn(
          "w-full rounded-none",
          featuredSingle
            ? "aspect-[16/10] lg:col-span-6 lg:aspect-auto lg:min-h-[320px]"
            : "aspect-[16/9]"
        )}
      />
      <div
        className={cn(
          "flex flex-1 flex-col justify-between",
          featuredSingle && "lg:col-span-6"
        )}
      >
        <div className="space-y-3 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-5 w-32 rounded-md" />
            <Skeleton className="h-5 w-28 rounded-md" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
          <div className="space-y-2 rounded-xl border border-border/70 bg-warm/45 px-3.5 py-2.5">
            <div className="flex items-center gap-4">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-28" />
            </div>
            <div className="border-t border-border/50 pt-1.5">
              <Skeleton className="h-3 w-48" />
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-border/80 bg-warm/70 px-5 py-4 sm:px-6">
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-6 w-36" />
          </div>
          <Skeleton className="h-9 w-32 rounded-lg" />
        </div>
      </div>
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

export function TextSkeleton({
  lines = 3,
  className,
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={cn("space-y-2", className)}>
      {Array.from({ length: lines }).map((_, idx) => (
        <Skeleton
          key={idx}
          className={cn("h-4", idx === lines - 1 ? "w-2/3" : "w-full")}
        />
      ))}
    </div>
  );
}

export function AvatarSkeleton({
  size = "md",
  withLabel = false,
  className,
}: {
  size?: "sm" | "md" | "lg";
  withLabel?: boolean;
  className?: string;
}) {
  const dim = size === "sm" ? "size-8" : size === "lg" ? "size-12" : "size-10";
  return (
    <div aria-hidden="true" className={cn("inline-flex items-center gap-3", className)}>
      <Skeleton className={cn("shrink-0 rounded-full", dim)} />
      {withLabel ? (
        <div className="space-y-1.5">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-3 w-20" />
        </div>
      ) : null}
    </div>
  );
}

export function PropertyImageSkeleton({
  aspect = "16/10",
  className,
}: {
  aspect?: "16/10" | "16/9" | "4/3" | "square";
  className?: string;
}) {
  const aspectClass =
    aspect === "16/9"
      ? "aspect-video"
      : aspect === "4/3"
        ? "aspect-[4/3]"
        : aspect === "square"
          ? "aspect-square"
          : "aspect-[16/10]";
  return (
    <Skeleton
      aria-hidden="true"
      className={cn("w-full rounded-lg", aspectClass, className)}
    />
  );
}

export function FormSkeleton({
  fields = 4,
  className,
}: {
  fields?: number;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-label="Loading form"
      className={cn("space-y-4 rounded-xl border border-border bg-surface p-5", className)}
    >
      {Array.from({ length: fields }).map((_, idx) => (
        <div key={idx} className="space-y-1.5">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-11 w-full rounded-md" />
        </div>
      ))}
      <Skeleton className="h-11 w-40 rounded-md" />
    </div>
  );
}

export function GallerySkeleton({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-label="Loading property gallery"
      className={cn("grid grid-cols-1 gap-3 md:grid-cols-3", className)}
    >
      <Skeleton className="aspect-[16/10] w-full rounded-xl md:col-span-2 md:aspect-auto md:min-h-[340px]" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-1">
        <Skeleton className="aspect-[16/10] w-full rounded-xl md:min-h-[164px]" />
        <Skeleton className="aspect-[16/10] w-full rounded-xl md:min-h-[164px]" />
      </div>
    </div>
  );
}

export function SectionSkeleton({
  cardCount = 3,
  className,
}: {
  cardCount?: number;
  className?: string;
}) {
  return (
    <div role="status" aria-label="Loading section" className={cn("space-y-5", className)}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-7 w-64" />
        </div>
        <Skeleton className="h-9 w-28 rounded-md" />
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cardCount }).map((_, idx) => (
          <PropertyCardSkeleton key={idx} />
        ))}
      </div>
    </div>
  );
}
