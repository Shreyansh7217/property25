import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";
import { DelayedLoadingBanner } from "./loading-primitives";

/**
 * Layout-matched Property Card Skeleton for horizontal (list), grid, featured,
 * and compact variants. Dimensions mirror production `PropertyCard` (`rounded-xl`)
 * to prevent Cumulative Layout Shift (CLS = 0) when live data arrives.
 */
export function PropertyCardSkeleton({
  variant = "grid",
  className,
}: {
  variant?: "grid" | "list" | "featured" | "compact";
  className?: string;
}) {
  const isList = variant === "list";
  const isCompact = variant === "compact";

  return (
    <div
      aria-hidden="true"
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-surface shadow-subtle",
        isList
          ? "grid grid-cols-1 md:grid-cols-[248px_minmax(0,1fr)] lg:grid-cols-[244px_minmax(0,1fr)] xl:grid-cols-[288px_minmax(0,1fr)]"
          : "flex flex-col",
        className
      )}
    >
      <Skeleton
        className={cn(
          "w-full rounded-none",
          isList
            ? "aspect-[16/10] md:aspect-auto md:h-full md:min-h-[224px]"
            : isCompact
              ? "aspect-[16/9]"
              : "aspect-[16/10]"
        )}
      />

      <div className="flex flex-1 flex-col justify-between">
        <div
          className={cn(
            "flex flex-1 flex-col justify-between",
            isList
              ? "gap-3 p-4 sm:px-5 sm:py-4"
              : isCompact
                ? "gap-3 p-3.5 sm:p-4"
                : "gap-3.5 p-4 sm:p-5"
          )}
        >
          {isList ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-5 w-28 rounded-md" />
                  <Skeleton className="h-5 w-24 rounded-md" />
                </div>
                <Skeleton className="hidden h-4 w-20 md:block" />
              </div>
              <div className="flex flex-col justify-between gap-2 md:flex-row md:items-start">
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-5 w-4/5" />
                  <Skeleton className="h-3.5 w-44" />
                </div>
                <div className="space-y-1 md:text-right">
                  <Skeleton className="h-7 w-28 md:ml-auto" />
                  <Skeleton className="h-3.5 w-20 md:ml-auto" />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-5 w-28 rounded-md" />
                <Skeleton className="h-5 w-24 rounded-md" />
              </div>
              <div className="space-y-1">
                <Skeleton className="h-7 w-32" />
                <Skeleton className="h-3.5 w-20" />
              </div>
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-3/5" />
              </div>
              <Skeleton className="h-3.5 w-2/3" />
            </div>
          )}

          <div className="space-y-2 rounded-xl border border-border/70 bg-warm/45 p-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Skeleton className="h-7 w-full rounded" />
              <Skeleton className="h-7 w-full rounded" />
              <Skeleton className="hidden h-7 w-full rounded sm:block" />
              <Skeleton className="hidden h-7 w-full rounded sm:block" />
            </div>
            <div className="border-t border-border/50 pt-1.5">
              <Skeleton className="h-3 w-48 rounded" />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border/80 bg-warm/65 px-4 py-2.5 sm:px-5">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3 w-20" />
          </div>
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-8 w-20 rounded-lg" />
            <Skeleton className="h-8 w-24 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Horizontal list stack of property card skeletons (Search Results default List view).
 */
export function PropertyListSkeleton({
  count = 4,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn("flex flex-col gap-4", className)}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <PropertyCardSkeleton key={idx} variant="list" />
      ))}
    </div>
  );
}

/**
 * Responsive grid of property card skeletons (Homepage Featured, Grid Results,
 * Similar Properties, Saved Properties).
 */
export function PropertyGridSkeleton({
  count = 3,
  columns = 3,
  variant = "grid",
  className,
}: {
  count?: number;
  columns?: 2 | 3 | 4;
  variant?: "grid" | "featured" | "compact";
  className?: string;
}) {
  const gridCols =
    columns === 2
      ? "grid-cols-1 md:grid-cols-2"
      : columns === 4
        ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
        : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";

  return (
    <div
      aria-hidden="true"
      className={cn("grid gap-5", gridCols, className)}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <PropertyCardSkeleton key={idx} variant={variant} />
      ))}
    </div>
  );
}

/**
 * High-fidelity PDP Photography Mosaic Skeleton matching the frameless
 * 1+2 / 1+4 architectural gallery grid (lg:h-[404px] xl:h-[424px]).
 */
export function PropertyGallerySkeleton({
  className,
}: {
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "grid grid-cols-1 gap-2 overflow-hidden rounded-2xl lg:h-[364px] lg:grid-cols-12 xl:h-[382px]",
        className
      )}
    >
      <Skeleton className="aspect-[16/10] w-full rounded-none lg:col-span-7 lg:aspect-auto lg:h-full" />
      <div className="hidden h-full grid-cols-1 grid-rows-2 gap-2 lg:col-span-5 lg:grid">
        <Skeleton className="h-full w-full rounded-none" />
        <Skeleton className="h-full w-full rounded-none" />
      </div>
    </div>
  );
}

/**
 * High-fidelity Property Details Page Skeleton aligned 1:1 with the
 * Phase 16 Signature Property25 PDP layout:
 * - Clean white canvas (max-w-[1360px])
 * - Breadcrumb + mobile back trigger + delayed slow-network banner
 * - Photography-first asymmetric gallery mosaic (lg:h-[404px] xl:h-[424px])
 * - Two-column workspace immediately below gallery:
 *   - Left (8 cols): Identity header, price + tool pills, Warm Ivory key facts,
 *     compact section nav, overview & hairline specification rows
 *   - Right (4 cols): Sticky elevated Advertiser & Enquiry panel
 * - Mobile bottom conversion bar placeholder
 */
export function PropertyDetailsSkeleton({
  label = "Loading property details...",
}: {
  label?: string;
}) {
  return (
    <div
      data-testid="property-details-skeleton"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={label}
      className="min-h-screen bg-surface pb-28 pt-4 sm:pt-6 lg:pb-16"
    >
      <div className="mx-auto max-w-[1360px] space-y-5 px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb + Delayed Contextual Slow-Network Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div aria-hidden="true" className="flex items-center gap-2">
            <Skeleton className="h-7 w-16 rounded-lg sm:hidden" />
            <Skeleton className="h-3.5 w-12" />
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="hidden h-3.5 w-44 sm:block" />
          </div>
          <DelayedLoadingBanner message="Loading property details…" delayMs={800} />
        </div>

        {/* Photography-First Asymmetric Gallery Mosaic */}
        <PropertyGallerySkeleton />

        {/* Two-Column Workspace: Identity + Key Facts + Sections (8 cols) | Sticky Enquiry Rail (4 cols) */}
        <div
          aria-hidden="true"
          className="grid grid-cols-1 gap-8 pt-1 lg:grid-cols-12 lg:gap-9 xl:gap-10"
        >
          <div className="space-y-6 lg:col-span-8">
            {/* Property Identity & Price Header */}
            <div className="space-y-4 border-b border-border pb-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-5 w-28 rounded-md" />
                    <Skeleton className="h-5 w-24 rounded-md" />
                  </div>
                  <Skeleton className="h-8 w-5/6 max-w-2xl" />
                  <Skeleton className="h-4 w-56" />
                </div>
                <div className="flex items-center gap-2">
                  <Skeleton className="h-9 w-20 rounded-lg" />
                  <Skeleton className="h-9 w-20 rounded-lg" />
                </div>
              </div>

              <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
                <div className="space-y-1.5">
                  <Skeleton className="h-9 w-36" />
                  <Skeleton className="h-3.5 w-28" />
                </div>
                <div className="flex gap-2">
                  <Skeleton className="h-8 w-28 rounded-lg" />
                  <Skeleton className="h-8 w-36 rounded-lg" />
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border/70 pt-3">
                <Skeleton className="h-3.5 w-48" />
                <Skeleton className="h-3.5 w-28" />
              </div>
            </div>

            {/* Warm Ivory Key Decision Facts Strip */}
            <div className="rounded-xl border border-border/85 bg-warm/50 p-4 sm:p-5">
              <div className="mb-3.5 flex items-center justify-between">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-3 w-24" />
              </div>
              <div className="grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-4">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="space-y-1.5 border-l-2 border-border pl-3">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-4 w-28" />
                  </div>
                ))}
              </div>
            </div>

            {/* Compact Section Anchor Strip */}
            <div className="flex items-center gap-4 border-b border-border pb-3">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="hidden h-4 w-28 sm:block" />
            </div>

            {/* Property Description & Overview */}
            <div className="space-y-3.5">
              <Skeleton className="h-6 w-48" />
              <div className="space-y-2.5">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-11/12" />
                <Skeleton className="h-4 w-4/5" />
              </div>
            </div>

            {/* Two-Column Hairline Specifications */}
            <div className="space-y-4 border-t border-border pt-6">
              <Skeleton className="h-6 w-52" />
              <div className="grid grid-cols-1 gap-x-10 sm:grid-cols-2">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between border-b border-border/75 py-3"
                  >
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-3.5 w-28" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Sticky Advertiser & Enquiry Panel */}
          <div className="lg:col-span-4">
            <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle">
              <div className="space-y-1.5 border-b border-border/80 bg-warm/45 px-5 py-4">
                <div className="flex items-baseline justify-between">
                  <Skeleton className="h-7 w-28" />
                  <Skeleton className="h-3.5 w-20" />
                </div>
                <Skeleton className="h-3.5 w-24" />
              </div>
              <div className="space-y-4 p-5">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-11 w-11 shrink-0 rounded-xl" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3.5 w-24" />
                  </div>
                </div>
                <div className="space-y-2.5 border-t border-border/70 pt-4">
                  <Skeleton className="h-11 w-full rounded-lg" />
                  <div className="grid grid-cols-2 gap-2">
                    <Skeleton className="h-10 w-full rounded-lg" />
                    <Skeleton className="h-10 w-full rounded-lg" />
                  </div>
                </div>
                <Skeleton className="h-16 w-full rounded-xl" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Conversion Bar Skeleton */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 px-4 py-3 lg:hidden"
      >
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-3 w-32" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-11 w-11 rounded-lg" />
            <Skeleton className="h-11 w-36 rounded-lg" />
          </div>
        </div>
      </div>

      <span className="sr-only">{label}</span>
    </div>
  );
}

/**
 * Full-page Search Results Loading State aligned with Phase 15 `/properties` layout:
 * - Warm Ivory Creme canvas (`bg-warm/25`)
 * - Compact `h-10` search refinement bar & category tabs
 * - Contextual breadcrumb + heading skeleton
 * - 272px sticky filter sidebar + results toolbar + horizontal property card list
 */
export function SearchResultsLoadingState({
  cardCount = 4,
  label = "Loading property search results...",
}: {
  cardCount?: number;
  label?: string;
}) {
  return (
    <div
      data-testid="search-results-loading-state"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={label}
      className="min-h-screen bg-warm/25 pb-16"
    >
      {/* Compact Search Refinement Toolbar */}
      <div aria-hidden="true" className="border-b border-border bg-surface">
        <div className="mx-auto max-w-[1280px] space-y-2 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap">
            <Skeleton className="h-10 w-40 shrink-0 rounded-lg" />
            <div className="grid w-full flex-1 grid-cols-1 gap-2 md:grid-cols-12">
              <Skeleton className="hidden h-10 rounded-lg md:col-span-2 md:block" />
              <Skeleton className="h-10 rounded-lg md:col-span-4" />
              <Skeleton className="hidden h-10 rounded-lg md:col-span-3 md:block" />
              <Skeleton className="hidden h-10 rounded-lg md:col-span-3 md:block" />
            </div>
          </div>
          <div className="flex gap-1.5 overflow-hidden">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} className="h-8 w-24 shrink-0 rounded-lg" />
            ))}
          </div>
        </div>
      </div>

      {/* Main 1280px Workspace */}
      <div className="mx-auto max-w-[1280px] space-y-3 px-4 pt-3 sm:px-6 sm:pt-3.5 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div aria-hidden="true" className="space-y-1.5">
            <Skeleton className="h-3.5 w-44" />
            <Skeleton className="h-7 w-72 max-w-full" />
          </div>
          <DelayedLoadingBanner message="Loading matching properties…" delayMs={800} />
        </div>

        <div
          aria-hidden="true"
          className="grid grid-cols-1 gap-6 lg:grid-cols-[272px_minmax(0,1fr)]"
        >
          {/* 272px Calm Filter Sidebar Skeleton */}
          <aside className="hidden lg:block">
            <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-subtle">
              <div className="border-b border-border bg-warm/70 px-4 py-3">
                <Skeleton className="h-4 w-24" />
              </div>
              <div className="space-y-4 p-4">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-5 w-36" />
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-5 w-32" />
                </div>
                <div className="space-y-2 border-t border-border/70 pt-3">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-9 w-full rounded-lg" />
                  <div className="grid grid-cols-2 gap-2">
                    <Skeleton className="h-9 rounded-lg" />
                    <Skeleton className="h-9 rounded-lg" />
                  </div>
                </div>
                <div className="space-y-2 border-t border-border/70 pt-3">
                  <Skeleton className="h-4 w-32" />
                  <div className="grid grid-cols-2 gap-2">
                    <Skeleton className="h-8 rounded-lg" />
                    <Skeleton className="h-8 rounded-lg" />
                  </div>
                </div>
              </div>
            </div>
          </aside>

          {/* Main Results Toolbar + Horizontal Property Cards */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-2.5 shadow-subtle">
              <Skeleton className="h-5 w-36" />
              <div className="flex items-center gap-2.5">
                <Skeleton className="h-8 w-36 rounded-lg" />
                <Skeleton className="hidden h-9 w-44 rounded-lg lg:block" />
              </div>
            </div>
            <PropertyListSkeleton count={Math.min(cardCount, 5)} />
          </div>
        </div>
      </div>

      <span className="sr-only">{label}</span>
    </div>
  );
}

/**
 * Reusable Section Skeleton (Homepage Featured Properties, Similar Properties
 * streaming fallback, Saved Properties, New Projects).
 */
export function SectionSkeleton({
  titleWidth = "w-56",
  subtitleWidth = "w-80",
  cardCount = 3,
  columns = 3,
  label = "Loading properties…",
  className,
}: {
  titleWidth?: string;
  subtitleWidth?: string;
  cardCount?: number;
  columns?: 2 | 3 | 4;
  label?: string;
  className?: string;
}) {
  return (
    <section
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={label}
      className={cn("space-y-5", className)}
    >
      <div aria-hidden="true" className="space-y-2">
        <Skeleton className={cn("h-7 max-w-full", titleWidth)} />
        <Skeleton className={cn("h-4 max-w-full", subtitleWidth)} />
      </div>
      <PropertyGridSkeleton count={cardCount} columns={columns} />
      <span className="sr-only">{label}</span>
    </section>
  );
}

/**
 * Saved Properties Page Skeleton.
 */
export function SavedPropertiesSkeleton({
  count = 3,
  label = "Loading saved properties...",
}: {
  count?: number;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={label}
      className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div aria-hidden="true" className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="h-8 w-24 rounded-full" />
      </div>
      <PropertyGridSkeleton count={count} columns={3} />
      <span className="sr-only">{label}</span>
    </div>
  );
}
