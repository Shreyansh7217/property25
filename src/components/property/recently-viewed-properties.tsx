"use client";

import * as React from "react";
import { MapListingCard } from "@/components/search/map-listing-card";
import { clearRecentlyViewed, readRecentlyViewed } from "@/lib/properties/recently-viewed";
import type { PropertySummary } from "@/types";

/**
 * Listings opened earlier in this browser. Details are fetched when the reader gets near the
 * section, so prices are current and withdrawn listings drop out. Nothing shows without history.
 */
export function RecentlyViewedProperties({
  excludeSlug,
  limit = 3,
  columns = 3,
  className,
}: {
  excludeSlug?: string;
  limit?: number;
  columns?: 2 | 3;
  className?: string;
}) {
  const holder = React.useRef<HTMLDivElement>(null);
  const [items, setItems] = React.useState<PropertySummary[]>([]);

  React.useEffect(() => {
    const slugs = readRecentlyViewed()
      .filter((slug) => slug !== excludeSlug)
      .slice(0, limit);
    const element = holder.current;
    if (!element || slugs.length === 0) return;
    const controller = new AbortController();
    const load = () =>
      fetch(`/api/properties/summaries?slugs=${slugs.map(encodeURIComponent).join(",")}`, {
        signal: controller.signal,
      })
        .then((response) => (response.ok ? response.json() : null))
        .then((data: { items?: PropertySummary[] } | null) => {
          if (Array.isArray(data?.items)) setItems(data.items);
        })
        .catch(() => {
          // A convenience only; without a reply it stays hidden.
        });
    if (typeof IntersectionObserver === "undefined") {
      void load();
      return () => controller.abort();
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        void load();
      },
      { rootMargin: "600px" }
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, [excludeSlug, limit]);

  return (
    <div ref={holder} className={items.length ? className : undefined}>
      {items.length ? (
        <section aria-labelledby="recently-viewed-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 id="recently-viewed-heading" className="font-display text-xl font-bold text-foreground">
              Recently viewed
            </h2>
            <button
              type="button"
              onClick={() => {
                clearRecentlyViewed();
                setItems([]);
              }}
              className="min-h-11 text-sm font-semibold text-slate-blue-700 underline-offset-4 hover:text-primary hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Clear history
            </button>
          </div>
          <ul className={columns === 2 ? "grid grid-cols-1 gap-4 md:grid-cols-2" : "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"}>
            {items.map((item) => (
              <li key={item.id}>
                <MapListingCard property={item} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
