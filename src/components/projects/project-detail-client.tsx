"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Building2,
  Download,
  ExternalLink,
  HelpCircle,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import {
  DeveloperCard,
  ProjectGridCard,
} from "@/components/discovery/project-and-developer-ui";
import {
  DiscoveryPropertyGrid,
  LocationExplorer,
} from "@/components/discovery/location-explorer";
import { ProjectConfigurationsSection, ProjectFloorPlansSection, ProjectTowersSection } from "@/components/projects/project-configurations-and-plans";
import { ProjectContactPanel } from "@/components/projects/project-contact-panel";
import { ProjectGalleryLightbox } from "@/components/projects/project-gallery-lightbox";
import {
  ProjectAmenitiesSection,
  ProjectConstructionSection,
  ProjectDocumentsSection,
  ProjectOverviewGrid,
  ProjectReraSection,
  ProjectSectionNav,
  type ProjectSectionLink,
} from "@/components/projects/project-trust-sections";
import { LocationDisplay } from "@/components/property/location-display";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatIndianPrice } from "@/lib/utils/format";
import { usePublicReadOnly } from "@/components/shared/public-read-only-context";
import type { PublicProjectDetailDto } from "@/modules/discovery/service";

function formatProjectPriceRange(
  min?: number | null,
  max?: number | null
): string {
  if (min && max && min > 0 && max > 0) {
    return `${formatIndianPrice(min).compactFormatted} – ${formatIndianPrice(max).compactFormatted}`;
  }
  if (min && min > 0) {
    return `From ${formatIndianPrice(min).compactFormatted}`;
  }
  return "Price on Request";
}

export function ProjectDetailClient({
  detail,
}: {
  detail: PublicProjectDetailDto;
}) {
  const publicReadOnly = usePublicReadOnly();
  const {
    project,
    developer,
    towers,
    units,
    gallery,
    floorPlans,
    videos,
    documents,
    amenities,
    linkedProperties,
    similarProjects,
    faqs,
    guides,
    crmSettings,
  } = detail;

  const [selectedConfigForEnquiry, setSelectedConfigForEnquiry] =
    React.useState<string | null>(null);

  const priceDisplay = formatProjectPriceRange(
    project.priceRangeMin,
    project.priceRangeMax
  );

  const hasConfigurations = units.length > 0 || linkedProperties.length > 0;
  const hasTowersBlock =
    towers.length > 0 || Boolean(project.totalTowers || project.totalUnits);

  const sectionLinks: ProjectSectionLink[] = React.useMemo(() => {
    const items: ProjectSectionLink[] = [{ id: "overview", label: "Overview" }];
    if (hasConfigurations) {
      items.push({ id: "configurations", label: "Configurations & Price" });
    }
    if (floorPlans.length > 0) {
      items.push({ id: "floor-plans", label: "Floor Plans" });
    }
    if (hasTowersBlock) {
      items.push({ id: "towers", label: "Towers" });
    }
    if (amenities.length > 0) {
      items.push({ id: "amenities", label: "Amenities" });
    }
    items.push({ id: "construction", label: "Construction Status" });
    items.push({ id: "rera", label: "RERA & Approvals" });
    if (documents.length > 0) {
      items.push({ id: "documents", label: "Documents" });
    }
    items.push({ id: "location", label: "Location" });
    items.push({ id: "developer", label: "Developer" });
    if (linkedProperties.length > 0) {
      items.push({ id: "project-units", label: `Available Units (${linkedProperties.length})` });
    }
    if (similarProjects.length > 0) {
      items.push({ id: "similar-projects", label: "Similar Projects" });
    }
    return items;
  }, [
    hasConfigurations,
    floorPlans.length,
    hasTowersBlock,
    amenities.length,
    documents.length,
    linkedProperties.length,
    similarProjects.length,
  ]);

  const handleSelectConfig = (configLabel: string) => {
    if (publicReadOnly) return;
    setSelectedConfigForEnquiry(configLabel);
    if (typeof window !== "undefined" && window.innerWidth >= 1024) {
      const target = document.getElementById("project-enquiry");
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* 1. Architectural Hero Header Strip */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6 lg:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {developer.profileHref ? (
                <Link
                  href={developer.profileHref}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-section px-3 py-1 text-xs font-semibold text-primary transition hover:border-accent/40 hover:text-accent"
                >
                  <Building2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>By {project.builderName}</span>
                </Link>
              ) : (
                <Badge variant="secondary" className="font-semibold">
                  By {project.builderName}
                </Badge>
              )}
              {project.isVerified ? (
                <Badge variant="success" className="gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Verified Development</span>
                </Badge>
              ) : null}
              <PropertyStatusBadge
                reraRegistrationNo={project.reraRegistrationNo}
                possessionStatus={project.possessionStatus}
              />
              {project.possessionStatus && project.reraRegistrationNo ? (
                <PropertyStatusBadge possessionStatus={project.possessionStatus} />
              ) : null}
            </div>

            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
              {project.name}
            </h1>

            <LocationDisplay location={project.location} showPincode />
          </div>

          <div className="flex shrink-0 flex-col gap-3 rounded-xl border border-border/80 bg-section/70 p-4 lg:min-w-[270px] lg:items-end lg:text-right">
            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Disclosed Project Price Range
              </span>
              <p className="mt-1 font-display text-2xl font-bold text-primary">
                {priceDisplay}
              </p>
              {project.bhkConfigs && project.bhkConfigs.length > 0 ? (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {project.bhkConfigs.map((b) => `${b} BHK`).join(" · ")}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {project.brochureUrl ? (
                <Button asChild variant="outline" size="sm" className="gap-1.5 bg-surface text-xs">
                  <a href={project.brochureUrl} target="_blank" rel="noopener noreferrer">
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Brochure</span>
                  </a>
                </Button>
              ) : null}
              {publicReadOnly ? (
                <Button type="button" variant="outline" size="sm" disabled className="gap-1.5 text-xs font-semibold">
                  <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Locked for launch</span>
                </Button>
              ) : (
                <Button asChild variant="accent" size="sm" className="gap-1.5 text-xs font-semibold">
                  <a href="#project-enquiry">
                    <span>Request Details</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Immersive Architectural Hero Gallery & Lightbox */}
      <ProjectGalleryLightbox
        projectName={project.name}
        images={gallery}
        videos={videos}
        badges={
          <>
            {project.isFeatured ? (
              <Badge className="bg-primary/95 text-[11px] font-semibold text-white">
                Featured Project
              </Badge>
            ) : null}
          </>
        }
      />

      {/* 3. Sticky Section Navigation */}
      <ProjectSectionNav sections={sectionLinks} />

      {/* 4. Two-Column Asymmetric Layout: Main Content (8 cols) + Sticky Contact Panel (4 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Overview & Key Specifications */}
          <section id="overview" className="scroll-mt-32">
            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader className="border-b border-border/70 pb-4">
                <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
                  About {project.name}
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
                  <div className="border-t border-border/70 pt-4">
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      Project Summary
                    </h3>
                    <p className="max-w-[68ch] whitespace-pre-line text-sm leading-[1.7] text-slate-700 sm:text-[15px]">
                      {project.description}
                    </p>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </section>

          {/* Configurations & Transparent Pricing */}
          <ProjectConfigurationsSection
            projectName={project.name}
            units={units}
            linkedProperties={linkedProperties}
            onSelectConfigurationForEnquiry={handleSelectConfig}
          />

          {/* Interactive Floor Plans (rendered only when real floor plan assets exist) */}
          <ProjectFloorPlansSection
            projectName={project.name}
            floorPlans={floorPlans}
          />

          {/* Towers & Blocks */}
          <ProjectTowersSection
            projectName={project.name}
            towers={towers}
            totalTowers={project.totalTowers}
            totalUnits={project.totalUnits}
          />

          {/* Amenities (rendered only when real amenities are documented) */}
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

          {/* RERA & Regulatory Information */}
          <ProjectReraSection
            projectName={project.name}
            reraRegistrationNo={project.reraRegistrationNo}
            stateName={project.location.state}
            developerReraNo={developer.reraRegistrationNo}
          />

          {/* Project Documents & Brochures (rendered only when genuine documents exist) */}
          <ProjectDocumentsSection documents={documents} />

          {/* Privacy-Safe Location & Connectivity Explorer */}
          <div id="location" className="scroll-mt-32">
            <LocationExplorer
              title={`${project.name} Location & Neighbourhood`}
              cityName={project.location.city}
              localityName={project.location.locality}
              stateName={project.location.state}
              pincode={project.location.pincode}
              latitude={project.location.latitude}
              longitude={project.location.longitude}
              searchHref={`/search?intent=buy&city=${encodeURIComponent(project.location.city)}&locality=${encodeURIComponent(project.location.locality)}`}
            />
          </div>

          {/* Developer Summary Section */}
          <section id="developer" className="scroll-mt-32 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
                  About the Developer
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Verified developer profile — strictly public published portfolio information.
                </p>
              </div>
              {developer.websiteUrl ? (
                <Button asChild size="sm" variant="outline" className="gap-1.5 text-xs">
                  <a href={developer.websiteUrl} target="_blank" rel="noopener noreferrer">
                    <span>Developer Website</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </Button>
              ) : null}
            </div>

            <DeveloperCard developer={developer} />

            {developer.otherProjects.length > 0 ? (
              <div className="space-y-3 pt-2">
                <h3 className="font-display text-base font-bold text-foreground">
                  Other Published Projects by {developer.name}
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {developer.otherProjects.map((other) => (
                    <ProjectGridCard key={other.id} project={other} />
                  ))}
                </div>
              </div>
            ) : null}
          </section>
        </div>

        {/* Sticky Desktop Contact Panel + Mobile Sticky Bar */}
        <aside className="lg:col-span-4">
          <ProjectContactPanel
            projectId={project.id}
            projectName={project.name}
            builderName={project.builderName}
            localityCity={`${project.location.locality}, ${project.location.city}`}
            priceDisplay={priceDisplay}
            selectedConfiguration={selectedConfigForEnquiry}
            hasBrochure={Boolean(project.brochureUrl)}
            brochureUrl={project.brochureUrl}
            consentTextBody={crmSettings.consentTextBody}
          />
        </aside>
      </div>

      {/* 5. Linked Active Properties in this Project */}
      {linkedProperties.length > 0 ? (
        <section id="project-units" className="scroll-mt-32 space-y-5 pt-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Published Units &amp; Properties in {project.name}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Inspect full specifications, floor details, pricing breakdown, and submit
                unit-specific enquiries on active listings.
              </p>
            </div>
            <Badge variant="outline" className="text-xs font-semibold">
              {linkedProperties.length}{" "}
              {linkedProperties.length === 1 ? "Active Unit" : "Active Units"}
            </Badge>
          </div>
          <DiscoveryPropertyGrid items={linkedProperties} />
        </section>
      ) : null}

      {/* 6. Similar Published Projects in Same City */}
      {similarProjects.length > 0 ? (
        <section id="similar-projects" className="scroll-mt-32 space-y-4 pt-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold tracking-tight text-foreground">
                Similar Published Projects in {project.location.city}
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Explore other active residential developments from verified developers.
              </p>
            </div>
            <Link
              href={`/projects?city=${encodeURIComponent(project.location.city)}`}
              className="text-xs font-semibold text-accent hover:underline"
            >
              View All in {project.location.city} →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {similarProjects.map((sim) => (
              <ProjectGridCard key={sim.id} project={sim} />
            ))}
          </div>
        </section>
      ) : null}

      {/* 7. Contextual Buyer FAQs & RERA Guides */}
      {faqs.length > 0 ? (
        <section aria-labelledby="project-faq-heading" className="space-y-4 pt-4">
          <h2
            id="project-faq-heading"
            className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
          >
            <HelpCircle className="h-5 w-5 text-accent" aria-hidden="true" />
            <span>Homebuyer &amp; Project Guidance</span>
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {faqs.slice(0, 4).map((faq) => (
              <Card key={faq.id} className="border-border bg-surface shadow-subtle">
                <CardContent className="space-y-1.5 p-4">
                  <h3 className="font-display text-sm font-bold text-foreground">
                    {faq.question}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {faq.answer}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {guides.length > 0 ? (
        <section aria-labelledby="project-detail-guides-heading" className="space-y-4 pt-2">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="project-detail-guides-heading"
              className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground"
            >
              <BookOpen className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>Related Buying &amp; RERA Guides</span>
            </h2>
            <Link href="/guides" className="text-xs font-semibold text-accent hover:underline">
              All Guides →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {guides.map((guide) => (
              <Card key={guide.id} className="border-border bg-surface shadow-subtle">
                <CardContent className="p-4">
                  <h3 className="font-display text-sm font-bold text-foreground">
                    <Link
                      href={`/guides/${encodeURIComponent(guide.slug)}`}
                      className="hover:text-accent"
                    >
                      {guide.title}
                    </Link>
                  </h3>
                  {guide.excerpt ? (
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {guide.excerpt}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
