"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ClipboardCheck,
  MapPin,
  Search,
  Send,
} from "lucide-react";
import { SectionHeading } from "@/components/shared/section-heading";
import { Button } from "@/components/ui/button";
import { ProjectCard } from "@/components/property/project-card";
import type { LocationSummary, ProjectSummary } from "@/types";
import { cn } from "@/lib/utils/cn";

/**
 * Interactive City Filter Wrapper for New & Noteworthy Projects (UI-01 Section 13)
 * Only shows city chips when supported projects exist across multiple cities.
 */
export function FilterableProjectsGrid({
  projects,
}: {
  projects: readonly ProjectSummary[];
}) {
  const uniqueCities = React.useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const project of projects) {
      const city = project.location.city?.trim();
      if (city && !seen.has(city.toLowerCase())) {
        seen.add(city.toLowerCase());
        list.push(city);
      }
    }
    return list;
  }, [projects]);

  const [selectedCity, setSelectedCity] = React.useState<string>("ALL");

  const visibleProjects = React.useMemo(() => {
    if (selectedCity === "ALL") return projects;
    return projects.filter(
      (project) =>
        project.location.city.toLowerCase() === selectedCity.toLowerCase()
    );
  }, [projects, selectedCity]);

  return (
    <div className="space-y-5">
      {uniqueCities.length > 1 ? (
        <div
          role="group"
          aria-label="Filter projects by city"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            aria-pressed={selectedCity === "ALL"}
            onClick={() => setSelectedCity("ALL")}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selectedCity === "ALL"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-surface text-foreground hover:border-slate-300 hover:bg-section"
            )}
          >
            All Cities ({projects.length})
          </button>
          {uniqueCities.map((city) => {
            const active = selectedCity === city;
            return (
              <button
                key={city}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCity(city)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface text-foreground hover:border-slate-300 hover:bg-section"
                )}
              >
                {city}
              </button>
            );
          })}
        </div>
      ) : null}

      <div
        className={cn(
          "grid grid-cols-1 gap-6",
          visibleProjects.length === 1
            ? "lg:grid-cols-1"
            : "md:grid-cols-2"
        )}
      >
        {visibleProjects.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            featuredSingle={visibleProjects.length === 1}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * SECTION 05: Immersive Locality & Neighborhood Explorer (UI-10 Phase 13)
 * Compact architectural directory strip visually distinct from the Cities photo bento.
 * Never fabricates average prices, safety scores, or metro distances.
 */
export function NeighborhoodDiscoverySection({
  localities,
}: {
  localities: readonly LocationSummary[];
}) {
  if (localities.length === 0) return null;

  return (
    <section id="explore-neighborhoods" className="lsf-section-white">
      <div className="container space-y-8">
        <SectionHeading
          eyebrow="Micro-Markets & Corridors"
          title="Explore Neighborhoods"
          description="Browse active residential corridors and commercial belts across supported Indian cities."
          actions={
            <Button asChild variant="outline" size="sm">
              <Link href="/cities">
                <span>All Locations</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          }
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {localities.map((loc) => (
            <Link
              key={loc.id}
              href={`/search?intent=buy&city=${encodeURIComponent(loc.city)}&locality=${encodeURIComponent(loc.locality)}`}
              className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-section/50 p-4 transition-all duration-fast ease-architectural hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface hover:shadow-architectural focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.12em] text-accent">
                    <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{loc.city}</span>
                  </span>
                  {loc.pincode ? (
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {loc.pincode}
                    </span>
                  ) : null}
                </div>
                <h3 className="truncate font-display text-[15px] font-bold text-foreground transition-colors duration-fast group-hover:text-accent">
                  {loc.locality}
                </h3>
                <p className="truncate text-xs text-muted-foreground tabular-nums">
                  {typeof loc.activePropertyCount === "number" &&
                  loc.activePropertyCount > 0
                    ? `${loc.activePropertyCount} ${loc.activePropertyCount === 1 ? "active listing" : "active listings"}`
                    : [loc.subLocality, loc.state].filter(Boolean).join(" · ")}
                </p>
              </div>

              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground transition-colors duration-fast group-hover:border-accent/30 group-hover:bg-accent-subtle group-hover:text-accent">
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    icon: MapPin,
    title: "Explore Locations",
    description:
      "Select a major metro or search across India's 28 States, 8 Union Territories, districts, and neighborhoods.",
    href: "/cities",
    cta: "Browse locations",
  },
  {
    step: "02",
    icon: Search,
    title: "Filter With Precision",
    description:
      "Choose Buy, Rent, Commercial, Projects, PG, or Plots and narrow by budget, BHK, and possession stage.",
    href: "/properties",
    cta: "Open search",
  },
  {
    step: "03",
    icon: ClipboardCheck,
    title: "Compare Structured Details",
    description:
      "Evaluate carpet area, Indian Rupee pricing, per-sq.ft. rates, furnishing, floor, and available RERA details.",
    href: "/properties?purpose=buy&category=residential",
    cta: "Inspect listings",
  },
  {
    step: "04",
    icon: Send,
    title: "Enquire or List Directly",
    description:
      "Send a direct enquiry on any listing page, or submit your own property details for editorial review.",
    href: "/post-property",
    cta: "Submit a listing",
  },
] as const;

/**
 * SECTION 10: How property25 Works — 4-Step Architectural Flow (UI-10 Phase 18)
 * Clean horizontal hairline progression on desktop, vertical crisp rhythm on mobile.
 */
export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="lsf-section-white">
      <div className="container space-y-9">
        <SectionHeading
          eyebrow="Simple Workflow"
          title="How property25 Works"
          description="Four straightforward steps from Pan-India location discovery to structured comparison and direct enquiry."
          actions={
            <Button asChild variant="outline" size="sm">
              <Link href="/how-it-works">
                <span>Learn More</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          }
        />

        <ol className="relative grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-7">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.step}
                className="group relative flex flex-col justify-between border-t-2 border-border pt-5 transition-colors duration-fast hover:border-accent"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-extrabold uppercase tracking-[0.16em] text-accent tabular-nums">
                      Step {item.step}
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-section text-primary transition-colors duration-fast group-hover:border-accent/30 group-hover:bg-accent-subtle group-hover:text-accent">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-display text-base font-bold text-foreground">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-ink-slate">
                      {item.description}
                    </p>
                  </div>
                </div>

                <Link
                  href={item.href}
                  className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-accent transition-colors hover:text-accent-hover"
                >
                  <span>{item.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
