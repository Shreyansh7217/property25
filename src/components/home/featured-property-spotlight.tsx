import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Building2, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { Container } from "@/components/layout/primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import { LocationDisplay } from "@/components/property/location-display";
import { PriceDisplay } from "@/components/property/price-display";
import { PropertySpecifications } from "@/components/property/property-specifications";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { resolveCardClassificationLabel } from "@/lib/property/card-specs";
import type { PropertySummary } from "@/types";

export interface FeaturedPropertySpotlightProps {
  property: PropertySummary | null | undefined;
  eyebrow?: string;
  sectionLabel?: string;
  surface?: "white" | "warm";
}

const LISTER_TYPE_LABELS: Record<PropertySummary["listerType"], string> = {
  OWNER: "Direct Owner",
  BROKER: "Channel Partner",
  BUILDER: "Builder Direct",
};

/**
 * Editorial Property Spotlight (Phase 08)
 * - Highlights ONE genuine published featured property in a wide 12-column architectural split.
 * - Never fabricates properties, verification statuses, RERA numbers, or popularity counts.
 * - Returns null cleanly when no published featured listing is available.
 */
export function FeaturedPropertySpotlight({
  property,
  eyebrow = "Editorial Spotlight",
  sectionLabel = "Curated Featured Residence",
  surface = "warm",
}: FeaturedPropertySpotlightProps) {
  if (!property) return null;

  const detailHref = `/property/${property.slug}`;
  const primaryMedia =
    property.media.find((m) => m.isPrimary) ?? property.media[0] ?? null;
  const { purposeLabel, typeLabel } = resolveCardClassificationLabel(property);

  return (
    <section
      id="property-spotlight"
      aria-label={sectionLabel}
      className={surface === "white" ? "lsf-section-white" : "lsf-section-warm"}
    >
      <Container width="standard">
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-architectural">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left: Large Clickable Architectural Photography Canvas */}
            <Link
              href={detailHref}
              aria-label={`View featured listing ${property.title}`}
              className="group relative block aspect-[16/10] w-full overflow-hidden bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring lg:col-span-7 lg:aspect-auto lg:min-h-[440px]"
            >
              <MarketplaceImage
                src={primaryMedia?.url}
                alt={primaryMedia?.altText || property.title}
                fallbackVariant="property"
                fallbackLabel="Architectural photography pending upload"
                aspectClassName="h-full w-full"
                sizes="(max-width: 1024px) 100vw, 58vw"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-foreground/65 via-foreground/20 to-transparent"
              />

              {/* Restrained Truth-Driven Overlay Signals (Max 2) */}
              <div className="pointer-events-none absolute left-4 top-4 z-10 flex flex-wrap items-center gap-1.5">
                {property.isFeatured ? (
                  <Badge className="bg-primary text-[10px] font-semibold tracking-wide text-primary-foreground shadow-subtle">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>Featured Listing</span>
                  </Badge>
                ) : null}
                {property.reraRegistrationNo ? (
                  <Badge
                    variant="success"
                    className="bg-surface/95 shadow-subtle backdrop-blur-sm"
                  >
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    <span>RERA Registered</span>
                  </Badge>
                ) : property.isVerified ? (
                  <Badge
                    variant="secondary"
                    className="border-slate-blue-200 bg-surface/95 text-slate-blue-800 shadow-subtle backdrop-blur-sm"
                  >
                    <ShieldCheck className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
                    <span>Verified Listing</span>
                  </Badge>
                ) : null}
              </div>

              {primaryMedia?.caption ? (
                <span className="pointer-events-none absolute bottom-3.5 left-4 right-4 z-10 truncate text-xs font-medium text-white/95">
                  {primaryMedia.caption}
                </span>
              ) : null}
            </Link>

            {/* Right: Architectural Specification & Conversion Panel */}
            <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5 lg:p-9">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="lsf-eyebrow-rule">{eyebrow}</span>
                  <PropertyStatusBadge possessionStatus={property.possessionStatus} />
                </div>

                <div className="space-y-2">
                  <span className="inline-flex items-center rounded-md border border-border/80 bg-secondary-subtle px-2.5 py-0.5 text-[11px] font-semibold text-slate-blue-700">
                    {purposeLabel} · {typeLabel}
                  </span>
                  <h2 className="font-display text-2xl font-extrabold leading-[1.18] tracking-[-0.022em] text-foreground sm:text-[26px]">
                    <Link
                      href={detailHref}
                      className="transition-colors duration-fast hover:text-primary focus-visible:outline-none focus-visible:underline"
                    >
                      {property.title}
                    </Link>
                  </h2>
                </div>

                <div className="space-y-1.5">
                  <LocationDisplay location={property.location} showPincode />
                  {property.projectName ? (
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-blue-700">
                      <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{property.projectName}</span>
                    </p>
                  ) : null}
                </div>

                <div className="rounded-xl border border-border/80 bg-warm/70 p-4">
                  <PriceDisplay
                    amountInr={property.price}
                    transactionType={property.transactionType}
                    pricePerSqft={property.pricePerSqft}
                    maintenanceMonthly={property.maintenanceMonthly}
                    isNegotiable={property.isPriceNegotiable}
                    size="lg"
                  />
                </div>

                <PropertySpecifications
                  transactionType={property.transactionType}
                  category={property.category}
                  propertyType={property.propertyType}
                  bedrooms={property.bedrooms}
                  bathrooms={property.bathrooms}
                  carpetAreaSqft={property.carpetAreaSqft}
                  builtUpAreaSqft={property.builtUpAreaSqft}
                  superBuiltUpAreaSqft={property.superBuiltUpAreaSqft}
                  plotAreaSqft={property.plotAreaSqft}
                  furnishingStatus={property.furnishingStatus}
                  floorNumber={property.floorNumber}
                  totalFloors={property.totalFloors}
                  facing={property.facing}
                  propertyAgeYears={property.propertyAgeYears}
                  coveredParkingCount={property.coveredParkingCount}
                  openParkingCount={property.openParkingCount}
                  publicSpecs={property.publicSpecs}
                  layout="list"
                />
              </div>

              <div className="mt-6 flex flex-col gap-3 border-t border-border/80 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {property.listerName}
                  </p>
                  <p className="text-[11px] font-medium text-slate-blue-700">
                    {LISTER_TYPE_LABELS[property.listerType]}
                  </p>
                </div>

                <Button asChild variant="primary" size="default" className="shrink-0 gap-1.5">
                  <Link href={detailHref}>
                    <span>View Property</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
