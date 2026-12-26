"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  ExternalLink,
  FileText,
  Globe,
  MapPin,
  Share2,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LocationDisplay } from "@/components/property/location-display";
import { PropertyCard } from "@/components/property/property-card";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { PropertyEMICalculator } from "@/components/property/detail/property-emi-calculator";
import { ProjectListCard } from "@/components/discovery/project-and-developer-ui";
import { ProjectGalleryLightbox } from "@/components/projects/project-gallery-lightbox";
import {
  ProjectConfigurationsSection,
  ProjectFloorPlansSection,
  ProjectTowersSection,
} from "@/components/projects/project-configurations-and-plans";
import {
  ProjectAmenitiesSection,
  ProjectConstructionSection,
  ProjectDocumentsSection,
  ProjectOverviewGrid,
  ProjectReraSection,
  ProjectSectionNav,
  type ProjectSectionLink,
} from "@/components/projects/project-trust-sections";
import {
  ProjectContactPanel,
  type ProjectContactTab,
} from "@/components/projects/project-contact-panel";
import { startNavigationProgress } from "@/components/loading/navigation-progress";
import { formatIndianPrice } from "@/lib/utils/format";
import { AreaMap } from "@/components/maps/property-detail-map";
import { localityHref } from "@/lib/home/homepage-inventory";
import { resolvePlaceCentre } from "@/lib/maps/place-centre";
import type { PublicProjectDetailDto } from "@/modules/discovery/service";

function formatProjectPriceRange(
  min?: number | null,
  max?: number | null
): string {
  if (min && max) {
    return `${formatIndianPrice(min).compactFormatted} – ${formatIndianPrice(max).compactFormatted}`;
  }
  if (min) {
    return `From ${formatIndianPrice(min).compactFormatted}`;
  }
  return "Price on Request";
}

function getPreferredEmiPrice(detail: PublicProjectDetailDto): number | null {
  if (detail.project.priceRangeMin && detail.project.priceRangeMin > 0) {
    return detail.project.priceRangeMin;
  }
  const unitPrices = detail.units
    .map((u) => u.basePrice)
    .filter((p): p is number => typeof p === "number" && p > 0);
  if (unitPrices.length > 0) return Math.min(...unitPrices);
  const propPrices = detail.linkedProperties
    .map((p) => p.price)
    .filter((p) => typeof p === "number" && p > 0);
  if (propPrices.length > 0) return Math.min(...propPrices);
  return null;
}

/**
 * Interactive Client Orchestrator for `/projects/[slug]` (Property25 Phase 21)
 * - Coordinates Identity Header + Share + Media Gallery + Section Nav + Configurations +
 *   Floor Plans + Inline Home Loan EMI Estimator + Towers + Amenities + Construction +
 *   RERA + Documents + Location + Developer Card + Sticky Conversion Panel.
 */
export function ProjectDetailClient({
  detail,
}: {
  detail: PublicProjectDetailDto;
}) {
  const {
    project,
    developer,
    gallery,
    videos,
    floorPlans,
    towers,
    units,
    amenities,
    documents,
    linkedProperties,
    similarProjects,
  } = detail;

  const [contactTrigger, setContactTrigger] = React.useState<{
    tab: ProjectContactTab;
    config: string | null;
    signal: number;
  }>({ tab: "enquiry", config: null, signal: 0 });
  const [shareCopied, setShareCopied] = React.useState(false);

  const baseEmiPrice = React.useMemo(() => getPreferredEmiPrice(detail), [detail]);
  const [emiTargetPrice, setEmiTargetPrice] = React.useState<number | null>(
    baseEmiPrice
  );

  React.useEffect(() => {
    setEmiTargetPrice(baseEmiPrice);
  }, [baseEmiPrice]);

  const priceDisplay = formatProjectPriceRange(
    project.priceRangeMin,
    project.priceRangeMax
  );
  const localityCity = `${project.location.locality}, ${project.location.city}`;
  const brochureDoc = documents.find((d) => d.typeLabel === "Project Brochure") ?? documents[0];

  const areaCentre = resolvePlaceCentre(project.location);

  const triggerContact = (tab: ProjectContactTab, config: string | null = null) => {
    setContactTrigger((prev) => ({ tab, config, signal: prev.signal + 1 }));
  };

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}/projects/${encodeURIComponent(project.slug)}`;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setShareCopied(true);
        setTimeout(() => setShareCopied(false), 2200);
      }
    } catch {
      // Clipboard unavailable in restricted browser context
    }
  };

  // Build section nav dynamically strictly from sections that have real data
  const navSections: ProjectSectionLink[] = React.useMemo(() => {
    const list: ProjectSectionLink[] = [{ id: "overview", label: "Overview" }];
    list.push({ id: "configurations", label: "Configurations" });
    if (floorPlans.length > 0) list.push({ id: "floor-plans", label: "Floor Plans" });
    if (emiTargetPrice && emiTargetPrice > 0) {
      list.push({ id: "emi-calculator", label: "EMI Estimate" });
    }
    if (towers.length > 0 || project.totalTowers || project.totalUnits || project.totalAreaAcres) {
      list.push({ id: "towers", label: "Towers" });
    }
    if (amenities.length > 0) list.push({ id: "amenities", label: "Amenities" });
    list.push({ id: "construction", label: "Construction" });
    list.push({ id: "rera", label: "RERA" });
    if (documents.length > 0) list.push({ id: "documents", label: "Documents" });
    list.push({ id: "location", label: "Location" });
    if (developer) list.push({ id: "developer", label: "Developer" });
    if (linkedProperties.length > 0) list.push({ id: "units", label: "Active Listings" });
    return list;
  }, [
    floorPlans.length,
    emiTargetPrice,
    towers.length,
    project.totalTowers,
    project.totalUnits,
    project.totalAreaAcres,
    amenities.length,
    documents.length,
    developer,
    linkedProperties.length,
  ]);

  const bhkSummary =
    project.bhkConfigs && project.bhkConfigs.length > 0
      ? project.bhkConfigs.map((b) => `${b} BHK`).join(", ")
      : null;

  return (
    <div className="space-y-6 pb-24 lg:pb-0">
      {/* 1. Architectural Project Identity Header */}
      <section className="rounded-xl border border-border bg-surface p-5 shadow-card sm:p-7">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {developer ? (
                <Link
                  href={`/developers/${encodeURIComponent(developer.slug)}`}
                  onClick={() => startNavigationProgress()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-warm/70 px-3 py-1 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                >
                  <Building2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  <span>By {developer.name}</span>
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-warm/70 px-3 py-1 text-xs font-semibold text-foreground">
                  <Building2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  <span>By {project.builderName}</span>
                </span>
              )}

              <PropertyStatusBadge
                reraRegistrationNo={project.reraRegistrationNo}
                possessionStatus={project.possessionStatus}
              />

              {project.isVerified ? (
                <Badge variant="success" className="gap-1 text-xs">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  <span>Verified Project</span>
                </Badge>
              ) : null}
            </div>

            <h1 className="font-display text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl lg:text-4xl">
              {project.name}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
              <LocationDisplay location={project.location} />
              {bhkSummary ? (
                <span className="text-xs font-semibold text-foreground">
                  {bhkSummary} Residences
                </span>
              ) : null}
            </div>
          </div>

          {/* Right Price Range & Quick Actions */}
          <div className="flex shrink-0 flex-col gap-3 rounded-xl border border-border bg-warm/50 p-4 sm:min-w-[290px] lg:items-end lg:text-right">
            <div>
              <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Price Range
              </span>
              <p className="mt-0.5 font-display text-2xl font-bold text-foreground sm:text-3xl tabular-nums">
                {priceDisplay}
              </p>
              {project.reraRegistrationNo ? (
                <p className="mt-1 font-mono text-xs text-slate-blue-700">
                  RERA: {project.reraRegistrationNo}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => triggerContact("enquiry")}
                className="h-9 rounded-[10px] px-4 font-semibold"
              >
                Enquire Now
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => triggerContact("visit")}
                className="h-9 gap-1.5 rounded-[10px] border-border bg-surface text-xs font-semibold text-foreground"
              >
                <Calendar className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Request visit</span>
              </Button>
              {brochureDoc ? <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => triggerContact("brochure")}
                className="h-9 gap-1.5 rounded-[10px] border-border bg-surface text-xs font-semibold text-foreground"
              >
                <FileText className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Brochure</span>
              </Button> : null}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleShare}
                aria-label={shareCopied ? "Project link copied" : "Share project link"}
                className="h-9 gap-1.5 rounded-[10px] border-border bg-surface text-xs font-semibold text-foreground"
              >
                {shareCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                    <span className="sr-only sm:not-sr-only">Share</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Architectural Photo & Rendering Gallery + Accessible Radix Lightbox */}
      <ProjectGalleryLightbox
        projectName={project.name}
        images={gallery}
        videos={videos}
        badges={
          project.isFeatured ? (
            <Badge className="border-0 bg-primary text-xs font-semibold text-white">
              Featured Development
            </Badge>
          ) : undefined
        }
      />

      {/* 3. Sticky Section Navigation */}
      <ProjectSectionNav sections={navSections} />

      {/* 4. Two-Column Desktop Architecture: Content Rail (8 cols) + Sticky Conversion Desk (4 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Overview & About */}
          <section id="overview" className="scroll-mt-32">
            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader className="border-b border-border/70 pb-4">
                <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
                  Project Overview &amp; Key Specifications
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5 p-5 sm:p-6">
                <ProjectOverviewGrid
                  possessionStatus={project.possessionStatus}
                  totalTowers={project.totalTowers}
                  totalUnits={project.totalUnits}
                  totalAreaAcres={project.totalAreaAcres}
                  launchDate={project.launchDate}
                  possessionDate={project.possessionDate}
                  bhkConfigs={project.bhkConfigs}
                  updatedAt={project.updatedAt}
                />

                {project.description ? (
                  <div className="space-y-2 border-t border-border/70 pt-5">
                    <h3 className="font-display text-base font-bold text-foreground">
                      About {project.name}
                    </h3>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/85">
                      {project.description}
                    </p>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </section>

          {/* Configurations, Pricing & Unit Matrix */}
          <ProjectConfigurationsSection
            projectName={project.name}
            units={units}
            linkedProperties={linkedProperties}
            onSelectConfigurationForEnquiry={(configLabel) =>
              triggerContact("enquiry", configLabel)
            }
            onSelectConfigurationPrice={(priceInr) => {
              if (priceInr && priceInr > 0) {
                setEmiTargetPrice(priceInr);
              }
            }}
          />

          {/* Floor Plans & Master Layouts */}
          <ProjectFloorPlansSection
            projectName={project.name}
            floorPlans={floorPlans}
          />

          {/* Interactive Home Loan EMI Estimate (only when genuine starting price exists) */}
          {emiTargetPrice && emiTargetPrice > 0 ? (
            <section id="emi-calculator" className="scroll-mt-32">
              <PropertyEMICalculator
                propertyPrice={emiTargetPrice}
                fullCalculatorHref={`/home-loans?price=${Math.round(emiTargetPrice)}`}
              />
            </section>
          ) : null}

          {/* Towers & Development Scale */}
          <ProjectTowersSection
            projectName={project.name}
            towers={towers}
            totalTowers={project.totalTowers}
            totalUnits={project.totalUnits}
            totalAreaAcres={project.totalAreaAcres}
          />

          {/* Amenities */}
          <ProjectAmenitiesSection
            projectName={project.name}
            amenities={amenities}
          />

          {/* Construction Status & Timeline */}
          <ProjectConstructionSection
            projectName={project.name}
            possessionStatus={project.possessionStatus}
            launchDate={project.launchDate}
            possessionDate={project.possessionDate}
            updatedAt={project.updatedAt}
          />

          {/* RERA & Regulatory Transparency */}
          <ProjectReraSection
            projectName={project.name}
            reraRegistrationNo={project.reraRegistrationNo}
            stateName={project.location.state}
            developerReraNo={developer?.reraRegistrationNo}
          />

          {/* Official Project Documents & Brochures */}
          <ProjectDocumentsSection documents={documents} />

          {/* Location & Locality Discovery */}
          <section id="location" className="scroll-mt-32">
            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader className="border-b border-border/70 pb-4">
                <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
                  Location &amp; Locality Context
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-5 sm:p-6">
                <div className="flex flex-col justify-between gap-4 rounded-xl border border-border/80 bg-warm/45 p-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <p className="flex items-center gap-1.5 font-display text-base font-bold text-foreground">
                      <MapPin className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                      <span>
                        {project.location.locality}, {project.location.city}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {[
                        project.location.subLocality,
                        project.location.state,
                        project.location.pincode
                          ? `PIN ${project.location.pincode}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="rounded-[8px] border-border bg-surface text-xs font-semibold text-foreground"
                    >
                      <Link
                        href={`/cities/${encodeURIComponent(project.location.city.toLowerCase().replace(/\s+/g, "-"))}`}
                        onClick={() => startNavigationProgress()}
                      >
                        Explore {project.location.city}
                      </Link>
                    </Button>
                    <Button
                      asChild
                      variant="primary"
                      size="sm"
                      className="gap-1 rounded-[8px] text-xs font-semibold"
                    >
                      <Link
                        href={localityHref(project.location)}
                        onClick={() => startNavigationProgress()}
                      >
                        <span>Properties in {project.location.locality}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </div>
                {areaCentre ? (
                  <AreaMap
                    centre={areaCentre}
                    note={`Centre of ${areaCentre.label}. Ask the developer for the exact site.`}
                  />
                ) : null}
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Check access roads, water and power at the site before you book.
                </p>
              </CardContent>
            </Card>
          </section>

          {/* Developer Summary Card */}
          {developer ? (
            <section id="developer" className="scroll-mt-32">
              <Card className="border-border bg-surface shadow-subtle">
                <CardHeader className="border-b border-border/70 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
                      About the Developer
                    </CardTitle>
                    <Badge variant="success" className="gap-1 text-xs">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      <span>Verified Developer</span>
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-3.5">
                      {developer.logoUrl ? (
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-border bg-warm/40">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={developer.logoUrl}
                            alt={developer.name}
                            className="h-full w-full object-contain p-1.5"
                          />
                        </div>
                      ) : (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-border bg-warm font-display text-xl font-bold text-foreground">
                          {developer.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="space-y-1">
                        <h3 className="font-display text-lg font-bold text-foreground">
                          <Link
                            href={`/developers/${encodeURIComponent(developer.slug)}`}
                            onClick={() => startNavigationProgress()}
                            className="transition-colors hover:text-primary"
                          >
                            {developer.name}
                          </Link>
                        </h3>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {[
                            developer.headquartersCity
                              ? `Operating Base: ${developer.headquartersCity}`
                              : null,
                            developer.establishedYear
                              ? `Est. ${developer.establishedYear}`
                              : null,
                            `${developer.publishedProjectCount} Published ${developer.publishedProjectCount === 1 ? "Project" : "Projects"}`,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        {developer.reraRegistrationNo ? (
                          <p className="font-mono text-xs text-slate-blue-700">
                            Developer RERA: {developer.reraRegistrationNo}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {developer.websiteUrl ? (
                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className="gap-1 rounded-[8px] border-border text-xs text-foreground"
                        >
                          <a
                            href={developer.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Globe className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                            <span>Website</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        </Button>
                      ) : null}
                      <Button
                        asChild
                        variant="primary"
                        size="sm"
                        className="gap-1 rounded-[8px] text-xs font-semibold"
                      >
                        <Link
                          href={`/developers/${encodeURIComponent(developer.slug)}`}
                          onClick={() => startNavigationProgress()}
                        >
                          <span>View Developer Profile</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </Button>
                    </div>
                  </div>

                  {developer.description ? (
                    <p className="text-sm leading-relaxed text-foreground/85">
                      {developer.description}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            </section>
          ) : null}

          {/* Published Property Listings Inside This Project */}
          {linkedProperties.length > 0 ? (
            <section id="units" className="scroll-mt-32 space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-bold tracking-tight text-foreground tabular-nums">
                    Published Units in {project.name} ({linkedProperties.length})
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Property listings currently open for sale or rent within this development.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {linkedProperties.map((property) => (
                  <PropertyCard key={property.id} property={property} />
                ))}
              </div>
            </section>
          ) : null}
        </div>

        {/* Sticky Conversion Desk */}
        <aside className="lg:col-span-4">
          <ProjectContactPanel
            projectId={project.id}
            projectName={project.name}
            builderName={developer?.name ?? project.builderName}
            builderSlug={developer?.slug ?? project.builderSlug}
            localityCity={localityCity}
            priceDisplay={priceDisplay}
            reraRegistrationNo={project.reraRegistrationNo}
            brochureUrl={brochureDoc?.url ?? null}
            externalActiveTab={contactTrigger.tab}
            externalSelectedConfig={contactTrigger.config}
            externalOpenSignal={contactTrigger.signal}
          />
        </aside>
      </div>

      {/* Related Published Projects in Same City */}
      {similarProjects.length > 0 ? (
        <section
          aria-labelledby="related-projects-heading"
          className="space-y-4 border-t border-border/80 pt-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2
                id="related-projects-heading"
                className="font-display text-xl font-bold tracking-tight text-foreground"
              >
                More Published Projects in {project.location.city}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Other projects published in {project.location.city}.
              </p>
            </div>
            <Link
              href={`/projects?city=${encodeURIComponent(project.location.city)}`}
              onClick={() => startNavigationProgress()}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>All Projects in {project.location.city}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="space-y-4">
            {similarProjects.map((rel) => (
              <ProjectListCard key={rel.id} project={rel} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
