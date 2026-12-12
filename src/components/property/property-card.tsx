"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  Calendar,
  Check,
  Eye,
  Heart,
  LockKeyhole,
  MessageSquare,
  Share2,
} from "lucide-react";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PriceDisplay } from "./price-display";
import { LocationDisplay } from "./location-display";
import { PropertySpecifications } from "./property-specifications";
import { PropertyStatusBadge } from "./property-status-badge";
import { PropertyImageGallery } from "./property-image-gallery";
import { ComparePropertyAction } from "@/components/search/property-compare";
import {
  formatCardListingDate,
  resolveCardClassificationLabel,
  resolveCardSpecifications,
} from "@/lib/property/card-specs";
import type { PropertySummary } from "@/types";
import { cn } from "@/lib/utils/cn";
import { usePublicReadOnly } from "@/components/shared/public-read-only-context";

export interface PropertyCardProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "property"> {
  property: PropertySummary;
  variant?: "grid" | "list" | "featured" | "compact";
  isSaved?: boolean;
  isCompared?: boolean;
  compareDisabled?: boolean;
  onSelectProperty?: (property: PropertySummary) => void;
  onContactAdvertiser?: (property: PropertySummary) => void;
  onToggleSave?: (propertyId: string, saved: boolean) => void | Promise<void>;
  onToggleCompare?: (property: PropertySummary) => void;
  isDemoPreview?: boolean;
}

const LISTER_TYPE_LABELS: Record<PropertySummary["listerType"], string> = {
  OWNER: "Direct Owner",
  BROKER: "Channel Partner",
  BUILDER: "Builder Direct",
};

function getAvailabilityOverlay(status: PropertySummary["status"]): {
  isUnavailable: boolean;
  label: string | null;
} {
  if (status === "SOLD") {
    return { isUnavailable: true, label: "Sold" };
  }
  if (status === "RENTED") {
    return { isUnavailable: true, label: "Rented" };
  }
  if (status === "EXPIRED" || status === "ARCHIVED" || status === "DRAFT") {
    return { isUnavailable: true, label: "Unavailable" };
  }
  return { isUnavailable: false, label: null };
}

/**
 * Reusable Marketplace PropertyCard Component (UI-01)
 * - Clean editorial hierarchy: Photography -> Purpose/Status -> Price -> Title -> Locality -> Specs -> Advertiser + CTA.
 * - Supports Grid & List variants plus explicit Sold / Rented / Unavailable states.
 * - Never fabricates Featured or Verified badges.
 */
export function PropertyCard({
  property,
  variant = "grid",
  isSaved: controlledSaved,
  isCompared = false,
  compareDisabled = false,
  onSelectProperty,
  onContactAdvertiser,
  onToggleSave,
  onToggleCompare,
  isDemoPreview = false,
  className,
  ...props
}: PropertyCardProps) {
  const publicReadOnly = usePublicReadOnly();
  const [localSaved, setLocalSaved] = React.useState(Boolean(controlledSaved));
  const [copied, setCopied] = React.useState(false);
  const [quickViewOpen, setQuickViewOpen] = React.useState(false);

  React.useEffect(() => {
    if (controlledSaved !== undefined) {
      setLocalSaved(controlledSaved);
    }
  }, [controlledSaved]);

  const effectiveSaved =
    controlledSaved !== undefined ? controlledSaved : localSaved;

  const handleSaveClick = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const nextState = !effectiveSaved;
    if (controlledSaved === undefined) {
      setLocalSaved(nextState);
    }
    void onToggleSave?.(property.id, nextState);
  };

  const detailHref = isDemoPreview
    ? `/property/demo/${property.slug}`
    : `/property/${property.slug}`;

  const handleShareClick = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${detailHref}`
        : detailHref;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      // Ignore clipboard failures in restricted browser sandboxes
    }
  };

  const { purposeLabel, typeLabel } = resolveCardClassificationLabel(property);
  const publishedDateLabel = formatCardListingDate(property.publishedAt);
  const detailedSpecs = resolveCardSpecifications(property);
  const availability = getAvailabilityOverlay(property.status);

  const isList = variant === "list";
  const isFeatured = variant === "featured";
  const isCompact = variant === "compact";

  return (
    <>
      <Card
        data-variant={variant}
        className={cn(
          "group/card flex h-full overflow-hidden rounded-xl border bg-surface transition-all duration-base ease-architectural hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-elevated",
          isFeatured
            ? "border-primary/15 shadow-architectural"
            : "border-border shadow-subtle",
          isList
            ? "flex-col md:grid md:grid-cols-[310px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)]"
            : "flex-col",
          availability.isUnavailable && "opacity-90",
          className
        )}
        {...props}
      >
        <div className="relative shrink-0">
          <PropertyImageGallery
            media={property.media}
            propertyTitle={property.title}
            variant={variant}
            className={availability.isUnavailable ? "grayscale-[35%]" : undefined}
          />

          {/* Top-left Status Badges: Strictly driven by actual record flags */}
          <div className="absolute left-3 right-24 top-3 flex flex-wrap items-center gap-1.5">
            {availability.label ? (
              <Badge
                variant="destructive"
                className="text-[10px] font-bold uppercase tracking-wider shadow-subtle"
              >
                {availability.label}
              </Badge>
            ) : null}
            {isDemoPreview ? (
              <Badge
                variant="warning"
                className="text-[10px] font-bold uppercase tracking-wider shadow-subtle"
              >
                Demo Fixture
              </Badge>
            ) : null}
            {property.isFeatured === true ? (
              <Badge
                variant="default"
                className="bg-primary/95 text-[10px] font-semibold tracking-wide text-white shadow-subtle backdrop-blur-sm"
              >
                Featured
              </Badge>
            ) : null}
            {property.reraRegistrationNo ? (
              <PropertyStatusBadge
                reraRegistrationNo={property.reraRegistrationNo}
              />
            ) : property.isVerified === true ? (
              <PropertyStatusBadge isVerified />
            ) : null}
          </div>

          {/* Top-right Action Pills: Compare, Share & Save */}
          <div className="absolute right-3 top-3 flex items-center gap-1.5">
            {onToggleCompare && !isDemoPreview ? (
              <ComparePropertyAction
                property={property}
                isCompared={isCompared}
                disabled={compareDisabled}
                onToggle={onToggleCompare}
              />
            ) : null}

            {!isDemoPreview ? (
              <button
                type="button"
                onClick={handleShareClick}
                aria-label={`Share ${property.title}`}
                title="Copy listing link"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/60 bg-surface/95 text-primary shadow-subtle backdrop-blur-sm transition-colors hover:bg-surface hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                ) : (
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            ) : null}

            {/* Saving is shown only when the caller supplies a real save handler */}
            {(onToggleSave || publicReadOnly) && !isDemoPreview ? (
              <button
                type="button"
                onClick={publicReadOnly ? undefined : handleSaveClick}
                disabled={publicReadOnly}
                aria-label={
                  publicReadOnly
                    ? `Saving ${property.title} is locked during launch`
                    : effectiveSaved
                    ? `Remove ${property.title} from saved properties`
                    : `Save ${property.title}`
                }
                aria-pressed={effectiveSaved}
                title={publicReadOnly ? "Saving properties is locked during launch" : undefined}
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full border shadow-subtle backdrop-blur-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  effectiveSaved
                    ? "border-destructive/30 bg-surface text-destructive"
                    : "border-white/60 bg-surface/95 text-primary/80 hover:bg-surface hover:text-destructive"
                )}
              >
                {publicReadOnly ? (
                  <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Heart className={cn("h-4 w-4", effectiveSaved && "fill-current")} aria-hidden="true" />
                )}
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <CardContent
            className={cn(
              "flex flex-1 flex-col justify-between",
              isCompact ? "gap-3 p-3.5 sm:p-4" : "gap-4 p-4 sm:p-5"
            )}
          >
            <div className={cn(isCompact ? "space-y-2" : "space-y-2.5")}>
              {/* Purpose, Type & Availability/Possession Row */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center rounded-md border border-accent/15 bg-accent-subtle/80 px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                  {purposeLabel} · {typeLabel}
                </span>
                <PropertyStatusBadge
                  possessionStatus={property.possessionStatus}
                />
              </div>

              {/* Price Hierarchy */}
              <PriceDisplay
                amountInr={property.price}
                transactionType={property.transactionType}
                pricePerSqft={property.pricePerSqft}
                maintenanceMonthly={property.maintenanceMonthly}
                isNegotiable={property.isPriceNegotiable}
                size={isList ? "lg" : isCompact ? "sm" : "md"}
              />

              {/* Property Title */}
              <h3
                className={cn(
                  "font-display font-bold tracking-[-0.016em] text-primary",
                  isList
                    ? "line-clamp-2 text-base sm:text-lg"
                    : isCompact
                      ? "line-clamp-2 text-sm leading-snug sm:text-[15px]"
                      : "line-clamp-2 min-h-[2.65rem] text-[15px] leading-snug sm:text-base"
                )}
              >
                <Link
                  href={detailHref}
                  className="transition-colors duration-fast hover:text-accent focus-visible:outline-none focus-visible:underline"
                >
                  {property.title}
                </Link>
              </h3>

              {/* Location & Optional Project */}
              <div className="flex flex-col items-start gap-1">
                <LocationDisplay location={property.location} compact />
                {property.projectName ? (
                  <p className="flex max-w-full items-center gap-1.5 text-xs font-medium text-accent">
                    <Building2
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate">{property.projectName}</span>
                  </p>
                ) : null}
              </div>
            </div>

            {/* Structured Specs & Amenities */}
            <div className="space-y-2.5">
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
              />

              {!isCompact ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {property.amenities && property.amenities.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1">
                      {property.amenities
                        .slice(0, isList ? 5 : 2)
                        .map((amenity) => (
                          <span
                            key={amenity.code}
                            className="rounded-md border border-border/60 bg-section/80 px-2 py-0.5 text-[11px] font-medium text-ink-slate"
                          >
                            {amenity.name}
                          </span>
                        ))}
                      {property.amenities.length > (isList ? 5 : 2) ? (
                        <span className="text-[11px] font-medium text-muted-foreground">
                          +{property.amenities.length - (isList ? 5 : 2)} more
                        </span>
                      ) : null}
                    </div>
                  ) : (
                    <span />
                  )}

                  {publishedDateLabel ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
                      <Calendar className="h-3 w-3" aria-hidden="true" />
                      <span>{publishedDateLabel}</span>
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </CardContent>

          {/* Advertiser & CTA Footer */}
          <CardFooter
            className={cn(
              "flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 sm:px-5",
              isFeatured
                ? "border-border bg-warm/70"
                : "border-border/80 bg-section/75"
            )}
          >
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-primary">
                {property.listerName}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {LISTER_TYPE_LABELS[property.listerType]} • {property.referenceCode}
              </p>
            </div>

            {isDemoPreview ? (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setQuickViewOpen(true)}
                  className="h-8 px-2.5 text-xs"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Inspect Sample Card</span>
                </Button>
                <Link
                  href={detailHref}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-warning/40 bg-warning/10 px-2.5 text-xs font-semibold text-warning transition-colors hover:bg-warning/20"
                >
                  <span>Sample Detail</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : onSelectProperty ? (
              <button
                type="button"
                onClick={() => onSelectProperty(property)}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span>View Details</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                {publicReadOnly && !availability.isUnavailable ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled
                    title="Contact actions are locked during launch"
                    className="h-8 gap-1.5 border-border bg-section px-3 text-xs font-semibold text-muted-foreground"
                  >
                    <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Locked</span>
                  </Button>
                ) : onContactAdvertiser && !availability.isUnavailable ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onContactAdvertiser(property)}
                    className="h-8 gap-1.5 border-accent/30 bg-surface px-3 text-xs font-semibold text-accent hover:border-accent hover:bg-accent-subtle hover:text-accent"
                  >
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Contact Advertiser</span>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setQuickViewOpen(true)}
                    className="h-8 px-2.5 text-xs text-muted-foreground hover:text-primary"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Quick Specs</span>
                  </Button>
                )}
                <Link
                  href={detailHref}
                  className={cn(
                    "inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    availability.isUnavailable
                      ? "border border-border bg-surface text-muted-foreground hover:bg-section"
                      : "bg-accent text-accent-foreground shadow-subtle hover:bg-accent-hover"
                  )}
                >
                  <span>{availability.isUnavailable ? "View Record" : "View Details"}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            )}
          </CardFooter>
        </div>
      </Card>

      {/* Honest Specification Quick-View Dialog */}
      <Dialog open={quickViewOpen} onOpenChange={setQuickViewOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 pr-6 text-base sm:text-lg">
              {isDemoPreview ? (
                <Badge variant="warning" className="shrink-0 text-[10px]">
                  SAMPLE FIXTURE
                </Badge>
              ) : null}
              <span className="truncate">{property.title}</span>
            </DialogTitle>
            <DialogDescription>
              {property.location.locality}, {property.location.city} · Ref{" "}
              {property.referenceCode}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 text-sm">
            <PriceDisplay
              amountInr={property.price}
              transactionType={property.transactionType}
              pricePerSqft={property.pricePerSqft}
              maintenanceMonthly={property.maintenanceMonthly}
              isNegotiable={property.isPriceNegotiable}
              size="lg"
            />

            <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-border bg-section p-3.5 text-xs">
              {detailedSpecs.map((spec) => (
                <div key={spec.key}>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {spec.label}
                  </span>
                  <span className="font-semibold text-primary">
                    {spec.value}
                  </span>
                </div>
              ))}
            </div>

            {isDemoPreview ? (
              <div className="flex flex-col gap-2 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-foreground">
                <p>
                  This is a deterministic design-preview fixture showing how{" "}
                  <strong>{typeLabel}</strong> specifications render. Enquiry
                  and save actions are disabled for demo fixtures.
                </p>
                <Link
                  href={detailHref}
                  onClick={() => setQuickViewOpen(false)}
                  className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                >
                  <span>Open Full Sample Property Detail Page</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-2 rounded-lg border border-border bg-section p-3 text-xs text-muted-foreground">
                <p>
                  Inspect complete photos, INR breakdown, structured attributes,
                  and advertiser details on the full property page, where you
                  can send direct enquiries or schedule a site visit.
                </p>
                <Link
                  href={detailHref}
                  onClick={() => setQuickViewOpen(false)}
                  className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                >
                  <span>Open Full Property Detail Page</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
