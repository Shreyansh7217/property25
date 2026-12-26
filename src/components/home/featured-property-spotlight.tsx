import * as React from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Container } from "@/components/layout/primitives";
import { Button } from "@/components/ui/button";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import { LocationDisplay } from "@/components/property/location-display";
import { PriceDisplay } from "@/components/property/price-display";
import { PropertySpecifications } from "@/components/property/property-specifications";
import { POSSESSION_OPTIONS } from "@/lib/constants/marketplace";
import { resolveCardClassificationLabel } from "@/lib/property/card-specs";
import { cn } from "@/lib/utils/cn";
import { isStockImage } from "@/lib/home/homepage-inventory";
import type { PropertySummary } from "@/types";
import { resolveRateBasisLabel } from "@/lib/property/rate-basis";

export interface FeaturedPropertySpotlightProps {
  property: PropertySummary | null | undefined;
  eyebrow?: string;
  sectionLabel?: string;
  surface?: "white" | "warm";
}

const LISTER_TYPE_LABELS: Record<PropertySummary["listerType"], string> = {
  OWNER: "owner",
  BROKER: "broker",
  BUILDER: "builder",
};

/** What the listing service calls a lister whose own name is not public. */
const LISTER_NAMES: Record<PropertySummary["listerType"], string> = {
  OWNER: "Property Owner",
  BROKER: "Real Estate Professional",
  BUILDER: "Property Builder",
};

const POSSESSION_LABELS: Record<string, string> = Object.fromEntries(
  POSSESSION_OPTIONS.map((item) => [item.value, item.label]),
);

/**
 * One genuine featured listing, shown large. The photograph is cut on the same slope as the hero
 * and the details sit on a panel that overlaps it. Renders nothing without a featured listing.
 */
export function FeaturedPropertySpotlight({
  property,
  eyebrow = "In the spotlight",
  sectionLabel = "Featured property",
  surface = "white",
}: FeaturedPropertySpotlightProps) {
  if (!property) return null;

  const detailHref = `/property/${property.slug}`;
  const media = property.media.find((m) => m.isPrimary) ?? property.media[0] ?? null;
  const { purposeLabel, typeLabel } = resolveCardClassificationLabel(property);

  return (
    <section
      id="property-spotlight"
      aria-label={sectionLabel}
      className={cn("border-b-0", surface === "white" ? "lsf-section-white" : "lsf-section-warm")}
    >
      <Container width="standard">
        <div className="group relative lg:grid lg:grid-cols-12">
          <div className="relative aspect-[4/3] sm:aspect-[16/9] lg:col-span-8 lg:col-start-1 lg:row-start-1 lg:aspect-auto lg:min-h-[34rem]">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-primary [clip-path:polygon(0_0,calc(100%_-_84px)_0,100%_52px,100%_100%,0_100%)] lg:[clip-path:polygon(0_0,calc(100%_-_252px)_0,100%_160px,100%_100%,0_100%)]"
            />
            <div className="absolute inset-0 [clip-path:polygon(0_0,calc(100%_-_97px)_0,100%_60px,100%_100%,0_100%)] lg:[clip-path:polygon(0_0,calc(100%_-_274px)_0,100%_174px,100%_100%,0_100%)]">
              <MarketplaceImage
                src={media?.url}
                alt={media?.altText || property.title}
                fallbackVariant="property"
                fallbackLabel="No photo uploaded yet"
                aspectClassName="h-full"
                sizes="(max-width: 1024px) 100vw, 860px"
              />
              {isStockImage(media?.url) ? (
                <p className="absolute left-3 top-3 rounded bg-slate-blue-950/80 px-2 py-0.5 text-xs text-white">
                  Representative image
                </p>
              ) : null}
            </div>
          </div>

          <div className="relative z-10 mx-3 -mt-14 rounded-xl border border-border bg-surface p-5 shadow-architectural sm:mx-8 sm:p-7 lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:mx-0 lg:mb-8 lg:mt-52 lg:self-end">
            <p className="text-sm font-medium text-slate-blue-700">{eyebrow}</p>
            <h2 className="mt-1 text-balance font-display text-xl font-bold leading-tight text-foreground sm:text-2xl">
              <Link
                href={detailHref}
                className="underline-offset-4 hover:text-primary hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {property.title}
              </Link>
            </h2>
            <LocationDisplay location={property.location} className="mt-2" />

            <div className="mt-5">
              <PriceDisplay
                amountInr={property.price}
                transactionType={property.transactionType}
                pricePerSqft={property.pricePerSqft}
                areaBasisLabel={resolveRateBasisLabel(property)}
                maintenanceMonthly={property.maintenanceMonthly}
                isNegotiable={property.isPriceNegotiable}
                size="lg"
              />
            </div>

            <div className="mt-5 border-t border-border pt-4">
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

            <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-slate">
              <span>{`${purposeLabel}, ${typeLabel.toLowerCase()}`}</span>
              {property.possessionStatus ? <span>{POSSESSION_LABELS[property.possessionStatus]}</span> : null}
              {property.reraRegistrationNo ? <span className="break-all">{`RERA ${property.reraRegistrationNo}`}</span> : null}
              {property.isVerified ? (
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="size-4 text-slate-blue-700" aria-hidden="true" />
                  Verified listing
                </span>
              ) : null}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="min-w-0 text-sm text-muted-foreground">
                {`Listed by ${property.listerName === LISTER_NAMES[property.listerType] ? "the " + LISTER_TYPE_LABELS[property.listerType] : `${property.listerName}, ${LISTER_TYPE_LABELS[property.listerType]}`}`}
              </p>
              <Button asChild variant="primary" size="default">
                <Link href={detailHref}>View property</Link>
              </Button>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
