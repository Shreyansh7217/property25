"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Lock, Search, Sparkles } from "lucide-react";
import { BrokerComingSoonDialog } from "@/components/broker/broker-coming-soon-dialog";
import { DashboardPageHeader } from "@/components/broker/broker-dashboard-primitives";
import { BrokerFeatureIcon } from "@/components/broker/broker-feature-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  BROKER_FEATURE_CATEGORIES,
  getComingSoonFeatures,
  getPartiallyImplementedFeatures,
  getUpcomingFeatures,
  type BrokerFeatureCategory,
  type BrokerFeatureDefinition,
} from "@/lib/broker/broker-feature-registry";
import { cn } from "@/lib/utils/cn";

type DirectoryScopeFilter = "all" | "coming-soon" | "enhanced-soon";

export function BrokerUpcomingFeaturesDirectory() {
  const [selectedCategory, setSelectedCategory] = React.useState<
    BrokerFeatureCategory | "all"
  >("all");
  const [scopeFilter, setScopeFilter] =
    React.useState<DirectoryScopeFilter>("all");
  const [query, setQuery] = React.useState("");
  const [activeFeature, setActiveFeature] =
    React.useState<BrokerFeatureDefinition | null>(null);

  const allDirectoryFeatures = React.useMemo(() => getUpcomingFeatures(), []);
  const comingSoonCount = React.useMemo(
    () => getComingSoonFeatures().length,
    []
  );
  const partialCount = React.useMemo(
    () => getPartiallyImplementedFeatures().length,
    []
  );

  const filteredFeatures = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return allDirectoryFeatures.filter((feature) => {
      if (selectedCategory !== "all" && feature.category !== selectedCategory) {
        return false;
      }
      if (
        scopeFilter === "coming-soon" &&
        feature.availability !== "COMING_SOON"
      ) {
        return false;
      }
      if (
        scopeFilter === "enhanced-soon" &&
        feature.availability !== "PARTIALLY_IMPLEMENTED"
      ) {
        return false;
      }
      if (!q) return true;
      return (
        feature.name.toLowerCase().includes(q) ||
        feature.description.toLowerCase().includes(q) ||
        feature.plannedCapabilities.some((c) => c.toLowerCase().includes(q)) ||
        feature.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [allDirectoryFeatures, selectedCategory, scopeFilter, query]);

  const visibleCategories = React.useMemo(() => {
    return BROKER_FEATURE_CATEGORIES.map((category) => ({
      category,
      features: filteredFeatures.filter((f) => f.category === category.id),
    })).filter((entry) => entry.features.length > 0);
  }, [filteredFeatures]);

  return (
    <div
      className="space-y-6"
      data-testid="broker-upcoming-features-directory"
    >
      <DashboardPageHeader
        eyebrow="Property25 Broker Operating System · Product Preview"
        title="What's coming to Property25"
        description="Discover the tools planned for your future broker workspace. Working CRM, inventory, payments, agency, and analytics modules remain active today; upcoming capabilities below are clearly marked as unavailable."
        badges={
          <Badge
            variant="outline"
            className="border-border bg-warm/70 text-[11px] font-semibold text-foreground"
          >
            {comingSoonCount} Coming Soon · {partialCount} Expanding Soon
          </Badge>
        }
        actions={
          <Button asChild size="compact" variant="outline" className="h-10 gap-1.5 text-xs">
            <Link href="/dashboard/broker">
              <span>Back to Overview</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        }
      />

      {/* Filter & Search Bar */}
      <section
        aria-label="Filter upcoming features"
        className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-subtle"
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-sm">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search planned capabilities..."
              aria-label="Search upcoming broker features"
              className="h-10 pl-9 text-sm"
            />
          </div>

          <div
            role="group"
            aria-label="Availability filter"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border bg-warm/60 p-1"
          >
            {(
              [
                { id: "all", label: `All (${allDirectoryFeatures.length})` },
                { id: "coming-soon", label: `Coming Soon (${comingSoonCount})` },
                {
                  id: "enhanced-soon",
                  label: `Live + Enhancements (${partialCount})`,
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={scopeFilter === opt.id}
                onClick={() => setScopeFilter(opt.id)}
                className={cn(
                  "rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors",
                  scopeFilter === opt.id
                    ? "bg-primary text-primary-foreground shadow-subtle"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto pb-0.5">
          <div
            role="group"
            aria-label="Feature category filter"
            className="flex min-w-max items-center gap-1.5"
          >
            <button
              type="button"
              aria-pressed={selectedCategory === "all"}
              onClick={() => setSelectedCategory("all")}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                selectedCategory === "all"
                  ? "border-primary/30 bg-primary-subtle text-primary"
                  : "border-border bg-surface text-muted-foreground hover:bg-warm hover:text-foreground"
              )}
            >
              All Categories
            </button>
            {BROKER_FEATURE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                aria-pressed={selectedCategory === cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                  selectedCategory === cat.id
                    ? "border-primary/30 bg-primary-subtle text-primary"
                    : "border-border bg-surface text-muted-foreground hover:bg-warm hover:text-foreground"
                )}
              >
                {cat.shortLabel}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Honest Availability Notice */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-warm/50 px-4 py-3 text-xs text-muted-foreground">
        <p className="inline-flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span>
            Upcoming modules are informational previews only — no payment or
            upgrade unlocks unimplemented tools, and release dates are announced
            only when ready.
          </span>
        </p>
      </div>

      {/* Categorized Feature Grid */}
      {visibleCategories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
          <p className="font-display text-base font-bold text-foreground">
            No upcoming features match &ldquo;{query}&rdquo;
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Try clearing your search or switching back to All Categories.
          </p>
          <Button
            type="button"
            variant="outline"
            size="compact"
            onClick={() => {
              setQuery("");
              setSelectedCategory("all");
              setScopeFilter("all");
            }}
            className="mt-4 h-9 text-xs"
          >
            Reset Filters
          </Button>
        </div>
      ) : (
        <div className="space-y-8">
          {visibleCategories.map(({ category, features }) => (
            <section
              key={category.id}
              aria-labelledby={`upcoming-cat-${category.id}`}
              className="space-y-3.5"
            >
              <div className="flex flex-wrap items-end justify-between gap-2 border-b border-border pb-2.5">
                <div>
                  <h2
                    id={`upcoming-cat-${category.id}`}
                    className="font-display text-lg font-bold tracking-tight text-foreground"
                  >
                    {category.label}
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {category.description}
                  </p>
                </div>
                <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                  {features.length} {features.length === 1 ? "module" : "modules"}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {features.map((feature) => {
                  const isPartial =
                    feature.availability === "PARTIALLY_IMPLEMENTED";
                  return (
                    <article
                      key={feature.id}
                      className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-subtle transition-colors duration-fast hover:border-primary/30"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary-subtle text-primary">
                            <BrokerFeatureIcon
                              name={feature.icon}
                              className="h-5 w-5"
                            />
                          </div>
                          <Badge
                            variant="outline"
                            className={cn(
                              "inline-flex shrink-0 items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em]",
                              isPartial
                                ? "border-success/35 bg-success/10 text-success"
                                : "border-border bg-warm text-slate-blue-700"
                            )}
                          >
                            {isPartial ? (
                              <>
                                <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                                <span>Live + Planned</span>
                              </>
                            ) : (
                              <>
                                <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                                <span>Coming Soon</span>
                              </>
                            )}
                          </Badge>
                        </div>

                        <div>
                          <h3 className="font-display text-base font-bold text-foreground">
                            {feature.name}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                            {feature.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
                        <button
                          type="button"
                          onClick={() => setActiveFeature(feature)}
                          className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-primary transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        >
                          <span>Learn more</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>

                        {isPartial && feature.existingRoute ? (
                          <Link
                            href={feature.existingRoute}
                            className="inline-flex min-h-[36px] items-center gap-1 text-[11px] font-semibold text-slate-blue-700 hover:text-foreground hover:underline"
                          >
                            <span>Open live tool</span>
                          </Link>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Single Reusable Coming Soon Dialog */}
      <BrokerComingSoonDialog
        feature={activeFeature}
        open={Boolean(activeFeature)}
        onOpenChange={(open) => {
          if (!open) setActiveFeature(null);
        }}
        hideExploreDirectoryLink={true}
      />
    </div>
  );
}
