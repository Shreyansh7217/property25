import Link from "next/link";
import { ArrowRight, ArrowUpRight, Building2 } from "lucide-react";
import { SectionHeading } from "@/components/shared/section-heading";
import { PropertyCard } from "@/components/property/property-card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IDEAL_PROPERTY_SHORTCUTS } from "@/lib/constants/marketplace";
import type { DatabaseConnectionStatus, DiscoveryDatasetResult, PropertySummary } from "@/types";

export { ExploreByCategorySection } from "@/components/home/sections/category-section";
export { PopularLocalitiesSection } from "@/components/home/sections/city-section";
export { NewResidentialProjectsSection } from "@/components/home/sections/project-section";
export { PropertyServicesSection } from "@/components/home/sections/tools-section";
export { TrustAndServicesSection, WhyChoosePlatformSection } from "@/components/home/sections/why-section";
export { GuidesAndInsightsSection } from "@/components/home/sections/guides-section";

function getEmptyStateMeta(dbStatus: DatabaseConnectionStatus): string {
  if (dbStatus === "connected") {
    return "Live marketplace feed — no active records match this section yet";
  }
  if (dbStatus === "unconfigured") {
    return "Database connection not configured";
  }
  return "Property service is temporarily unreachable";
}

function appendCityParam(href: string, selectedCity?: string): string {
  if (!selectedCity || selectedCity === "ALL_INDIA") return href;
  if (href.includes("city=")) return href;
  if (!href.startsWith("/properties") && !href.startsWith("/search")) return href;
  const sep = href.includes("?") ? "&" : "?";
  return `${href}${sep}city=${encodeURIComponent(selectedCity)}`;
}

export interface PropertyFeedSectionProps {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  dataset: DiscoveryDatasetResult<PropertySummary>;
  emptyTitle: string;
  emptyDescription: string;
  viewAllHref?: string;
  viewAllLabel?: string;
  surface?: "white" | "slate";
}

/**
 * SECTION 04 (Featured Properties) & Newly Listed Properties Feed
 */
export function PropertyFeedSection({
  id,
  eyebrow,
  title,
  description,
  dataset,
  emptyTitle,
  emptyDescription,
  viewAllHref = "/search?intent=buy",
  viewAllLabel = "Browse All Properties",
  surface = "white",
}: PropertyFeedSectionProps) {
  return (
    <section
      id={id}
      className={surface === "slate" ? "lsf-section-slate" : "lsf-section-white"}
    >
      <div className="container space-y-8">
        <SectionHeading
          eyebrow={eyebrow}
          title={title}
          description={description}
          actions={
            <Button asChild variant="outline" size="sm">
              <Link href={viewAllHref}>
                <span>{viewAllLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          }
        />

        {dataset.items.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {dataset.items.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                variant={id === "featured-properties" ? "featured" : "grid"}
              />
            ))}
          </div>
        ) : dataset.dbStatus !== "connected" ? (
          <ErrorState
            title={`${title} are temporarily unavailable`}
            description={
              dataset.statusMessage ??
              "Property listings could not be loaded right now. Please try again shortly."
            }
          />
        ) : (
          <EmptyState
            icon={Building2}
            badge="Live Inventory Feed"
            title={emptyTitle}
            description={emptyDescription}
            metadata={getEmptyStateMeta(dataset.dbStatus)}
            actions={
              <Button asChild variant="outline" size="sm">
                <Link href={viewAllHref}>Open Search Results Page</Link>
              </Button>
            }
          />
        )}
      </div>
    </section>
  );
}

/**
 * SECTION 08: Discover by Requirement / Find Your Ideal Property (UI-10 Phase 16)
 * Compact architectural shortcut tiles linking directly to validated real search filters.
 */
export function FindIdealPropertySection({
  selectedCity,
}: {
  selectedCity?: string;
} = {}) {
  return (
    <section id="ideal-property-shortcuts" className="lsf-section-slate">
      <div className="container space-y-7">
        <SectionHeading
          eyebrow="Browse by Requirement"
          title="Find Your Ideal Property"
          description="Jump straight into structured property collections filtered by readiness, budget bracket, or ownership type."
        />

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {IDEAL_PROPERTY_SHORTCUTS.map((shortcut) => (
            <Link
              key={shortcut.id}
              href={appendCityParam(shortcut.href, selectedCity)}
              className="group relative flex items-start justify-between gap-4 overflow-hidden rounded-xl border border-border bg-surface p-4 shadow-subtle transition-all duration-fast ease-architectural hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-architectural focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:p-5"
            >
              <span
                aria-hidden="true"
                className="absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-accent/0 transition-colors duration-fast group-hover:bg-accent"
              />
              <div className="min-w-0 space-y-1.5">
                <Badge
                  variant="warm"
                  className="text-xs font-bold uppercase tracking-[0.08em]"
                >
                  {shortcut.filterSummary}
                </Badge>
                <h3 className="font-display text-[15px] font-bold text-foreground transition-colors duration-fast group-hover:text-accent">
                  {shortcut.title}
                </h3>
                <p className="line-clamp-2 text-xs leading-relaxed text-ink-slate">
                  {shortcut.description}
                </p>
              </div>
              <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-section text-muted-foreground transition-colors duration-fast group-hover:border-accent/30 group-hover:bg-accent-subtle group-hover:text-accent">
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

