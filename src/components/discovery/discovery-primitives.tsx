import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Building2, ChevronRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";

export interface DiscoveryBreadcrumbItem {
  label: string;
  href?: string;
}

export function DiscoveryBreadcrumb({
  items,
  className,
}: {
  items: readonly DiscoveryBreadcrumbItem[];
  className?: string;
}) {
  if (items.length === 0) return null;

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        "no-scrollbar flex items-center overflow-x-auto pb-0.5 text-xs sm:text-[13px]",
        className
      )}
    >
      <ol className="flex items-center gap-1.5 whitespace-nowrap text-muted-foreground">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
              {idx > 0 ? (
                <ChevronRight
                  className="h-3.5 w-3.5 shrink-0 text-muted-foreground/55"
                  aria-hidden="true"
                />
              ) : null}
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="rounded px-0.5 py-0.5 font-medium transition-colors hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={isLast ? "page" : undefined}
                  className={
                    isLast
                      ? "max-w-[220px] truncate font-semibold text-foreground sm:max-w-[420px]"
                      : undefined
                  }
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export interface DiscoveryPageHeaderProps {
  eyebrow?: string;
  title: string;
  description: string;
  breadcrumbs?: readonly DiscoveryBreadcrumbItem[];
  metaPill?: string | null;
  heroImageSrc?: string | null;
  heroImageAlt?: string;
  heroCaption?: string | null;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

/**
 * Refined Editorial Discovery Header (Property25 Brand System)
 * - Keeps search/children immediately visible above secondary links on mobile.
 * - Uses crisp hairline meta strips instead of multi-line rounded pill clutter.
 * - Supports an optional compact architectural city photograph frame on desktop (280–360px hero).
 */
export function DiscoveryPageHeader({
  eyebrow,
  title,
  description,
  breadcrumbs,
  metaPill,
  heroImageSrc,
  heroImageAlt,
  heroCaption,
  actions,
  children,
  className,
}: DiscoveryPageHeaderProps) {
  return (
    <section
      className={cn(
        "border-b border-border bg-gradient-to-b from-warm/65 via-surface to-surface",
        className
      )}
    >
      <div className="mx-auto max-w-[1360px] space-y-5 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        {breadcrumbs && breadcrumbs.length > 0 ? (
          <DiscoveryBreadcrumb items={breadcrumbs} />
        ) : null}

        <div
          className={cn(
            "grid grid-cols-1 gap-5",
            heroImageSrc ? "lg:grid-cols-12 lg:items-center lg:gap-8" : "lg:flex lg:items-end lg:justify-between"
          )}
        >
          <div className={cn("space-y-2.5", heroImageSrc ? "lg:col-span-8" : "max-w-3xl")}>
            {eyebrow ? (
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
                {eyebrow}
              </p>
            ) : null}

            <h1 className="font-display text-[26px] font-bold leading-[1.15] tracking-tight text-foreground sm:text-4xl lg:text-[40px]">
              {title}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              {description}
            </p>

            {metaPill ? (
              <p className="pt-0.5 text-xs font-medium text-slate-blue-700 tabular-nums">
                {metaPill}
              </p>
            ) : null}
          </div>

          {heroImageSrc ? (
            <div className="hidden lg:col-span-4 lg:block">
              <div className="relative overflow-hidden rounded-xl border border-border bg-inverse shadow-card">
                <MarketplaceImage
                  src={heroImageSrc}
                  alt={heroImageAlt ?? title}
                  fallbackVariant="city"
                  fallbackLabel={title}
                  aspectClassName="aspect-[16/9]"
                  sizes="420px"
                  hoverZoom={false}
                  priority
                />
                {heroCaption ? (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-inverse/90 via-inverse/45 to-transparent px-3.5 pb-2.5 pt-10">
                    <p className="text-xs font-semibold tracking-wide text-white">
                      {heroCaption}
                    </p>
                  </div>
                ) : null}
              </div>
            </div>
          ) : actions ? (
            <div className="hidden shrink-0 flex-wrap items-center gap-2.5 lg:flex">
              {actions}
            </div>
          ) : null}
        </div>

        {/* Search or primary discovery widget stays immediately visible */}
        {children ? <div className="pt-0.5">{children}</div> : null}

        {/* Secondary actions on mobile */}
        {actions ? (
          <div className="flex flex-wrap items-center gap-2.5 lg:hidden">
            {actions}
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function DiscoveryEmptyState({
  badge = "Discovery",
  title,
  description,
  primaryHref = "/properties",
  primaryLabel = "Browse All Properties",
  secondaryHref = "/cities",
  secondaryLabel = "Explore Cities",
}: {
  badge?: string;
  title: string;
  description: string;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}) {
  return (
    <EmptyState
      icon={Building2}
      badge={badge}
      title={title}
      description={description}
      actions={
        <>
          <Button asChild variant="primary" size="sm" className="gap-1.5">
            <Link href={primaryHref}>
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{primaryLabel}</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href={secondaryHref}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{secondaryLabel}</span>
            </Link>
          </Button>
        </>
      }
    />
  );
}

export function DiscoveryErrorState({
  title = "Discovery data is temporarily unavailable",
  description = "We could not load live location and inventory records right now. Please try refreshing or open property search directly.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="space-y-4">
      <ErrorState title={title} description={description} />
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="primary" size="sm">
          <Link href="/properties">Open Property Search</Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href="/">Return Home</Link>
        </Button>
      </div>
    </div>
  );
}

/**
 * Route-accurate Loading Skeletons for Location Directory, City Landing, and Locality Pages.
 * Uses restrained neutral surfaces with reduced-motion support and zero layout shift.
 */
export function DiscoverySkeleton({
  variant = "cities",
  label = "Loading discovery page...",
}: {
  variant?: "cities" | "city" | "locality" | "categories" | "projects";
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="min-h-screen bg-section pb-16"
    >
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-[1360px] space-y-5 px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
          <Skeleton className="h-4 w-48 motion-reduce:animate-none" />
          <div className="space-y-2.5">
            <Skeleton className="h-3.5 w-32 motion-reduce:animate-none" />
            <Skeleton className="h-10 w-80 max-w-full motion-reduce:animate-none" />
            <Skeleton className="h-4 w-[520px] max-w-full motion-reduce:animate-none" />
          </div>
          <Skeleton className="h-12 w-full max-w-2xl rounded-xl motion-reduce:animate-none" />
        </div>
      </div>

      <div className="mx-auto max-w-[1360px] space-y-10 px-4 pt-8 sm:px-6 lg:px-8">
        {variant === "cities" ? (
          <>
            {/* Featured 4-column city grid skeleton */}
            <div className="space-y-4">
              <Skeleton className="h-7 w-52 motion-reduce:animate-none" />
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="overflow-hidden rounded-xl border border-border bg-surface shadow-subtle"
                  >
                    <Skeleton className="aspect-[4/3] w-full rounded-none motion-reduce:animate-none" />
                    <div className="space-y-2 p-3.5">
                      <Skeleton className="h-4 w-full motion-reduce:animate-none" />
                      <Skeleton className="h-3.5 w-1/2 motion-reduce:animate-none" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* State-wise Directory skeleton */}
            <div className="flex flex-col gap-6 lg:flex-row">
              <div className="hidden lg:block lg:w-[272px] lg:shrink-0">
                <div className="space-y-2 rounded-2xl border border-border bg-surface p-3">
                  <Skeleton className="h-9 w-full rounded-lg motion-reduce:animate-none" />
                  {Array.from({ length: 10 }).map((_, idx) => (
                    <Skeleton key={idx} className="h-8 w-full rounded-lg motion-reduce:animate-none" />
                  ))}
                </div>
              </div>
              <div className="flex-1 space-y-4 rounded-2xl border border-border bg-surface p-5">
                <Skeleton className="h-7 w-48 motion-reduce:animate-none" />
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <Skeleton key={idx} className="h-14 rounded-xl motion-reduce:animate-none" />
                  ))}
                </div>
              </div>
            </div>
          </>
        ) : variant === "categories" ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
              >
                <Skeleton className="aspect-[16/10] w-full rounded-none motion-reduce:animate-none" />
                <div className="space-y-2.5 p-4">
                  <Skeleton className="h-5 w-2/3 motion-reduce:animate-none" />
                  <Skeleton className="h-4 w-full motion-reduce:animate-none" />
                </div>
              </div>
            ))}
          </div>
        ) : variant === "projects" ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
              >
                <Skeleton className="aspect-[16/9] w-full rounded-none motion-reduce:animate-none" />
                <div className="space-y-3 p-5">
                  <Skeleton className="h-5 w-1/3 motion-reduce:animate-none" />
                  <Skeleton className="h-7 w-2/3 motion-reduce:animate-none" />
                  <Skeleton className="h-10 w-full rounded-xl motion-reduce:animate-none" />
                </div>
              </div>
            ))}
          </div>
        ) : variant === "locality" ? (
          <div className="space-y-8">
            <Skeleton className="h-11 w-full rounded-xl motion-reduce:animate-none" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <Skeleton key={idx} className="h-24 rounded-xl motion-reduce:animate-none" />
              ))}
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
                >
                  <Skeleton className="aspect-[16/10] w-full rounded-none motion-reduce:animate-none" />
                  <div className="space-y-2.5 p-5">
                    <Skeleton className="h-6 w-36 motion-reduce:animate-none" />
                    <Skeleton className="h-5 w-4/5 motion-reduce:animate-none" />
                    <Skeleton className="h-4 w-3/5 motion-reduce:animate-none" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <Skeleton key={idx} className="h-20 rounded-xl motion-reduce:animate-none" />
              ))}
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
                >
                  <Skeleton className="aspect-[16/10] w-full rounded-none motion-reduce:animate-none" />
                  <div className="space-y-2.5 p-5">
                    <Skeleton className="h-6 w-36 motion-reduce:animate-none" />
                    <Skeleton className="h-5 w-4/5 motion-reduce:animate-none" />
                    <Skeleton className="h-4 w-3/5 motion-reduce:animate-none" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}
