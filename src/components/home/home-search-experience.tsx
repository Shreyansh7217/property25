"use client";

import * as React from "react";
import { MapPin, Search, SlidersHorizontal } from "lucide-react";
import { HeroSearch } from "@/components/search/hero-search";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { SEARCH_INTENT_TABS } from "@/lib/constants/marketplace";
import type { DatabaseConnectionStatus } from "@/types";
import type { SearchIntentValue } from "@/validations/search";
import { cn } from "@/lib/utils/cn";

export interface HomeSearchExperienceProps {
  initialDbStatus: DatabaseConnectionStatus;
  defaultCity: string;
  availableCities: readonly string[];
}

const MOBILE_QUICK_INTENTS: readonly SearchIntentValue[] = [
  "buy",
  "rent",
  "commercial",
  "plots",
  "projects",
];

/**
 * HomeSearchExperience (Phase 07 Signature Search Entry)
 * - Desktop (`md+`): Full Signature Property25 Search Omnibox (`HeroSearch`).
 * - Mobile (`< md`): Dedicated compact card (scrollable mode pills + tap-to-search bar)
 *   opening an accessible full-height Mobile Search Sheet that closes cleanly on submit.
 */
export function HomeSearchExperience({
  initialDbStatus,
  defaultCity,
  availableCities,
}: HomeSearchExperienceProps) {
  const [mobileIntent, setMobileIntent] =
    React.useState<SearchIntentValue>("buy");
  const [sheetOpen, setSheetOpen] = React.useState(false);

  const activeCityLabel =
    !defaultCity || defaultCity === "ALL_INDIA" ? "All India" : defaultCity;
  const activeTabLabel =
    SEARCH_INTENT_TABS.find((tab) => tab.intent === mobileIntent)?.shortLabel ??
    "Buy";

  return (
    <div className="w-full min-w-0">
      {/* MOBILE-FIRST COMPACT ENTRY + FOCUSED SEARCH SHEET (< md) */}
      <div className="md:hidden">
        <div className="rounded-2xl border border-border bg-surface p-3 shadow-elevated">
          {/* Quick Mode Pills */}
          <div
            role="tablist"
            aria-label="Mobile quick search modes"
            className="no-scrollbar mb-2.5 flex items-center gap-1 overflow-x-auto pb-0.5"
          >
            {MOBILE_QUICK_INTENTS.map((intentKey) => {
              const tab = SEARCH_INTENT_TABS.find((t) => t.intent === intentKey);
              if (!tab) return null;
              const active = mobileIntent === intentKey;
              return (
                <button
                  key={intentKey}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMobileIntent(intentKey)}
                  className={cn(
                    "min-h-9 shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-primary text-primary-foreground shadow-subtle"
                      : "text-muted-foreground hover:bg-warm hover:text-foreground",
                  )}
                >
                  {tab.shortLabel}
                </button>
              );
            })}
          </div>

          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                data-testid="mobile-search-sheet-trigger"
                aria-label="Open property search and filters"
                className="flex min-h-[54px] w-full items-center justify-between gap-2.5 rounded-xl border border-border bg-warm/70 px-3 py-2.5 text-left transition-colors duration-fast hover:border-border-strong hover:bg-warm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-subtle">
                    <Search className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-foreground">
                      Search city, locality, or project
                    </span>
                    <span className="mt-0.5 flex items-center gap-1 truncate text-[11px] font-medium text-muted-foreground">
                      <MapPin
                        className="h-3 w-3 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span>{activeCityLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeTabLabel}</span>
                    </span>
                  </span>
                </span>
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-slate-blue-700 shadow-subtle">
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>
            </SheetTrigger>

            <SheetContent
              side="bottom"
              closeLabel="Close property search"
              className="flex h-[90dvh] flex-col gap-0 overflow-hidden rounded-t-2xl bg-surface p-0"
            >
              <SheetHeader className="shrink-0 border-b border-border bg-warm/70 px-4 py-3.5 pr-14 text-left">
                <SheetTitle className="font-display text-base font-bold text-foreground">
                  Search Properties Across India
                </SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground">
                  Choose Buy, Rent, Commercial, Projects, PG, or Plots and refine by city, locality, budget, and BHK.
                </SheetDescription>
              </SheetHeader>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-surface-muted/40 p-3 pb-[max(1.25rem,var(--safe-bottom))]">
                <HeroSearch
                  initialDbStatus={initialDbStatus}
                  defaultIntent={mobileIntent}
                  defaultCity={defaultCity}
                  availableCities={availableCities}
                  onSubmitted={() => setSheetOpen(false)}
                  className="border-border shadow-subtle"
                />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* DESKTOP & TABLET ELEVATED SIGNATURE SEARCH OMNIBOX (>= md) */}
      <div className="hidden md:block">
        <HeroSearch
          initialDbStatus={initialDbStatus}
          defaultCity={defaultCity}
          availableCities={availableCities}
        />
      </div>
    </div>
  );
}
