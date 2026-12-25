"use client";

import * as React from "react";
import { Lock, Search, Sparkles } from "lucide-react";
import { OwnerFeatureIcon } from "@/components/owner/owner-feature-icon";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  getOwnerFutureFeatureCounts,
  OWNER_FUTURE_CATEGORIES,
  OWNER_FUTURE_FEATURE_REGISTRY,
  OWNER_UPCOMING_SUPPORTING_MESSAGE,
  type OwnerFutureCategoryId,
  type OwnerFutureFeatureDefinition,
} from "@/lib/owner/owner-feature-registry";
import { cn } from "@/lib/utils/cn";

export interface OwnerUpcomingToolsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectFeature: (feature: OwnerFutureFeatureDefinition) => void;
}

/**
 * Compact Future Features Discovery Sheet (zero new top-level decorative route).
 * Lets owners browse or search all 38 upcoming owner capabilities across the 6
 * categories without cluttering the operational workspace.
 */
export function OwnerUpcomingToolsSheet({
  open,
  onOpenChange,
  onSelectFeature,
}: OwnerUpcomingToolsSheetProps) {
  const [selectedCategory, setSelectedCategory] = React.useState<
    OwnerFutureCategoryId | "all"
  >("all");
  const [query, setQuery] = React.useState("");

  const counts = React.useMemo(() => getOwnerFutureFeatureCounts(), []);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return OWNER_FUTURE_FEATURE_REGISTRY.filter((feature) => {
      if (selectedCategory !== "all" && feature.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        feature.name.toLowerCase().includes(q) ||
        feature.description.toLowerCase().includes(q) ||
        feature.plannedCapabilities.some((cap) => cap.toLowerCase().includes(q)) ||
        feature.keywords.some((kw) => kw.toLowerCase().includes(q))
      );
    });
  }, [selectedCategory, query]);

  const grouped = React.useMemo(() => {
    return OWNER_FUTURE_CATEGORIES.map((category) => ({
      category,
      features: filtered.filter((f) => f.category === category.id),
    })).filter((g) => g.features.length > 0);
  }, [filtered]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        closeLabel="Close upcoming owner tools overview"
        data-testid="owner-upcoming-tools-sheet"
        className="property25-theme property25-owner-shell flex w-full flex-col gap-0 bg-surface p-0 sm:max-w-[540px]"
      >
        <div className="border-b border-border bg-surface px-5 py-5 pr-12 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="border-primary/25 bg-primary/5 text-[10px] font-bold uppercase tracking-[0.12em] text-primary"
            >
              <Sparkles className="mr-1 h-2.5 w-2.5" aria-hidden="true" />
              {counts.total} Planned Owner Tools
            </Badge>
            <span className="text-[11px] font-medium text-slate-blue-700">
              6 Categories
            </span>
          </div>
          <SheetTitle className="mt-2 font-display text-xl font-bold text-foreground sm:text-2xl">
            Explore upcoming owner tools
          </SheetTitle>
          <SheetDescription className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {OWNER_UPCOMING_SUPPORTING_MESSAGE}
          </SheetDescription>

          {/* Search & Category Filter Strip */}
          <div className="mt-4 space-y-2.5">
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search upcoming tools..."
                aria-label="Search upcoming owner tools"
                className="h-10 rounded-xl bg-background pl-9 text-xs"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                aria-pressed={selectedCategory === "all"}
                onClick={() => setSelectedCategory("all")}
                className={cn(
                  "shrink-0 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors",
                  selectedCategory === "all"
                    ? "border-primary/30 bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                )}
              >
                All ({counts.total})
              </button>
              {OWNER_FUTURE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={selectedCategory === cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={cn(
                    "shrink-0 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors",
                    selectedCategory === cat.id
                      ? "border-primary/30 bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  {cat.shortName}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Scrollable Categorized List */}
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {grouped.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-background/60 p-8 text-center">
              <p className="text-sm font-semibold text-foreground">
                No upcoming tools match &ldquo;{query}&rdquo;
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Clear the search filter to browse all 38 planned capabilities.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {grouped.map(({ category, features }) => (
                <section key={category.id} className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 border-b border-border/80 pb-2">
                    <div className="flex items-center gap-2">
                      <OwnerFeatureIcon
                        name={category.icon}
                        className="h-4 w-4 text-slate-blue-700"
                      />
                      <h3 className="font-display text-sm font-bold text-foreground">
                        {category.name}
                      </h3>
                    </div>
                    <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                      {features.length}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {features.map((feature) => (
                      <button
                        key={feature.id}
                        type="button"
                        onClick={() => {
                          onOpenChange(false);
                          onSelectFeature(feature);
                        }}
                        className="group flex w-full items-start gap-3 rounded-xl border border-border/80 bg-background/50 p-3 text-left transition-colors duration-150 hover:border-primary/35 hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-surface text-slate-blue-700 group-hover:text-primary">
                          <OwnerFeatureIcon name={feature.icon} className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs font-semibold text-foreground group-hover:text-primary">
                              {feature.name}
                            </span>
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-slate-blue-700">
                              <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                              <span>Coming Soon</span>
                            </span>
                          </span>
                          <span className="mt-0.5 block line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                            {feature.description}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
