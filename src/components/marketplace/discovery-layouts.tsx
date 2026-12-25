"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { EmptyState, type EmptyStateProps } from "@/components/ui/empty-state";
import { PropertyCardSkeleton } from "@/components/ui/skeleton-patterns";

export interface MarketplaceSectionHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  /** Provide strictly when backed by a real destination route (never fake View All links) */
  viewAllHref?: string;
  viewAllLabel?: string;
  controls?: React.ReactNode;
  align?: "left" | "center";
  headingLevel?: "h1" | "h2" | "h3";
  className?: string;
}

export function MarketplaceSectionHeader({
  eyebrow,
  title,
  description,
  viewAllHref,
  viewAllLabel = "View all",
  controls,
  align = "left",
  headingLevel = "h2",
  className,
}: MarketplaceSectionHeaderProps) {
  const Heading = headingLevel;

  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        align === "center" && "items-center text-center sm:flex-col sm:items-center",
        className
      )}
    >
      <div className={cn("min-w-0 space-y-1.5", align === "center" && "max-w-2xl")}>
        {eyebrow ? (
          <p className="text-xs font-bold uppercase tracking-[0.1em] text-slate-blue-700">
            {eyebrow}
          </p>
        ) : null}
        <Heading
          className={cn(
            "font-display font-extrabold tracking-tight text-foreground",
            headingLevel === "h1"
              ? "text-2xl sm:text-4xl"
              : headingLevel === "h3"
                ? "text-lg sm:text-xl"
                : "text-xl sm:text-[28px]"
          )}
        >
          {title}
        </Heading>
        {description ? (
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>

      {controls || viewAllHref ? (
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          {controls}
          {viewAllHref ? (
            <Link
              href={viewAllHref}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-surface px-3.5 text-sm font-semibold text-slate-blue-700 transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>{viewAllLabel}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export interface DiscoveryGridProps {
  columns?: 2 | 3 | 4;
  loading?: boolean;
  skeletonCount?: number;
  isEmpty?: boolean;
  emptyState?: EmptyStateProps;
  children: React.ReactNode;
  className?: string;
}

/**
 * Responsive marketplace discovery grid handling small and large inventories cleanly,
 * with built-in skeleton loading and EmptyState degradation (never duplicates cards).
 */
export function DiscoveryGrid({
  columns = 3,
  loading = false,
  skeletonCount = 3,
  isEmpty = false,
  emptyState,
  children,
  className,
}: DiscoveryGridProps) {
  const colClass =
    columns === 2
      ? "grid-cols-1 md:grid-cols-2"
      : columns === 4
        ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
        : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  if (loading) {
    return (
      <div
        role="status"
        aria-label="Loading listings"
        className={cn("grid gap-5", colClass, className)}
      >
        {Array.from({ length: skeletonCount }).map((_, idx) => (
          <PropertyCardSkeleton key={idx} />
        ))}
      </div>
    );
  }

  if (isEmpty && emptyState) {
    return <EmptyState {...emptyState} />;
  }

  return <div className={cn("grid gap-5", colClass, className)}>{children}</div>;
}

export interface DiscoveryCarouselProps {
  ariaLabel: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Horizontal scroll-snap discovery rail with accessible Previous/Next scroll buttons
 * and strict containment preventing document-level horizontal overflow.
 */
export function DiscoveryCarousel({
  ariaLabel,
  children,
  className,
}: DiscoveryCarouselProps) {
  const trackRef = React.useRef<HTMLDivElement>(null);

  const scrollByStep = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(280, Math.floor(el.clientWidth * 0.8));
    el.scrollBy({ left: direction * distance, behavior: "smooth" });
  };

  return (
    <div className={cn("relative min-w-0", className)}>
      <div className="mb-3 flex justify-end gap-2">
        <button
          type="button"
          aria-label={`Scroll ${ariaLabel} left`}
          onClick={() => scrollByStep(-1)}
          className="inline-flex size-9 items-center justify-center rounded-md border border-border bg-surface text-foreground transition-colors hover:border-secondary hover:bg-section focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={`Scroll ${ariaLabel} right`}
          onClick={() => scrollByStep(1)}
          className="inline-flex size-9 items-center justify-center rounded-md border border-border bg-surface text-foreground transition-colors hover:border-secondary hover:bg-section focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div
        ref={trackRef}
        role="region"
        aria-label={ariaLabel}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:thin]"
      >
        {children}
      </div>
    </div>
  );
}
