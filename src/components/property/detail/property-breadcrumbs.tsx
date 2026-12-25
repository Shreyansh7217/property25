import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";
import type { PropertyBreadcrumbItem } from "@/types/property-detail";

export interface PropertyBreadcrumbsProps {
  items: readonly PropertyBreadcrumbItem[];
  backHref?: string;
  backLabel?: string;
}

export function PropertyBreadcrumbs({
  items,
  backHref,
  backLabel = "Search",
}: PropertyBreadcrumbsProps) {
  if (items.length === 0) return null;

  // Prefer the deepest parent link (city / locality search) for mobile back navigation
  const resolvedBackHref =
    backHref ??
    [...items]
      .slice(0, -1)
      .reverse()
      .find((item) => Boolean(item.href))?.href ??
    "/properties";

  return (
    <div className="mb-3.5 flex items-center justify-between gap-3 sm:mb-4">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <Link
          href={resolvedBackHref}
          aria-label={`Back to ${backLabel}`}
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-foreground transition-colors duration-fast hover:bg-warm/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:hidden"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
          <span>Back</span>
        </Link>

        <nav
          aria-label="Breadcrumb"
          className="no-scrollbar min-w-0 flex-1 overflow-x-auto py-0.5 text-xs sm:text-[13px]"
        >
          <ol className="flex items-center gap-1.5 whitespace-nowrap text-muted-foreground">
            {items.map((item, idx) => {
              const isLast = idx === items.length - 1;
              return (
                <li
                  key={`${item.label}-${idx}`}
                  className="inline-flex items-center gap-1.5"
                >
                  {idx > 0 ? (
                    <ChevronRight
                      className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50"
                      aria-hidden="true"
                    />
                  ) : null}
                  {item.href && !isLast ? (
                    <Link
                      href={item.href}
                      className="rounded px-0.5 py-0.5 font-medium text-slate-blue-700 transition-colors hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <span
                      aria-current={isLast ? "page" : undefined}
                      title={item.label}
                      className={
                        isLast
                          ? "max-w-[180px] truncate font-semibold text-foreground sm:max-w-[360px] lg:max-w-[480px]"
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
      </div>
    </div>
  );
}
