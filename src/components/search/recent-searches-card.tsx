"use client";

import * as React from "react";
import Link from "next/link";
import { Clock, Search, Trash2, X } from "lucide-react";
import { formatRelativeNotificationTime } from "@/components/customer-account/customer-account-utils";
import { Button } from "@/components/ui/button";
import {
  clearRecentSearches,
  RECENT_SEARCHES_UPDATED_EVENT,
  readRecentSearches,
  removeRecentSearch,
  type RecentSearchRecord,
} from "@/lib/search/recent-searches";

/**
 * Displays actual browser-local recent searches (`src/lib/search/recent-searches.ts`).
 * Clearly communicates device-local scope without fabricating server-side browsing tracking.
 */
export function ContinueBrowserSearchCard({
  defaultSearchHref = "/properties",
}: {
  defaultSearchHref?: string;
}) {
  const [recents, setRecents] = React.useState<RecentSearchRecord[]>([]);
  const [hydrated, setHydrated] = React.useState(false);

  const sync = React.useCallback(() => {
    setRecents(readRecentSearches());
    setHydrated(true);
  }, []);

  React.useEffect(() => {
    sync();
    window.addEventListener(RECENT_SEARCHES_UPDATED_EVENT, sync);
    return () => window.removeEventListener(RECENT_SEARCHES_UPDATED_EVENT, sync);
  }, [sync]);

  function handleRemove(url: string) {
    setRecents(removeRecentSearch(url));
  }

  function handleClear() {
    setRecents(clearRecentSearches());
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
            Continue Searching
          </p>
          <h2 className="mt-1 font-display text-lg font-bold text-foreground">
            Recent searches on this browser
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Stored locally on this device only. Clearing this list never removes your synced saved searches.
          </p>
        </div>
        {hydrated && recents.length > 0 ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClear}
            className="text-xs text-muted-foreground hover:border-destructive/40 hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear browser history</span>
          </Button>
        ) : null}
      </div>

      <div className="mt-4">
        {!hydrated ? (
          <p className="text-xs text-muted-foreground">Checking recent searches…</p>
        ) : recents.length === 0 ? (
          <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-border bg-warm/40 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700" aria-hidden="true" />
              <div className="text-xs">
                <p className="font-semibold text-foreground">No recent searches on this browser yet</p>
                <p className="mt-0.5 text-muted-foreground">
                  Searches you run from the marketplace appear here so you can pick up right where you left off.
                </p>
              </div>
            </div>
            <Button asChild variant="primary" size="sm" className="shrink-0">
              <Link href={defaultSearchHref}>Explore properties</Link>
            </Button>
          </div>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
            {recents.map((entry) => (
              <li
                key={entry.url}
                className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-warm/40"
              >
                <Link
                  href={entry.url}
                  className="group flex min-w-0 flex-1 items-center gap-2.5"
                >
                  <Search
                    className="h-4 w-4 shrink-0 text-slate-blue-700 group-hover:text-primary"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                      {entry.label}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Searched {formatRelativeNotificationTime(entry.savedAt)} · This browser
                    </p>
                  </div>
                </Link>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button asChild variant="outline" size="sm">
                    <Link href={entry.url}>Resume</Link>
                  </Button>
                  <button
                    type="button"
                    aria-label={`Remove recent search ${entry.label}`}
                    onClick={() => handleRemove(entry.url)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-surface-muted hover:text-destructive"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
