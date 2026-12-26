"use client";

import * as React from "react";
import { ArrowLeft, MapPin, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { LocationAutocomplete } from "@/components/search/location-autocomplete";
import type { PublicListingPurposeDto } from "@/modules/taxonomy/service";
import type { LocationSuggestionItem } from "@/types";
import { cn } from "@/lib/utils/cn";

export interface MobileSearchOverlayProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  triggerLabel: string;
  purposes: readonly PublicListingPurposeDto[];
  activePurpose: "buy" | "rent" | "lease" | undefined;
  allowedPurposeCodes: readonly string[];
  onSwitchPurpose: (purpose: "buy" | "rent" | "lease") => void;
  activeCityLabel?: string;
  selectedScopeSummary?: string | null;
  onClearScope?: () => void;
  selectedLocalities: readonly string[];
  onRemoveLocality: (locality: string) => void;
  localityQuery: string;
  onLocalityQueryChange: (next: string) => void;
  onSelectSuggestion: (suggestion: LocationSuggestionItem) => void;
  onRestoreRecentSearch: (url: string) => void;
  onBroadenToAllIndia: () => void;
  keywordInput: string;
  onKeywordInputChange: (next: string) => void;
  onApplySearch: () => void;
}

/**
 * Full-Screen Mobile-First Property Search Overlay (Phase 13 — Concept C):
 * - Compact 60px Ivory Creme sticky header with Back/Close & focus restoration.
 * - Transaction purpose switcher synced to the authoritative workspace state.
 * - Selected geography & multi-locality chips with individual removal controls.
 * - Auto-focused 48px inline LocationAutocomplete rendering grouped suggestions
 *   & recent searches directly inside the scrollable viewport (zero nested popover clipping).
 * - Safe-area sticky footer CTA.
 */
export function MobileSearchOverlay({
  open,
  onOpenChange,
  triggerLabel,
  purposes,
  activePurpose,
  allowedPurposeCodes,
  onSwitchPurpose,
  activeCityLabel,
  selectedScopeSummary,
  onClearScope,
  selectedLocalities,
  onRemoveLocality,
  localityQuery,
  onLocalityQueryChange,
  onSelectSuggestion,
  onRestoreRecentSearch,
  onBroadenToAllIndia,
  keywordInput,
  onKeywordInputChange,
  onApplySearch,
}: MobileSearchOverlayProps) {
  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onApplySearch();
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label={`${triggerLabel}. Edit search location and keywords`}
          className="inline-flex h-10 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 text-left text-xs font-semibold text-foreground transition-colors hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
        >
          <span className="flex min-w-0 items-center gap-1.5 truncate">
            <MapPin
              className="h-3.5 w-3.5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span className="truncate">{triggerLabel}</span>
          </span>
          <Search
            className="h-3.5 w-3.5 shrink-0 text-slate-blue-700"
            aria-hidden="true"
          />
        </button>
      </SheetTrigger>

      <SheetContent
        side="bottom"
        closeLabel="Close mobile search"
        className="flex h-[96dvh] max-h-[96dvh] flex-col gap-0 overflow-hidden rounded-t-2xl bg-surface p-0"
      >
        {/* Compact 60px Sticky Mobile Search Header */}
        <SheetHeader className="flex min-h-[60px] shrink-0 flex-row items-center gap-2.5 space-y-0 border-b border-border bg-warm/75 px-3.5 py-2.5 pr-12 text-left">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Back to search results"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            <SheetTitle className="truncate font-display text-[15px] font-bold text-foreground">
              Search Location &amp; Properties
            </SheetTitle>
            <SheetDescription className="truncate text-xs text-muted-foreground">
              {activeCityLabel && activeCityLabel !== "ALL_INDIA"
                ? `Searching in ${activeCityLabel} · Filters stay synced`
                : "Pan-India cities, localities, sectors & projects"}
            </SheetDescription>
          </div>
        </SheetHeader>

        {/* Transaction Purpose Switcher */}
        <div
          role="tablist"
          aria-label="Mobile search listing purpose"
          className="flex shrink-0 items-center gap-1.5 border-b border-border bg-surface px-4 py-2.5"
        >
          {purposes.map((purpose) => {
            const codeLower = purpose.code.toLowerCase() as
              | "buy"
              | "rent"
              | "lease";
            const isSelected = activePurpose === codeLower;
            const isAllowed = allowedPurposeCodes.includes(purpose.code);
            return (
              <button
                key={purpose.code}
                type="button"
                role="tab"
                aria-selected={isSelected}
                disabled={!isAllowed && !isSelected}
                onClick={() => onSwitchPurpose(codeLower)}
                className={cn(
                  "min-h-9 rounded-lg border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                    : isAllowed
                      ? "border-border bg-warm/50 text-foreground hover:border-border-strong"
                      : "cursor-not-allowed border-border/50 text-muted-foreground/40"
                )}
              >
                {purpose.name}
              </button>
            );
          })}
        </div>

        {/* Scrollable Mobile Search Body (No Nested Clipped Popovers) */}
        <form
          id="mobile-search-overlay-form"
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3.5 space-y-3.5">
            {/* Selected Geographic Scope & Multi-Locality Chips */}
            {(selectedScopeSummary || selectedLocalities.length > 0) ? (
              <div
                aria-label="Selected search locations"
                className="flex flex-wrap items-center gap-1.5"
              >
                {selectedScopeSummary && onClearScope ? (
                  <span className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-primary/25 bg-primary-subtle pl-2.5 pr-1 text-xs font-semibold text-primary">
                    <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="max-w-[180px] truncate">
                      {selectedScopeSummary}
                    </span>
                    <button
                      type="button"
                      onClick={onClearScope}
                      aria-label={`Remove ${selectedScopeSummary}`}
                      className="inline-flex h-6 w-6 items-center justify-center rounded text-primary hover:bg-primary/15"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ) : null}

                {selectedLocalities.map((loc) => (
                  <span
                    key={loc}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-border bg-warm/70 pl-2.5 pr-1 text-xs font-semibold text-foreground"
                  >
                    <span className="max-w-[180px] truncate">{loc}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveLocality(loc)}
                      aria-label={`Remove locality ${loc}`}
                      className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-surface hover:text-primary"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            ) : null}

            {/* Inline Auto-Focused Location Autocomplete */}
            <LocationAutocomplete
              id="mobile-overlay-location-input"
              city={activeCityLabel ?? "ALL_INDIA"}
              value={localityQuery}
              onChange={onLocalityQueryChange}
              onSelectSuggestion={(suggestion) => {
                onSelectSuggestion(suggestion);
                if (
                  suggestion.kind === "CITY" ||
                  suggestion.kind === "SEARCH_REGION" ||
                  suggestion.kind === "STATE" ||
                  suggestion.kind === "DISTRICT" ||
                  suggestion.kind === "PROJECT"
                ) {
                  onOpenChange(false);
                }
              }}
              onRestoreRecentSearch={(url) => {
                onRestoreRecentSearch(url);
                onOpenChange(false);
              }}
              onBroadenToAllIndia={onBroadenToAllIndia}
              placeholder="Search city, locality, sector, or project..."
              label="Search city, locality, sector, or project"
              inlineResults
              autoFocus={open}
              inputClassName="h-12 rounded-xl border-input bg-surface text-[15px] text-foreground shadow-subtle focus-visible:border-primary"
            />

            {/* Optional Keyword Refinement */}
            <div className="space-y-1.5 pt-1">
              <label
                htmlFor="mobile-overlay-keyword-input"
                className="block text-xs font-bold uppercase tracking-[0.09em] text-slate-blue-700"
              >
                Optional Keyword / Project / RERA ID
              </label>
              <Input
                id="mobile-overlay-keyword-input"
                value={keywordInput}
                onChange={(e) => onKeywordInputChange(e.target.value)}
                placeholder="e.g., Lodha, RERA ID, builder name..."
                className="h-11 rounded-xl border-border bg-surface text-sm text-foreground"
              />
            </div>
          </div>

          {/* Sticky Safe-Area Action Bar */}
          <div className="flex shrink-0 items-center gap-2.5 border-t border-border bg-surface px-4 pb-[max(0.875rem,var(--safe-bottom))] pt-3 shadow-elevated">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onLocalityQueryChange("");
                onKeywordInputChange("");
              }}
              className="h-11 rounded-xl px-4 text-xs font-semibold"
            >
              Clear
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="h-11 flex-1 gap-2 rounded-xl text-sm font-semibold shadow-subtle"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Show Properties</span>
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
