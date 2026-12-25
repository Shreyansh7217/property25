"use client";

import * as React from "react";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";

const MAX_SESSION_PREFETCHES = 40;
const prefetchedRoutes = new Set<string>();

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

/**
 * Checks whether speculative route prefetching is safe for the current network.
 * Respects user Data Saver preferences and avoids prefetching on 2G / slow-2G connections.
 */
export function shouldAllowSmartPrefetch(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & {
    connection?: NetworkInformationLike;
  };
  const conn = nav.connection;
  if (conn?.saveData) return false;
  if (conn?.effectiveType === "slow-2g" || conn?.effectiveType === "2g") {
    return false;
  }
  return true;
}

/**
 * Resets the deduplication cache (used in unit tests).
 */
export function resetSmartPrefetchCache(): void {
  prefetchedRoutes.clear();
}

/**
 * Safe App Router prefetch hook that deduplicates public route prefetches on
 * intentional hover or keyboard focus, respects Data Saver / slow connections,
 * and gracefully no-ops when rendered outside a Next App Router (e.g. unit tests).
 *
 * Strictly prefetches public route segments only — never private contact info or paid data.
 */
export function useSmartRoutePrefetch() {
  const router = React.useContext(AppRouterContext);

  return React.useCallback(
    (href: string | undefined | null) => {
      if (!href || !router || typeof router.prefetch !== "function") return;
      if (!href.startsWith("/") || href.startsWith("//")) return;
      if (!shouldAllowSmartPrefetch()) return;
      if (prefetchedRoutes.has(href)) return;
      if (prefetchedRoutes.size >= MAX_SESSION_PREFETCHES) return;

      prefetchedRoutes.add(href);
      try {
        router.prefetch(href);
      } catch {
        // Ignore transient prefetch errors
      }
    },
    [router]
  );
}
