"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { useCompareOptional } from "@/components/compare/compare-context";
import { Container } from "@/components/layout/primitives";
import { PropertyGridSkeleton } from "@/components/loading/property-skeletons";
import { PropertyCard } from "@/components/property/property-card";
import { RecentlyViewedProperties } from "@/components/property/recently-viewed-properties";
import { SavedListToolbar, useSavedList } from "@/components/property/saved-list-controls";
import { SuggestedFromSaved } from "@/components/property/suggested-from-saved";
import { CardContactAdvertiserModal } from "@/components/search/card-contact-modal";
import { ContinueBrowserSearchCard } from "@/components/search/recent-searches-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import type { PropertySummary } from "@/types";
import { cn } from "@/lib/utils/cn";

/** Homes saved before signing in join the account in the background; the list then reloads once. */
export function RefreshAfterMerge() {
  const router = useRouter();
  const waiting = useCompareOptional()?.shortlist.length ?? 0;
  const merging = React.useRef(false);
  React.useEffect(() => {
    if (waiting > 0) {
      merging.current = true;
    } else if (merging.current) {
      merging.current = false;
      router.refresh();
    }
  }, [waiting, router]);
  return null;
}

/** The guest's saved list. The browser keeps only ids; prices and availability are read fresh. */
export function DeviceSavedProperties() {
  const device = useCompareOptional();
  const entries = device?.shortlist;
  const [known, setKnown] = React.useState<ReadonlyMap<string, PropertySummary | null>>(new Map());
  const [ready, setReady] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [attempt, setAttempt] = React.useState(0);
  const [contact, setContact] = React.useState<PropertySummary | null>(null);

  // The list is read from the browser after the first paint; until then "empty" is not known.
  React.useEffect(() => setReady(true), []);

  const missing = (entries ?? []).filter((entry) => !known.has(entry.id)).map((entry) => entry.id).join(",");
  React.useEffect(() => {
    if (!missing) return;
    const controller = new AbortController();
    setFailed(false);
    fetch(`/api/properties/summaries?ids=${missing}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("unavailable");
        return response.json() as Promise<{ items: PropertySummary[]; unavailableIds: string[] }>;
      })
      .then(({ items, unavailableIds }) =>
        setKnown((current) => {
          const next = new Map(current);
          for (const item of items) next.set(item.id, item);
          for (const id of unavailableIds) next.set(id, null);
          return next;
        })
      )
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [missing, attempt]);

  const list = entries ?? [];
  const available = React.useMemo(() => (entries ?? []).flatMap((entry) => known.get(entry.id) ?? []), [entries, known]);
  const view = useSavedList(available);
  const withdrawn = list.filter((entry) => known.get(entry.id) === null);
  const loading = !ready || (missing !== "" && !failed);

  return (
    <div className="lsf-section-white min-h-[60vh] border-b-0">
      <Container width="standard" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">Saved properties</h1>
            <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
              {list.length > 0
                ? `${list.length} saved on this device. Sign in to keep them on your account and open them anywhere.`
                : "Properties you save without signing in are kept on this device."}
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/login?redirectTo=%2Fsaved">Sign in</Link>
          </Button>
        </div>

        {loading && available.length === 0 ? (
          <div role="status" aria-label="Loading saved properties">
            <PropertyGridSkeleton count={3} />
          </div>
        ) : failed && available.length === 0 ? (
          <ErrorState
            title="Your saved properties could not be loaded"
            description="They are still saved on this device."
            onRetry={() => setAttempt((n) => n + 1)}
          />
        ) : list.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="Nothing saved yet"
            description="Tap the heart on any listing to keep it here while you compare."
            actions={
              <Button asChild variant="primary" size="sm">
                <Link href="/properties">Browse properties</Link>
              </Button>
            }
          />
        ) : (
          <>
            {available.length > 1 ? <SavedListToolbar list={view} /> : null}
            {available.length > 0 && view.visible.length === 0 ? (
              <EmptyState
                icon={Heart}
                title="No saved property matches these filters"
                description={`You have ${available.length} saved in all.`}
                actions={
                  <Button type="button" variant="primary" size="sm" onClick={view.resetFilters}>
                    Show all saved
                  </Button>
                }
              />
            ) : null}
            <div
              className={cn(
                "gap-5",
                view.viewMode === "list" ? "flex flex-col" : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
              )}
            >
            {view.visible.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                variant={view.viewMode}
                onContactAdvertiser={property.status === "ACTIVE" ? setContact : undefined}
              />
            ))}
            </div>
          </>
        )}

        {withdrawn.length > 0 ? (
          <section aria-labelledby="saved-withdrawn" className="rounded-xl border border-border bg-warm/60 p-5">
            <h2 id="saved-withdrawn" className="text-sm font-semibold text-foreground">
              No longer on the market
            </h2>
            <ul className="mt-3 divide-y divide-border">
              {withdrawn.map((entry) => (
                <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0 text-ink-slate">{entry.title}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => device?.removeShortlist(entry.id)}
                    aria-label={`Remove ${entry.title} from saved properties`}
                  >
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <SuggestedFromSaved saved={available} />
        <RecentlyViewedProperties />
        <ContinueBrowserSearchCard />
      </Container>
      <CardContactAdvertiserModal property={contact} open={contact !== null} onClose={() => setContact(null)} />
    </div>
  );
}
