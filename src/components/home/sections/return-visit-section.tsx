"use client";

import * as React from "react";
import Link from "next/link";
import { History } from "lucide-react";
import { Container } from "@/components/layout/primitives";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import { clearRecentlyViewed, readRecentlyViewed } from "@/lib/properties/recently-viewed";
import { clearRecentSearches, readRecentSearches, type RecentSearchRecord } from "@/lib/search/recent-searches";
import { formatIndianPrice } from "@/lib/utils/format";
import type { ComparablePropertyDto } from "@/lib/compare/comparison-engine";

/**
 * Picks up where the visitor left off, from what this browser remembers. First-time visitors see
 * nothing. Listing details are fetched fresh, so prices are current and withdrawn listings drop out.
 */
export function ReturnVisitSection({ savedHref }: { savedHref?: string | null }) {
  const [searches, setSearches] = React.useState<RecentSearchRecord[]>([]);
  const [homes, setHomes] = React.useState<ComparablePropertyDto[]>([]);

  React.useEffect(() => {
    setSearches(readRecentSearches().slice(0, 4));
    const slugs = readRecentlyViewed().slice(0, 4);
    if (slugs.length === 0) return;
    const controller = new AbortController();
    fetch(`/api/properties/compare?ids=${slugs.map(encodeURIComponent).join(",")}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { items?: ComparablePropertyDto[] } | null) => {
        if (Array.isArray(data?.items)) setHomes(data.items);
      })
      .catch(() => {
        // The section is a convenience; without a reply it stays hidden.
      });
    return () => controller.abort();
  }, []);

  if (searches.length === 0 && homes.length === 0) return null;

  const clear = () => {
    clearRecentlyViewed();
    clearRecentSearches();
    setHomes([]);
    setSearches([]);
  };

  return (
    <section id="continue-exploring" className="lsf-section-warm border-b-0">
      <Container width="standard" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-x-8">
          <h2 className="lsf-section-heading">Pick up where you left off</h2>
          <div className="flex gap-6 text-sm font-semibold">
            {savedHref ? (
              <Link href={savedHref} className="inline-flex min-h-11 items-center text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                Saved properties
              </Link>
            ) : null}
            <button type="button" onClick={clear} className="min-h-11 text-slate-blue-700 underline-offset-4 hover:text-primary hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Clear history
            </button>
          </div>
        </div>

        {homes.length ? (
          <ul aria-label="Recently viewed" className="no-scrollbar relative -mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 lg:mx-0 lg:grid lg:grid-cols-4 lg:px-0">
            {homes.map((home) => (
              <li key={home.id} className="w-[62%] max-w-64 shrink-0 snap-start lg:w-auto lg:max-w-none">
                <Link href={`/property/${home.slug}`} className="group block focus-visible:rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4">
                  <MarketplaceImage src={home.coverImageUrl} alt="" fallbackVariant="property" aspectClassName="aspect-[3/2]" sizes="(max-width: 1024px) 62vw, 290px" className="rounded-lg" />
                  <span className="mt-2.5 block font-display text-base font-bold tabular-nums text-foreground">
                    {`${formatIndianPrice(home.price).compactFormatted}${home.price > 0 && home.listingPurposeCode !== "BUY" ? " / month" : ""}`}
                  </span>
                  <span className="line-clamp-1 text-sm font-medium text-foreground underline-offset-4 group-hover:text-primary group-hover:underline">{home.title}</span>
                  <span className="block truncate text-[13px] text-muted-foreground">{[home.location.locality, home.location.city].filter(Boolean).join(", ")}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}

        {searches.length ? (
          <ul aria-label="Recent searches" className="flex flex-wrap gap-2">
            {searches.map((search) => (
              <li key={search.url} className="min-w-0 max-w-full">
                <Link href={search.url} prefetch={false} className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-md border border-border-strong bg-surface px-3.5 text-sm font-medium text-foreground transition-colors duration-fast hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <History className="size-4 shrink-0 text-slate-blue-700" aria-hidden="true" />
                  <span className="truncate">{search.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </Container>
    </section>
  );
}
