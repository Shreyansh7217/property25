"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, LayoutGrid, List } from "lucide-react";
import {
  ProjectGridCard,
  ProjectListCard,
} from "@/components/discovery/project-and-developer-ui";
import { DiscoveryEmptyState } from "@/components/discovery/discovery-primitives";
import type { ProjectSummary } from "@/types";
import type { PossessionStatusValue } from "@/validations/search";

const STAGE_META: Record<PossessionStatusValue, string> = {
  READY_TO_MOVE: "Ready to Move",
  UNDER_CONSTRUCTION: "Under Construction",
  NEW_LAUNCH: "New Launch",
};

interface DeveloperProjectInventoryProps {
  developerName: string;
  developerSlug: string;
  projects: readonly ProjectSummary[];
  linkedListingCounts: Record<string, number>;
}

/**
 * Interactive Developer Portfolio Inventory (Property25 Phase 21)
 * - Strictly derives stage filter tabs from the developer's actual published projects.
 * - Supports List/Grid toggle and truthful empty state.
 */
export function DeveloperProjectInventory({
  developerName,
  developerSlug,
  projects,
  linkedListingCounts,
}: DeveloperProjectInventoryProps) {
  const [selectedStage, setSelectedStage] = React.useState<"ALL" | PossessionStatusValue>(
    "ALL"
  );
  const [viewMode, setViewMode] = React.useState<"list" | "grid">("list");

  const availableStages = React.useMemo(() => {
    const counts = new Map<PossessionStatusValue, number>();
    for (const p of projects) {
      counts.set(p.possessionStatus, (counts.get(p.possessionStatus) ?? 0) + 1);
    }
    const order: PossessionStatusValue[] = [
      "READY_TO_MOVE",
      "UNDER_CONSTRUCTION",
      "NEW_LAUNCH",
    ];
    return order
      .filter((stage) => (counts.get(stage) ?? 0) > 0)
      .map((stage) => ({
        value: stage,
        label: STAGE_META[stage],
        count: counts.get(stage) ?? 0,
      }));
  }, [projects]);

  const filteredProjects = React.useMemo(() => {
    if (selectedStage === "ALL") return projects;
    return projects.filter((p) => p.possessionStatus === selectedStage);
  }, [projects, selectedStage]);

  return (
    <section aria-labelledby="developer-projects-heading" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border/80 pb-3.5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
            Developer Portfolio
          </p>
          <h2
            id="developer-projects-heading"
            className="mt-1 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl tabular-nums"
          >
            Published Projects by {developerName} ({projects.length})
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Active and upcoming residential developments linked directly to this developer organization.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {projects.length > 0 ? (
            <div
              className="hidden items-center rounded-[8px] border border-border bg-surface p-0.5 sm:flex"
              role="group"
              aria-label="Developer projects view mode"
            >
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-label="List view"
                aria-pressed={viewMode === "list"}
                className={`rounded-[6px] p-1.5 transition-colors ${
                  viewMode === "list"
                    ? "bg-primary text-white"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <List className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-label="Grid view"
                aria-pressed={viewMode === "grid"}
                className={`rounded-[6px] p-1.5 transition-colors ${
                  viewMode === "grid"
                    ? "bg-primary text-white"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          <Link
            href={`/projects?developer=${encodeURIComponent(developerSlug)}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            <span>Open in Projects Directory</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Stage Filter Tabs (only when multiple real stages exist) */}
      {availableStages.length > 1 ? (
        <div
          role="tablist"
          aria-label="Filter developer projects by possession stage"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedStage === "ALL"}
            onClick={() => setSelectedStage("ALL")}
            className={`rounded-[8px] border px-3.5 py-1.5 text-xs font-semibold transition-colors tabular-nums ${
              selectedStage === "ALL"
                ? "border-primary bg-primary text-white"
                : "border-border bg-surface text-foreground hover:border-slate-blue-400 hover:bg-warm/50"
            }`}
          >
            All ({projects.length})
          </button>
          {availableStages.map((stage) => (
            <button
              key={stage.value}
              type="button"
              role="tab"
              aria-selected={selectedStage === stage.value}
              onClick={() => setSelectedStage(stage.value)}
              className={`rounded-[8px] border px-3.5 py-1.5 text-xs font-semibold transition-colors tabular-nums ${
                selectedStage === stage.value
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-surface text-foreground hover:border-slate-blue-400 hover:bg-warm/50"
              }`}
            >
              {stage.label} ({stage.count})
            </button>
          ))}
        </div>
      ) : null}

      {filteredProjects.length === 0 ? (
        <DiscoveryEmptyState
          badge="Developer Portfolio"
          title="No published projects currently available"
          description={`${developerName} does not have publicly visible active projects in this view right now.`}
          primaryLabel="Browse All New Projects"
          primaryHref="/projects"
          secondaryLabel="Browse Properties"
          secondaryHref="/properties"
        />
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project) => (
            <ProjectGridCard
              key={project.id}
              project={project}
              linkedListingCount={linkedListingCounts[project.id] ?? 0}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-5">
          {filteredProjects.map((project) => (
            <ProjectListCard
              key={project.id}
              project={project}
              linkedListingCount={linkedListingCounts[project.id] ?? 0}
            />
          ))}
        </div>
      )}
    </section>
  );
}
