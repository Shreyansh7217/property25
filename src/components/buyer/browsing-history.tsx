"use client";

import * as React from "react";
import Link from "next/link";
import { Clock3, X } from "lucide-react";
import { ContinueSearch } from "@/components/buyer/overview-client";
import { MapListingCard } from "@/components/search/map-listing-card";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { clearRecentlyViewed, forgetRecentlyViewed, readRecentlyViewed } from "@/lib/properties/recently-viewed";
import type { PropertySummary } from "@/types";

type State = { phase: "loading" | "ready" | "error"; items: PropertySummary[]; withdrawn: string[] };

/** Listings opened and searches run in this browser. Each entry, or the whole list, can be removed. */
export function BrowsingHistory() {
  const [state, setState] = React.useState<State>({ phase: "loading", items: [], withdrawn: [] });
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    const slugs = readRecentlyViewed();
    if (slugs.length === 0) {
      setState({ phase: "ready", items: [], withdrawn: [] });
      return;
    }
    const controller = new AbortController();
    setState((current) => ({ ...current, phase: "loading" }));
    fetch(`/api/properties/summaries?slugs=${slugs.map(encodeURIComponent).join(",")}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("unavailable");
        const { items = [] } = (await response.json()) as { items?: PropertySummary[] };
        const live = new Set(items.map((item) => item.slug));
        setState({ phase: "ready", items, withdrawn: slugs.filter((slug) => !live.has(slug)) });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ phase: "error", items: [], withdrawn: [] });
      });
    return () => controller.abort();
  }, [attempt]);

  if (state.phase === "loading") {
    return (
      <div role="status" className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <span className="sr-only">Loading recently viewed properties</span>
        {[0, 1, 2].map((item) => <Skeleton key={item} className="h-[136px] rounded-xl" />)}
      </div>
    );
  }
  if (state.phase === "error") {
    return (
      <div className="space-y-3">
        <Alert tone="error">Your recently viewed properties could not be loaded.</Alert>
        <Button type="button" variant="outline" size="sm" onClick={() => setAttempt((count) => count + 1)}>Try again</Button>
      </div>
    );
  }
  const { items, withdrawn } = state;
  return (
    <div className="space-y-10">
      {items.length === 0 && withdrawn.length === 0 ? (
        <EmptyState
          icon={Clock3}
          title="No properties viewed yet"
          description="Listings you open appear here, so you can find them again."
          actions={
            <Button asChild variant="primary" size="sm">
              <Link href="/properties">Explore properties</Link>
            </Button>
          }
        />
      ) : (
        <section aria-labelledby="viewed-properties" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 id="viewed-properties" className="font-display text-lg font-bold text-foreground sm:text-xl">
              Properties <span className="font-normal text-muted-foreground tabular-nums">({items.length})</span>
            </h2>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                clearRecentlyViewed();
                setState({ phase: "ready", items: [], withdrawn: [] });
              }}
            >
              Clear all
            </Button>
          </div>
          {withdrawn.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-warm/60 px-4 py-2 text-sm text-foreground">
              <span>
                {withdrawn.length === 1 ? "1 listing you viewed is" : `${withdrawn.length} listings you viewed are`} no longer available.
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  withdrawn.forEach(forgetRecentlyViewed);
                  setState((current) => ({ ...current, withdrawn: [] }));
                }}
              >
                Remove from history
              </Button>
            </div>
          ) : null}
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map((property) => (
              <li key={property.id} className="space-y-1">
                <MapListingCard property={property} />
                <button
                  type="button"
                  aria-label={`Remove ${property.title} from recently viewed`}
                  onClick={() => {
                    forgetRecentlyViewed(property.slug);
                    setState((current) => ({ ...current, items: current.items.filter((item) => item.id !== property.id) }));
                  }}
                  className="inline-flex min-h-9 items-center gap-1 rounded-sm px-1 text-xs font-medium text-muted-foreground hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove from history
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <ContinueSearch title="Recent searches" limit={6} />
    </div>
  );
}
