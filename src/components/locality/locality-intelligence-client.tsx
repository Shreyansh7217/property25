"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  BookOpen,
  HelpCircle,
  Loader2,
  MapPin,
  Scale,
} from "lucide-react";
import { DiscoveryEmptyState } from "@/components/discovery/discovery-primitives";
import { DiscoveryPropertyGrid } from "@/components/discovery/location-explorer";
import {
  BrowseByBudget,
  BrowseByConfiguration,
} from "@/components/discovery/category-and-browse-ui";
import { PlaceMapSection } from "@/components/discovery/place-map-section";
import { ProjectListCard } from "@/components/discovery/project-and-developer-ui";
import { FAQAccordion } from "@/components/home/faq-accordion";
import { LocalityConnectivitySection } from "@/components/locality/locality-connectivity-and-pois";
import {
  LocalityInventorySnapshot,
  LocalityMarketInsightsSection,
} from "@/components/locality/locality-market-insights";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { startNavigationProgress } from "@/components/loading/navigation-progress";
import { cn } from "@/lib/utils/cn";
import type { LocalityIntelligenceDto } from "@/modules/locality/service";

const LazyLocalityInteractiveMap = dynamic(
  () =>
    import("@/components/locality/locality-interactive-map").then(
      (m) => m.LocalityInteractiveMap
    ),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        className="flex h-72 items-center justify-center gap-2 rounded-2xl border border-border bg-surface text-xs text-muted-foreground"
      >
        <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
        <span>Loading neighborhood map…</span>
      </div>
    ),
  }
);

/**
 * Full Locality Intelligence & Neighborhood Explorer Client Orchestrator (UI-14)
 */
export function LocalityIntelligenceClient({
  data,
}: {
  data: LocalityIntelligenceDto;
}) {
  const { city, locality, market, properties, projects, nearbyLocalities, pois, guides, faqs } =
    data;

  const searchLocalityHref = `/properties?city=${encodeURIComponent(
    city.slug
  )}&localities=${encodeURIComponent(locality.name)}`;
  const mapPlace =
    locality.latitude !== null && locality.longitude !== null
      ? {
          lat: locality.latitude,
          lng: locality.longitude,
          label: `${locality.name}, ${city.name}`,
          precision: "LOCALITY" as const,
        }
      : null;
  const hasMap = mapPlace !== null;
  // The layered map earns its place only when there are projects or facilities to plot.
  const hasMapLayers = pois.items.length > 0 || projects.length > 0;
  const hasPriceInsights = market.saleInsights.length > 0 || market.rentalInsights.length > 0;
  const hasFacilities = pois.providerConfigured || pois.items.length > 0;

  const hasActiveInventory = market.inventory.totalActive > 0;
  const navSections = React.useMemo(
    () => [
      ...(hasActiveInventory ? [{ id: "inventory-snapshot", label: "Inventory" }] : []),
      { id: "locality-listings", label: `Properties (${market.inventory.totalActive})` },
      ...(hasMap ? [{ id: "locality-map", label: "Map" }] : []),
      ...(hasPriceInsights ? [{ id: "market-insights", label: "Asking prices" }] : []),
      ...(hasFacilities ? [{ id: "connectivity", label: "Nearby places" }] : []),
      ...(projects.length > 0 ? [{ id: "locality-projects", label: "New Projects" }] : []),
      ...(nearbyLocalities.length > 0 ? [{ id: "nearby-localities", label: "Nearby & Compare" }] : []),
    ],
    [hasActiveInventory, market.inventory.totalActive, projects.length, nearbyLocalities.length, hasMap, hasPriceInsights, hasFacilities]
  );

  const [activeSectionId, setActiveSectionId] = React.useState<string>(
    navSections[0]?.id ?? "locality-listings"
  );

  React.useEffect(() => {
    if (typeof window === "undefined" || !("IntersectionObserver" in window)) return;
    const elements = navSections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSectionId(visible[0].target.id);
        }
      },
      { rootMargin: "-140px 0px -60% 0px", threshold: [0.1, 0.3] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [navSections]);

  return (
    <div className="space-y-9">
      {/* Sticky Section Navigation */}
      <nav
        aria-label="Locality intelligence sections"
        className="sticky top-[var(--public-header-offset,64px)] z-30 -mx-4 border-y border-border bg-surface/95 px-4 backdrop-blur-sm sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
      >
        <div className="no-scrollbar mx-auto flex max-w-[1360px] items-center gap-1 overflow-x-auto py-2">
          {navSections.map((sec) => {
            const isActive = activeSectionId === sec.id;
            return (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                onClick={() => setActiveSectionId(sec.id)}
                className={cn(
                  "shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                  isActive
                    ? "bg-primary-subtle text-primary"
                    : "text-muted-foreground hover:bg-warm/70 hover:text-foreground"
                )}
              >
                {sec.label}
              </a>
            );
          })}
        </div>
      </nav>

      {/* 1. Property Inventory Snapshot (rendered only when active listings exist to avoid duplicate empty banners) */}
      {hasActiveInventory ? (
        <LocalityInventorySnapshot
          localityName={locality.name}
          cityName={city.name}
          citySlug={city.slug}
          inventory={market.inventory}
        />
      ) : null}

      {/* 2. Available Properties Early for Fast Discovery */}
      <section
        id="locality-listings"
        aria-labelledby="locality-listings-heading"
        className="scroll-mt-32 space-y-5"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-blue-700">
              Locality Inventory
            </p>
            <h2
              id="locality-listings-heading"
              className="mt-1 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
            >
              Available Properties in {locality.name}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Current listings in {locality.name}, {city.name}.
            </p>
          </div>
          {properties.length > 0 ? (
            <Button asChild variant="outline" size="sm" className="bg-surface">
              <Link
                href={searchLocalityHref}
                onClick={() => startNavigationProgress(searchLocalityHref)}
              >
                Open in Full Search →
              </Link>
            </Button>
          ) : null}
        </div>

        {properties.length > 0 ? (
          <DiscoveryPropertyGrid items={properties} />
        ) : (
          <DiscoveryEmptyState
            badge={`${locality.name}, ${city.name}`}
            title={`No published properties are currently available in ${locality.name}`}
            description={`Only active, approved public listings in ${locality.name} are shown. Explore all active properties across ${city.name} or broaden your search.`}
            primaryHref={`/cities/${encodeURIComponent(city.slug)}`}
            primaryLabel={`Explore All of ${city.name}`}
            secondaryHref="/search"
            secondaryLabel="Browse All Properties"
          />
        )}
      </section>

      {/* 3. Lazy-Loaded Privacy-Conscious Interactive Neighborhood Map */}
      {mapPlace && !hasMapLayers ? (
        <PlaceMapSection
          id="locality-map"
          heading={`${locality.name} on the map`}
          centre={mapPlace}
          listingCount={market.inventory.totalActive}
          mapHref={`${searchLocalityHref}&view=map`}
        />
      ) : mapPlace ? (
      <LazyLocalityInteractiveMap
        localityName={locality.name}
        cityName={city.name}
        stateName={city.stateName}
        pincode={locality.pincode}
        latitude={locality.latitude}
        longitude={locality.longitude}
        coordinateSource={locality.coordinateSource}
        properties={properties}
        projects={projects}
        pois={pois.items}
        poiProviderConfigured={pois.providerConfigured}
        searchHref={searchLocalityHref}
      />
      ) : null}

      {/* 4. Sale Asking Price Insights + Rental Market Insights + Source Disclosure */}
      {hasPriceInsights ? (
        <LocalityMarketInsightsSection localityName={locality.name} market={market} />
      ) : null}

      {/* 5. Connectivity & Nearby Facilities Transparency Section */}
      {hasFacilities ? (
        <LocalityConnectivitySection
          localityName={locality.name}
          cityName={city.name}
          providerConfigured={pois.providerConfigured}
          items={pois.items}
        />
      ) : null}

      {/* 6. Genuine Published New Projects in this Locality */}
      {projects.length > 0 ? (
        <section
          id="locality-projects"
          aria-labelledby="locality-projects-heading"
          className="scroll-mt-32 space-y-5"
        >
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2
                id="locality-projects-heading"
                className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
              >
                Published Projects in {locality.name}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Developments in {locality.name}, {city.name}.
              </p>
            </div>
            <Link
              href={`/projects?city=${encodeURIComponent(city.name)}&q=${encodeURIComponent(locality.name)}`}
              className="text-xs font-semibold text-accent hover:underline"
            >
              All Projects →
            </Link>
          </div>
          <div className="space-y-4">
            {projects.map((project) => (
              <ProjectListCard key={project.id} project={project} />
            ))}
          </div>
        </section>
      ) : null}

      {/* 7. Nearby Localities + One-Click Locality Comparison */}
      {nearbyLocalities.length > 0 ? (
        <section
          id="nearby-localities"
          aria-labelledby="nearby-localities-heading"
          className="scroll-mt-32 space-y-4"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="nearby-localities-heading"
                className="font-display text-xl font-bold tracking-tight text-foreground"
              >
                Explore &amp; Compare Other Localities in {city.name}
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Compare published inventory and asking price ranges side by side.
              </p>
            </div>
            <Button asChild size="sm" variant="outline" className="gap-1.5 bg-surface text-xs font-semibold">
              <Link
                href={`/localities/compare?a=${encodeURIComponent(
                  locality.canonicalKey
                )}&b=${encodeURIComponent(`${city.slug}/${nearbyLocalities[0]!.slug}`)}`}
              >
                <Scale className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Compare Localities</span>
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {nearbyLocalities.map((other) => (
              <div
                key={other.id}
                className="flex flex-col justify-between rounded-xl border border-border bg-surface p-4 shadow-subtle transition hover:border-slate-300 hover:shadow-card"
              >
                <div>
                  <Link
                    href={other.href}
                    className="flex items-center gap-1.5 font-display text-base font-bold text-primary hover:text-accent"
                  >
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                    <span className="truncate">{other.name}</span>
                  </Link>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {other.activePropertyCount > 0
                      ? `${other.activePropertyCount} active ${
                          other.activePropertyCount === 1 ? "listing" : "listings"
                        }`
                      : "No listings yet"}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-2.5 text-xs">
                  <Link
                    href={other.href}
                    className="font-semibold text-primary hover:text-accent"
                  >
                    Explore
                  </Link>
                  <Link
                    href={`/localities/compare?a=${encodeURIComponent(
                      locality.canonicalKey
                    )}&b=${encodeURIComponent(`${city.slug}/${other.slug}`)}`}
                    className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                  >
                    <Scale className="h-3 w-3" aria-hidden="true" />
                    <span>Compare</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* 8. City-Scoped Configuration & Budget Discovery */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <BrowseByConfiguration cityName={city.name} />
        <BrowseByBudget cityName={city.name} />
      </div>

      {/* 9. Related Guides */}
      {guides.length > 0 ? (
        <section aria-labelledby="locality-guides-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="locality-guides-heading"
              className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
            >
              <BookOpen className="h-5 w-5 text-accent" aria-hidden="true" />
              <span>Buying &amp; Neighborhood Guides</span>
            </h2>
            <Link href="/guides" className="text-xs font-semibold text-accent hover:underline">
              All Guides →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {guides.map((guide) => (
              <Card key={guide.id} className="border-border bg-surface shadow-subtle">
                <CardContent className="p-5">
                  <h3 className="font-display text-base font-bold text-foreground">
                    <Link
                      href={`/guides/${encodeURIComponent(guide.slug)}`}
                      className="hover:text-accent"
                    >
                      {guide.title}
                    </Link>
                  </h3>
                  {guide.excerpt ? (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {guide.excerpt}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {/* 10. FAQs */}
      {faqs.length > 0 ? (
        <section aria-labelledby="locality-faqs-heading" className="space-y-4">
          <h2
            id="locality-faqs-heading"
            className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
          >
            <HelpCircle className="h-5 w-5 text-accent" aria-hidden="true" />
            <span>Frequently Asked Questions</span>
          </h2>
          <FAQAccordion items={faqs} />
        </section>
      ) : null}

      {/* Bottom CTA */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border p25-inverse border-inverse bg-inverse px-6 py-6 text-inverse-foreground sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-inverse-foreground/85">
            Explore {locality.name}, {city.name}
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-white">
            Ready to inspect available properties in {locality.name}?
          </h2>
        </div>
        <Button asChild variant="primary" size="sm" className="w-fit gap-1.5 px-5 font-semibold">
          <Link
            href={searchLocalityHref}
            onClick={() => startNavigationProgress(searchLocalityHref)}
          >
            <span>Open {locality.name} in Search</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
