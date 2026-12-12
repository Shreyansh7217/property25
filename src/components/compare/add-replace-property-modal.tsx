"use client";

import * as React from "react";
import {
  Bookmark,
  Building2,
  Check,
  Loader2,
  MapPin,
  Plus,
  Search,
  X,
} from "lucide-react";
import {
  formatAskingPriceDisplay,
} from "@/lib/compare/comparison-engine";
import type { CompareTrayEntry } from "@/components/compare/compare-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PropertySummary } from "@/types";

interface AddReplacePropertyModalProps {
  open: boolean;
  mode: "add" | "replace";
  replacingTitle?: string | null;
  selectedIds: readonly string[];
  suggestedProperties: readonly PropertySummary[];
  shortlist: readonly CompareTrayEntry[];
  onClose: () => void;
  onSelectProperty: (identifier: string) => void;
}

/**
 * Add or Replace Property Selector Modal for `/compare` (UI-13 Section 25)
 * - Searches live published listings via `/api/properties/search`.
 * - Offers browser-local Shortlist tab (explicitly marked this-device-only) and real published suggestions.
 * - Prevents duplicate property IDs cleanly.
 */
export function AddReplacePropertyModal({
  open,
  mode,
  replacingTitle,
  selectedIds,
  suggestedProperties,
  shortlist,
  onClose,
  onSelectProperty,
}: AddReplacePropertyModalProps) {
  const [tab, setTab] = React.useState<"search" | "shortlist">("search");
  const [query, setQuery] = React.useState("");
  const [searching, setSearching] = React.useState(false);
  const [results, setResults] = React.useState<PropertySummary[]>([]);
  const [searchError, setSearchError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  React.useEffect(() => {
    if (!open || tab !== "search") return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError(null);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const res = await fetch(
          `/api/properties/search?q=${encodeURIComponent(trimmed)}&pageSize=8`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          setSearchError("Unable to search published listings right now.");
          return;
        }
        const data = await res.json();
        setResults(Array.isArray(data?.items) ? data.items : []);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setSearchError("Connection interrupted while searching listings.");
      } finally {
        setSearching(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open, tab]);

  if (!open) return null;

  const selectedSet = new Set(selectedIds);
  const displaySearchItems =
    query.trim().length >= 2 ? results : suggestedProperties;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-picker-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-modal">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border p25-inverse bg-inverse px-5 py-4 text-inverse-foreground">
          <div className="min-w-0">
            <h2
              id="compare-picker-title"
              className="font-display text-base font-bold text-white sm:text-lg"
            >
              {mode === "replace"
                ? "Replace Compared Property"
                : "Add Published Property to Comparison"}
            </h2>
            <p className="mt-0.5 truncate text-xs text-inverse-foreground/85">
              {mode === "replace" && replacingTitle
                ? `Replacing: ${replacingTitle}`
                : "Select from live published listings across India."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close property selector"
            className="rounded-lg border border-white/20 p-1.5 text-white hover:bg-white/10"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-border bg-section/70 px-5 py-2.5">
          <button
            type="button"
            onClick={() => setTab("search")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              tab === "search"
                ? "bg-primary text-white"
                : "text-slate-600 hover:bg-surface hover:text-primary"
            }`}
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Search Published Listings</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("shortlist")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              tab === "shortlist"
                ? "bg-primary text-white"
                : "text-slate-600 hover:bg-surface hover:text-primary"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Browser Shortlist ({shortlist.length})</span>
          </button>
        </div>

        {tab === "search" ? (
          <div className="border-b border-border px-5 py-3">
            <label htmlFor="compare-search-input" className="sr-only">
              Search properties by title, city, or locality
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="compare-search-input"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by city, locality, project, or property title..."
                className="h-10 w-full rounded-xl border border-border bg-section/60 pl-9 pr-9 text-sm text-primary focus:border-accent focus:bg-surface focus:outline-none"
              />
              {searching ? (
                <Loader2
                  className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-accent"
                  aria-hidden="true"
                />
              ) : null}
            </div>
          </div>
        ) : (
          <div className="border-b border-border bg-section/40 px-5 py-2 text-[11px] text-muted-foreground">
            Shortlisted properties are stored locally in this browser session only (no login required).
          </div>
        )}

        {/* List Body */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
          {tab === "search" ? (
            <>
              {searchError ? (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {searchError}
                </p>
              ) : null}

              {!searching && displaySearchItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-section/60 p-6 text-center text-xs text-muted-foreground">
                  No published listings matched your query. Try another city or locality.
                </div>
              ) : (
                displaySearchItems.map((prop) => {
                  const alreadyIn = selectedSet.has(prop.id);
                  const cover = prop.media[0]?.url ?? null;
                  return (
                    <div
                      key={prop.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface p-3 sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-section">
                          {cover ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={cover}
                              alt={prop.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-400">
                              <Building2 className="h-5 w-5" aria-hidden="true" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="outline" className="text-[10px]">
                              {prop.transactionType}
                            </Badge>
                            <span className="font-display text-xs font-bold text-primary">
                              {formatAskingPriceDisplay(prop)}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-sm font-semibold text-primary">
                            {prop.title}
                          </p>
                          <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                            <MapPin className="h-3 w-3 shrink-0 text-accent" aria-hidden="true" />
                            <span>
                              {prop.location.locality}, {prop.location.city}
                            </span>
                          </p>
                        </div>
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        variant={alreadyIn ? "outline" : "accent"}
                        disabled={alreadyIn}
                        onClick={() => onSelectProperty(prop.slug || prop.id)}
                        className="shrink-0 gap-1 text-xs font-semibold"
                      >
                        {alreadyIn ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Selected</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{mode === "replace" ? "Replace" : "Add"}</span>
                          </>
                        )}
                      </Button>
                    </div>
                  );
                })
              )}
            </>
          ) : shortlist.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-section/60 p-6 text-center text-xs text-muted-foreground">
              Your browser shortlist is empty. Bookmark listings while browsing or use the Search tab above.
            </div>
          ) : (
            shortlist.map((entry) => {
              const alreadyIn = selectedSet.has(entry.id);
              return (
                <div
                  key={entry.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface p-3 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-section">
                      {entry.coverImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={entry.coverImageUrl}
                          alt={entry.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-400">
                          <Building2 className="h-4 w-4" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-primary">
                        {entry.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatAskingPriceDisplay(entry)} · {entry.locality}, {entry.city}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={alreadyIn ? "outline" : "accent"}
                    disabled={alreadyIn}
                    onClick={() => onSelectProperty(entry.slug || entry.id)}
                    className="shrink-0 gap-1 text-xs font-semibold"
                  >
                    {alreadyIn ? "Selected" : mode === "replace" ? "Replace" : "Add"}
                  </Button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
