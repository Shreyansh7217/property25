"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Lock, Search, Sparkles } from "lucide-react";
import { AdminPanelIcon } from "@/components/admin/admin-panel-icon";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  getSuperAdminRegistryCounts,
  resolveAdminPanelEffectiveStatus,
  SUPER_ADMIN_CATEGORIES,
  SUPER_ADMIN_COMPLETE_REGISTRY,
  type AdminActorPermissionContext,
  type AdminCategoryId,
  type AdminPanelDefinition,
} from "@/lib/admin/super-admin-feature-registry";
import { cn } from "@/lib/utils/cn";

type StatusFilter = "ALL" | "AVAILABLE" | "PARTIAL" | "COMING_SOON";
type ScopeFilter = "ALL" | "CORE" | "ADVANCED";

export interface AdminFeatureRegistrySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actorContext: AdminActorPermissionContext;
  onSelectComingSoonPanel: (panel: AdminPanelDefinition) => void;
}

/**
 * Compact, permission-filtered Command Center Registry Sheet.
 * Allows authorized administrators to discover and filter all permitted panels
 * across the 23 Super Admin categories without creating placeholder routes or
 * cluttering operational pages.
 *
 * SECURITY: Panels resolving to `RESTRICTED` for the current actor are strictly
 * omitted and never shown as Coming Soon.
 */
export function AdminFeatureRegistrySheet({
  open,
  onOpenChange,
  actorContext,
  onSelectComingSoonPanel,
}: AdminFeatureRegistrySheetProps) {
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("ALL");
  const [scopeFilter, setScopeFilter] = React.useState<ScopeFilter>("ALL");
  const [selectedCategory, setSelectedCategory] = React.useState<
    AdminCategoryId | "ALL"
  >("ALL");

  const counts = React.useMemo(
    () => getSuperAdminRegistryCounts(actorContext),
    [actorContext]
  );

  const visibleCategories = React.useMemo(() => {
    return SUPER_ADMIN_CATEGORIES.filter((cat) => {
      if (scopeFilter !== "ALL" && cat.sectionKind !== scopeFilter) return false;
      return SUPER_ADMIN_COMPLETE_REGISTRY.some(
        (panel) =>
          panel.category === cat.id &&
          resolveAdminPanelEffectiveStatus(panel, actorContext) !== "RESTRICTED"
      );
    });
  }, [scopeFilter, actorContext]);

  const filteredPanels = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return SUPER_ADMIN_COMPLETE_REGISTRY.filter((panel) => {
      const effective = resolveAdminPanelEffectiveStatus(panel, actorContext);
      if (effective === "RESTRICTED") return false;
      if (scopeFilter !== "ALL" && panel.sectionKind !== scopeFilter) return false;
      if (selectedCategory !== "ALL" && panel.category !== selectedCategory) {
        return false;
      }
      if (statusFilter !== "ALL" && effective !== statusFilter) return false;
      if (!q) return true;
      return (
        panel.name.toLowerCase().includes(q) ||
        panel.shortName.toLowerCase().includes(q) ||
        panel.description.toLowerCase().includes(q) ||
        panel.plannedCapabilities.some((cap) => cap.toLowerCase().includes(q)) ||
        panel.keywords.some((kw) => kw.toLowerCase().includes(q))
      );
    });
  }, [actorContext, query, scopeFilter, selectedCategory, statusFilter]);

  const grouped = React.useMemo(() => {
    return SUPER_ADMIN_CATEGORIES.map((category) => ({
      category,
      panels: filteredPanels.filter((panel) => panel.category === category.id),
    })).filter((entry) => entry.panels.length > 0);
  }, [filteredPanels]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        closeLabel="Close Super Admin Command Center Registry"
        data-testid="admin-feature-registry-sheet"
        className="property25-admin-portal flex w-full flex-col gap-0 bg-surface p-0 sm:max-w-[580px]"
      >
        <div className="border-b border-border bg-surface px-5 py-5 pr-12 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="border-burgundy-200 bg-burgundy-50 text-[10px] font-bold uppercase tracking-[0.12em] text-burgundy-700"
            >
              <Sparkles className="mr-1 h-2.5 w-2.5" aria-hidden="true" />
              {counts.visibleTotal} Modules · {visibleCategories.length} Categories
            </Badge>
            <span className="text-[11px] font-medium text-slate-blue-700 tabular-nums">
              {counts.available} Live · {counts.partial} Partial · {counts.comingSoon} Planned
            </span>
          </div>

          <SheetTitle className="mt-2 font-display text-xl font-bold text-foreground sm:text-2xl">
            Command Center Registry
          </SheetTitle>
          <SheetDescription className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Browse all permitted Super Admin panels across {visibleCategories.length} categories. Live
            operational modules open immediately; planned modules display architecture details
            without altering active workflows.
          </SheetDescription>

          {/* Search & Structured Filter Controls */}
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
                placeholder="Search panels, capabilities, or governance modules..."
                aria-label="Search Super Admin panels and capabilities"
                className="h-10 rounded-xl border-p25-neutral-200 bg-background pl-9 text-xs focus-visible:border-burgundy-700 focus-visible:ring-2 focus-visible:ring-burgundy-700/20"
              />
            </div>

            {/* Status Filter Row */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "ALL", label: `All (${counts.visibleTotal})` },
                  { id: "AVAILABLE", label: `Live (${counts.available})` },
                  { id: "PARTIAL", label: `Partial (${counts.partial})` },
                  { id: "COMING_SOON", label: `Coming Soon (${counts.comingSoon})` },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  aria-pressed={statusFilter === pill.id}
                  onClick={() => setStatusFilter(pill.id)}
                  className={cn(
                    "rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                    statusFilter === pill.id
                      ? "border-burgundy-700 bg-burgundy-700 text-white"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {/* Tier Scope Row */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "ALL", label: "All Tiers" },
                  { id: "CORE", label: `Core (${counts.coreCount})` },
                  { id: "ADVANCED", label: `Expansion (${counts.advancedCount})` },
                ] as const
              ).map((scope) => (
                <button
                  key={scope.id}
                  type="button"
                  aria-pressed={scopeFilter === scope.id}
                  onClick={() => {
                    setScopeFilter(scope.id);
                    setSelectedCategory("ALL");
                  }}
                  className={cn(
                    "rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                    scopeFilter === scope.id
                      ? "border-slate-blue-700 bg-slate-blue-700 text-white"
                      : "border-border bg-surface text-slate-blue-700 hover:bg-background"
                  )}
                >
                  {scope.label}
                </button>
              ))}
            </div>

            {/* Horizontal Category Quick Filter */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                aria-pressed={selectedCategory === "ALL"}
                onClick={() => setSelectedCategory("ALL")}
                className={cn(
                  "shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                  selectedCategory === "ALL"
                    ? "border-burgundy-700 bg-burgundy-50 text-burgundy-700"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                )}
              >
                All Categories
              </button>
              {visibleCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={selectedCategory === cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={cn(
                    "shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                    selectedCategory === cat.id
                      ? "border-burgundy-700 bg-burgundy-50 text-burgundy-700"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  {String(cat.number).padStart(2, "0")}. {cat.shortName}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Scrollable Categorized Registry List */}
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {grouped.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-background/60 p-8 text-center">
              <p className="text-sm font-semibold text-foreground">
                No permitted modules match your current filter
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Clear the search input or reset status and category filters to browse all
                authorized Command Center modules.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {grouped.map(({ category, panels }) => (
                <section key={category.id} className="space-y-2">
                  <div className="flex items-center justify-between gap-2 border-b border-border/80 pb-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <AdminPanelIcon
                        name={category.icon}
                        className="h-4 w-4 shrink-0 text-slate-blue-700"
                      />
                      <h3 className="truncate font-display text-sm font-bold text-foreground">
                        {String(category.number).padStart(2, "0")} · {category.name}
                      </h3>
                    </div>
                    <span className="shrink-0 text-[11px] font-medium text-muted-foreground tabular-nums">
                      {panels.length}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {panels.map((panel) => {
                      const effective = resolveAdminPanelEffectiveStatus(
                        panel,
                        actorContext
                      );
                      if (effective === "AVAILABLE" && panel.existingRoute) {
                        return (
                          <Link
                            key={panel.id}
                            href={panel.existingRoute}
                            prefetch={false}
                            onClick={() => onOpenChange(false)}
                            className="group flex w-full items-start gap-3 rounded-xl border border-border/80 bg-surface p-3 text-left transition-colors duration-150 hover:border-burgundy-300 hover:bg-ivory-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700">
                              <AdminPanelIcon name={panel.icon} className="h-4 w-4" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center justify-between gap-2">
                                <span className="truncate text-xs font-semibold text-foreground group-hover:text-burgundy-700">
                                  {panel.name}
                                </span>
                                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                                  <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                                  <span>Live</span>
                                  <ArrowUpRight className="h-2.5 w-2.5" aria-hidden="true" />
                                </span>
                              </span>
                              <span className="mt-0.5 block line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                                {panel.description}
                              </span>
                            </span>
                          </Link>
                        );
                      }

                      return (
                        <button
                          key={panel.id}
                          type="button"
                          onClick={() => {
                            onOpenChange(false);
                            onSelectComingSoonPanel(panel);
                          }}
                          className="group flex w-full items-start gap-3 rounded-xl border border-border/80 bg-background/50 p-3 text-left transition-colors duration-150 hover:border-burgundy-300 hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-surface text-slate-blue-700 group-hover:text-burgundy-700">
                            <AdminPanelIcon name={panel.icon} className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="truncate text-xs font-semibold text-foreground group-hover:text-burgundy-700">
                                {panel.name}
                              </span>
                              <span
                                className={cn(
                                  "inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold",
                                  effective === "PARTIAL"
                                    ? "border-slate-blue-200 bg-slate-blue-50 text-slate-blue-700"
                                    : "border-border bg-surface text-slate-blue-700"
                                )}
                              >
                                <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                                <span>
                                  {effective === "PARTIAL"
                                    ? "Partial · Expanding"
                                    : "Coming Soon"}
                                </span>
                              </span>
                            </span>
                            <span className="mt-0.5 block line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                              {panel.description}
                            </span>
                          </span>
                        </button>
                      );
                    })}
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
