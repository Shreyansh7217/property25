"use client";

import * as React from "react";

type FilterValues = Readonly<Record<string, string>>;

/** Filters by the address they were written to. In memory only; a full page load starts empty. */
const filtersByAddress = new Map<string, FilterValues>();

/**
 * Keeps the current filters in the page address, so opening a record and coming back (or
 * refreshing) shows the same list. Empty and default values are left out.
 *
 * After a refresh the server page reads the address. When the admin comes back with the browser's
 * Back button Next.js reuses the page as it was first opened, so `onRestore` gets the filters back.
 */
export function useAdminUrlFilters(
  filters: Readonly<Record<string, string | null | undefined>>,
  enabled = true,
  onRestore?: (filters: FilterValues) => void
): void {
  const active = Object.fromEntries(
    Object.entries(filters).filter((entry): entry is [string, string] => Boolean(entry[1]))
  );
  const query = new URLSearchParams(active).toString();
  const isFirstRun = React.useRef(true);
  const latest = React.useRef({ active, query, onRestore });
  latest.current = { active, query, onRestore };

  // Before the first paint, so the unfiltered list never flashes.
  React.useLayoutEffect(() => {
    if (!enabled) return;
    const saved = filtersByAddress.get(window.location.pathname + window.location.search);
    if (saved && new URLSearchParams(saved).toString() !== latest.current.query) {
      latest.current.onRestore?.(saved);
    }
  }, [enabled]);

  React.useEffect(() => {
    if (!enabled) return;
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }
    const path = window.location.pathname;
    const timer = window.setTimeout(() => {
      // The admin may already have moved on to another page.
      if (window.location.pathname !== path) return;
      const address = query ? `${path}?${query}` : path;
      filtersByAddress.set(address, latest.current.active);
      window.history.replaceState(null, "", address);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [enabled, query]);
}
