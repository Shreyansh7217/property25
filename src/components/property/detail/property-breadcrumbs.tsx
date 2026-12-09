import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { PropertyBreadcrumbItem } from "@/types/property-detail";

export interface PropertyBreadcrumbsProps {
  items: readonly PropertyBreadcrumbItem[];
}

export function PropertyBreadcrumbs({ items }: PropertyBreadcrumbsProps) {
  if (items.length === 0) return null;

  return (
    <nav
      aria-label="Breadcrumb"
      className="no-scrollbar mb-4 flex items-center overflow-x-auto pb-1 text-xs sm:text-[13px]"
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
                  title={item.label}
                  className={
                    isLast
                      ? "max-w-[210px] truncate font-semibold text-foreground sm:max-w-[380px] lg:max-w-[520px]"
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
