"use client";

import * as React from "react";
import { AlertCircle, Globe, RotateCcw, SearchX, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Restrained 3-row skeleton maintaining stable dropdown height while
 * `/api/locations/suggest` fetches live suggestions.
 */
export function SearchLoadingState() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Searching matching locations"
      className="divide-y divide-border/50 py-1"
    >
      {[0, 1, 2].map((idx) => (
        <div key={idx} className="flex items-center gap-3 px-3.5 py-2.5">
          <Skeleton className="h-8 w-8 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-36 rounded" />
            <Skeleton className="h-3 w-48 rounded" />
          </div>
          <Skeleton className="h-5 w-14 shrink-0 rounded-md" />
        </div>
      ))}
    </div>
  );
}

/**
 * Helpful no-suggestions state distinct from empty property listings.
 * Never fabricates nearby places; offers direct query & scope recovery actions.
 */
export function SearchEmptyState({
  query,
  scopedCity,
  onClearQuery,
  onBroadenToAllIndia,
}: {
  query: string;
  scopedCity?: string;
  onClearQuery?: () => void;
  onBroadenToAllIndia?: () => void;
}) {
  const hasScopedCity = Boolean(scopedCity && scopedCity !== "ALL_INDIA");

  return (
    <div role="status" className="px-4 py-6 text-center">
      <div className="mx-auto mb-2.5 flex h-9 w-9 items-center justify-center rounded-full border border-border bg-warm/70 text-slate-blue-700">
        <SearchX className="h-4 w-4" aria-hidden="true" />
      </div>
      <p className="text-sm font-semibold text-foreground">
        No matching locations found
        {query.trim() ? ` for “${query.trim()}”` : ""}.
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Try another city, locality, sector, district, or project name
        {hasScopedCity ? ` — or broaden beyond ${scopedCity}` : ""}.
      </p>
      <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
        {hasScopedCity && onBroadenToAllIndia ? (
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={onBroadenToAllIndia}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-primary/30 bg-primary-subtle px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Search across All India</span>
          </button>
        ) : null}
        {query.trim() && onClearQuery ? (
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={onClearQuery}
            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
            <span>Clear query</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Recoverable error state preserving the user's entered query with explicit Retry.
 * Never disguises failed autocomplete requests as empty results.
 */
export function SearchErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-2.5 px-4 py-5 text-center"
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-full border border-destructive/25 bg-destructive/10 text-destructive">
        <AlertCircle className="h-4 w-4" aria-hidden="true" />
      </div>
      <div>
        <p className="text-sm font-semibold text-foreground">
          Unable to load location suggestions
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">{message}</p>
      </div>
      <button
        type="button"
        onMouseDown={(event) => event.preventDefault()}
        onClick={onRetry}
        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-primary/35 bg-surface px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Retry</span>
      </button>
    </div>
  );
}
