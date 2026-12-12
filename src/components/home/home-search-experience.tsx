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
];

/**
 * HomeSearchExperience (UI-10)
 * - Desktop (`md+`): Floating elevated Architectural Clarity Search Bar (`HeroSearch`).
 * - Mobile (`< md`): Dedicated compact entry bar (mode pills + tap-to-search field)
 *   opening a keyboard-friendly full-height accessible Mobile Search Sheet so the
 *   mobile hero remains crisp, architectural, and free of multi-row clutter.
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

  return (
    <div className="w-full min-w-0">
      {/* MOBILE-FIRST COMPACT ENTRY + FOCUSED SEARCH SHEET (< md) */}
      <div className="md:hidden">
        <div className="rounded-2xl border border-white/25 bg-surface/95 p-3 shadow-floating backdrop-blur-md">
          {/* Quick Mode Pills */}
          <div
            role="tablist"
            aria-label="Mobile quick search modes"
            className="no-scrollbar mb-2.5 flex items-center gap-1 overflow-x-auto"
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
                    "shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors duration-fast",
                    active
                      ? "bg-primary text-white shadow-subtle"
                      : "text-ink-slate hover:bg-section hover:text-primary"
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
                className="flex w-full items-center justify-between gap-2.5 rounded-xl border border-input bg-section/70 px-3.5 py-3 text-left transition-colors duration-fast hover:border-accent/50 hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-white shadow-subtle">
                    <Search className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-primary">
                      Search city, locality, or project
                    </span>
                    <span className="mt-0.5 flex items-center gap-1 truncate text-[11px] font-medium text-muted-foreground">
                      <MapPin className="h-3 w-3 shrink-0 text-accent" aria-hidden="true" />
                      <span>{activeCityLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{mobileIntent}</span>
                    </span>
                  </span>
                </span>
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-primary">
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </button>
            </SheetTrigger>

            <SheetContent
              side="bottom"
              className="flex h-[90dvh] flex-col rounded-t-2xl p-0"
            >
              <SheetHeader className="border-b border-border bg-surface px-4 py-3.5 text-left">
                <SheetTitle className="font-display text-base font-bold text-foreground">
                  Search Properties Across India
                </SheetTitle>
                <SheetDescription className="text-xs">
                  Choose Buy, Rent, Commercial, Projects, PG, or Plots and refine by city, locality, budget, and BHK.
                </SheetDescription>
              </SheetHeader>
              <div className="min-h-0 flex-1 overflow-y-auto bg-section/50 p-3">
                <HeroSearch
                  initialDbStatus={initialDbStatus}
                  defaultIntent={mobileIntent}
                  defaultCity={defaultCity}
                  availableCities={availableCities}
                  className="border-border shadow-subtle"
                />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* DESKTOP & TABLET FLOATING ARCHITECTURAL SEARCH WIDGET (>= md) */}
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
