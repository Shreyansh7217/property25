import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Building2, ChevronRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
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
        "no-scrollbar flex items-center overflow-x-auto pb-1 text-xs sm:text-[13px]",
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
                      ? "max-w-[240px] truncate font-semibold text-primary sm:max-w-[420px]"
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
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export function DiscoveryPageHeader({
  eyebrow,
  title,
  description,
  breadcrumbs,
  metaPill,
  actions,
  children,
  className,
}: DiscoveryPageHeaderProps) {
  return (
    <section
      className={cn(
        "border-b border-border bg-surface",
        className
      )}
    >
      <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        {breadcrumbs && breadcrumbs.length > 0 ? (
          <DiscoveryBreadcrumb items={breadcrumbs} />
        ) : null}

        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-3xl space-y-2.5">
            {eyebrow || metaPill ? (
              <div className="flex flex-wrap items-center gap-2">
                {eyebrow ? (
                  <span className="inline-flex items-center rounded-full border border-accent/20 bg-accent-subtle px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-accent">
                    {eyebrow}
                  </span>
                ) : null}
                {metaPill ? (
                  <span className="inline-flex items-center rounded-full border border-border bg-section px-3 py-1 text-xs font-semibold text-primary">
                    {metaPill}
                  </span>
                ) : null}
              </div>
            ) : null}

            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-[2.25rem] lg:leading-[1.15]">
              {title}
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              {description}
            </p>
          </div>

          {actions ? (
            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              {actions}
            </div>
          ) : null}
        </div>

        {children ? <div className="pt-1">{children}</div> : null}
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
          <Button asChild variant="accent" size="sm" className="gap-1.5">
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
        <Button asChild variant="accent" size="sm">
          <Link href="/properties">Open Property Search</Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href="/">Return Home</Link>
        </Button>
      </div>
    </div>
  );
}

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
        <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-8 sm:px-6 lg:px-8">
          <Skeleton className="h-4 w-56" />
          <div className="space-y-2.5">
            <Skeleton className="h-6 w-32 rounded-full" />
            <Skeleton className="h-10 w-80 max-w-full" />
            <Skeleton className="h-4 w-[520px] max-w-full" />
          </div>
          <Skeleton className="h-14 w-full rounded-2xl" />
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] space-y-8 px-4 pt-8 sm:px-6 lg:px-8">
        {variant === "cities" || variant === "categories" ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
              >
                <Skeleton className="aspect-[16/10] w-full rounded-none" />
                <div className="space-y-2.5 p-4">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-1/2" />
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
                <Skeleton className="aspect-[16/9] w-full rounded-none" />
                <div className="space-y-3 p-5">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-7 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-10 w-full rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <Skeleton key={idx} className="h-24 rounded-xl" />
              ))}
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
                >
                  <Skeleton className="aspect-[16/10] w-full rounded-none" />
                  <div className="space-y-2.5 p-5">
                    <Skeleton className="h-6 w-36" />
                    <Skeleton className="h-5 w-4/5" />
                    <Skeleton className="h-4 w-3/5" />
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
