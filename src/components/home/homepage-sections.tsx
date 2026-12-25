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
import { Container } from "@/components/layout/primitives";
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
          className="flex flex-wrap items-center gap-2 rounded-2xl border border-border/80 bg-warm/65 p-3"
        >
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-blue-700">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            <span>City:</span>
          </span>
          <button
            type="button"
            aria-pressed={selectedCity === "ALL"}
            onClick={() => setSelectedCity("ALL")}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selectedCity === "ALL"
                ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                : "border-border/80 bg-surface text-foreground hover:border-border-strong hover:bg-surface-muted"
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
                  "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                    : "border-border/80 bg-surface text-foreground hover:border-border-strong hover:bg-surface-muted"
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

export interface LocalityDiscoveryCardProps {
  locality: LocationSummary;
}

/**
 * Compact Editorial LocalityDiscoveryCard (Phase 09)
 * - Visually distinct from skyline city cards; never fabricates price trends, scores, or ratings.
 */
export function LocalityDiscoveryCard({ locality }: LocalityDiscoveryCardProps) {
  const hasCount =
    typeof locality.activePropertyCount === "number" &&
    locality.activePropertyCount > 0;

  return (
    <Link
      href={`/search?intent=buy&city=${encodeURIComponent(locality.city)}&locality=${encodeURIComponent(locality.locality)}`}
      className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-subtle transition-all duration-fast ease-architectural hover:-translate-y-0.5 hover:border-border-strong hover:shadow-architectural focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <div className="min-w-0 space-y-1">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-blue-700">
            <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{locality.city}</span>
          </span>
          {locality.pincode ? (
            <span className="font-mono text-[10px] text-muted-foreground">
              {locality.pincode}
            </span>
          ) : null}
        </div>
        <h3 className="truncate font-display text-[15px] font-bold text-foreground transition-colors duration-fast group-hover:text-primary">
          {locality.locality}
        </h3>
        <p className="truncate text-xs font-medium text-muted-foreground tabular-nums">
          {hasCount
            ? `${locality.activePropertyCount} ${locality.activePropertyCount === 1 ? "active listing" : "active listings"}`
            : [locality.subLocality, locality.state].filter(Boolean).join(" · ")}
        </p>
      </div>

      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-warm/75 text-slate-blue-700 transition-colors duration-fast group-hover:border-primary/30 group-hover:bg-primary-subtle group-hover:text-primary">
        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    </Link>
  );
}

/**
 * SECTION 05: Locality & Neighborhood Explorer (Phase 09)
 * Synchronizes gracefully with an active selectedCity when matching localities exist,
 * falling back to active nationwide localities without fabricating metrics.
 */
export function NeighborhoodDiscoverySection({
  localities,
  selectedCity,
}: {
  localities: readonly LocationSummary[];
  selectedCity?: string;
}) {
  if (localities.length === 0) return null;

  const normalizedSelected =
    selectedCity && selectedCity !== "ALL_INDIA"
      ? selectedCity.trim().toLowerCase()
      : null;

  const cityMatched = normalizedSelected
    ? localities.filter(
        (loc) => loc.city.trim().toLowerCase() === normalizedSelected
      )
    : [];

  const displayLocalities =
    cityMatched.length > 0 ? cityMatched : localities;
  const scopedCityName =
    cityMatched.length > 0 ? cityMatched[0]?.city : null;

  return (
    <section id="explore-neighborhoods" className="lsf-section-white">
      <Container width="standard" className="space-y-7">
        <SectionHeading
          eyebrow={
            scopedCityName
              ? `Active Localities in ${scopedCityName}`
              : "Micro-Markets & Corridors"
          }
          title={
            scopedCityName
              ? `Explore Neighborhoods in ${scopedCityName}`
              : "Explore Active Localities"
          }
          description="Browse active residential corridors and commercial belts with live listings across supported Indian cities."
          actions={
            <Button asChild variant="outline" size="sm">
              <Link href="/cities">
                <span>All Locations</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          }
        />

        <div
          className={cn(
            "grid grid-cols-1 gap-3.5 sm:grid-cols-2",
            displayLocalities.length === 5
              ? "lg:grid-cols-3 xl:grid-cols-5"
              : displayLocalities.length === 3
                ? "lg:grid-cols-3"
                : "lg:grid-cols-4"
          )}
        >
          {displayLocalities.map((loc) => (
            <LocalityDiscoveryCard key={loc.id} locality={loc} />
          ))}
        </div>
      </Container>
    </section>
  );
}

export const LocalityDiscoverySection = NeighborhoodDiscoverySection;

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
