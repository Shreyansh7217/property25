"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Eye,
  FileText,
  Heart,
  Loader2,
  LockKeyhole,
  MessageSquare,
  Share2,
} from "lucide-react";
import { startNavigationProgress } from "@/components/loading/navigation-progress";
import { useSmartRoutePrefetch } from "@/lib/navigation/smart-prefetch";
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
import { resolveRateBasisLabel } from "@/lib/property/rate-basis";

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
  priorityImage?: boolean;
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
 * Property25 Signature Marketplace PropertyCard (Phase 08 — Concept D)
 * - Intentional visual rhythm: Clickable Photography -> Single-Row Category/Possession ->
 *   Deep Slate INR Price -> Manrope Title -> Locality -> Ivory Structured Spec Box ->
 *   Warm Ivory Footer with Lister + Quiet Secondary + Single Burgundy Prime CTA.
 * - Supports Grid, List, Featured & Compact variants plus Residential, Rental, Commercial, Plot & PG specs.
 * - Never fabricates Featured, Verified, or RERA badges.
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
  priorityImage = false,
  className,
  ...props
}: PropertyCardProps) {
  const publicReadOnly = usePublicReadOnly();
  const prefetchRoute = useSmartRoutePrefetch();
  const [localSaved, setLocalSaved] = React.useState(Boolean(controlledSaved));
  const [isSaving, setIsSaving] = React.useState(false);
  const [isNavigating, setIsNavigating] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [quickViewOpen, setQuickViewOpen] = React.useState(false);
  const navResetTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (navResetTimerRef.current !== null) {
        window.clearTimeout(navResetTimerRef.current);
      }
    };
  }, []);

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
    if (isSaving) return;
    const nextState = !effectiveSaved;
    if (controlledSaved === undefined) {
      setLocalSaved(nextState);
    }
    const maybePromise = onToggleSave?.(property.id, nextState) as
      | PromiseLike<unknown>
      | void;
    if (maybePromise && typeof maybePromise.then === "function") {
      setIsSaving(true);
      Promise.resolve(maybePromise).finally(() => {
        setIsSaving(false);
      });
    }
  };

  const detailHref = isDemoPreview
    ? `/property/demo/${property.slug}`
    : `/property/${property.slug}`;

  const handleIntentPrefetch = React.useCallback(() => {
    if (isDemoPreview) return;
    prefetchRoute(detailHref);
  }, [detailHref, isDemoPreview, prefetchRoute]);

  const handleCardNavigationCapture = React.useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      const hrefAttr = anchor.getAttribute("href");
      if (!hrefAttr || !hrefAttr.startsWith("/property/")) return;

      if (isNavigating) {
        event.preventDefault();
        return;
      }
      setIsNavigating(true);
      startNavigationProgress(hrefAttr);
      if (navResetTimerRef.current !== null) {
        window.clearTimeout(navResetTimerRef.current);
      }
      navResetTimerRef.current = window.setTimeout(() => {
        setIsNavigating(false);
      }, 8000);
    },
    [isNavigating]
  );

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
        data-navigating={isNavigating ? "true" : undefined}
        aria-busy={isNavigating || undefined}
        onMouseEnter={handleIntentPrefetch}
        onFocus={handleIntentPrefetch}
        onClickCapture={handleCardNavigationCapture}
        className={cn(
          "group/card flex h-full overflow-hidden rounded-xl border bg-surface transition-[border-color,box-shadow,opacity] duration-fast hover:border-border-strong hover:shadow-card motion-reduce:transition-none",
          isNavigating && "opacity-90 ring-1 ring-primary/30",
          isFeatured
            ? "border-primary/20 shadow-architectural"
            : "border-border shadow-subtle",
          isList
            ? "flex-col md:grid md:grid-cols-[248px_minmax(0,1fr)] lg:grid-cols-[244px_minmax(0,1fr)] xl:grid-cols-[288px_minmax(0,1fr)]"
            : "flex-col",
          availability.isUnavailable && "opacity-90",
          className
        )}
        {...props}
      >
        {/* Photography & Strictly Restrained Overlay Controls */}
        <div className="relative shrink-0">
          <PropertyImageGallery
            media={property.media}
            propertyTitle={property.title}
            href={detailHref}
            priority={priorityImage}
            variant={variant}
            className={availability.isUnavailable ? "grayscale-[35%]" : undefined}
          />

          {/* Top-left Priority Badge (Max 1 badge on photo, strictly real record flags) */}
          <div className="pointer-events-none absolute left-3 top-3 z-10 flex max-w-[calc(100%-6.5rem)] items-center">
            {availability.label ? (
              <Badge
                variant="destructive"
                className="bg-destructive text-xs font-bold uppercase tracking-wider text-destructive-foreground shadow-subtle"
              >
                {availability.label}
              </Badge>
            ) : isDemoPreview ? (
              <Badge
                variant="warning"
                className="text-xs font-bold uppercase tracking-wider shadow-subtle"
              >
                Illustrative Fixture
              </Badge>
            ) : property.isFeatured === true ? (
              <Badge
                variant="default"
                className="bg-primary text-xs font-semibold tracking-wide text-primary-foreground shadow-subtle"
              >
                Featured
              </Badge>
            ) : property.reraRegistrationNo ? (
              <PropertyStatusBadge
                reraRegistrationNo={property.reraRegistrationNo}
                className="bg-surface/95 shadow-subtle backdrop-blur-sm"
              />
            ) : property.isVerified === true ? (
              <PropertyStatusBadge
                isVerified
                className="bg-surface/95 shadow-subtle backdrop-blur-sm"
              />
            ) : null}
          </div>

          {/* Top-right Action Pills: Share & Wishlist */}
          <div className="absolute right-3 top-3 z-10 flex items-center gap-1.5">
            {!isDemoPreview ? (
              <button
                type="button"
                onClick={handleShareClick}
                aria-label={`Share ${property.title}`}
                title={copied ? "Link copied" : "Copy listing link"}
                className="p25-hit-area flex h-9 w-9 items-center justify-center rounded-full border border-border/75 bg-surface/95 text-foreground shadow-subtle backdrop-blur-sm transition-colors duration-fast hover:bg-surface hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-success" aria-hidden="true" />
                ) : (
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            ) : null}

            {(onToggleSave || publicReadOnly) && !isDemoPreview ? (
              <button
                type="button"
                onClick={publicReadOnly ? undefined : handleSaveClick}
                disabled={publicReadOnly || isSaving}
                aria-busy={isSaving || undefined}
                aria-label={
                  publicReadOnly
                    ? `Saving ${property.title} is locked during launch`
                    : effectiveSaved
                      ? `Remove ${property.title} from saved properties`
                      : `Save ${property.title}`
                }
                aria-pressed={effectiveSaved}
                title={
                  publicReadOnly
                    ? "Saving properties is locked during launch"
                    : effectiveSaved
                      ? "Remove from saved properties"
                      : "Save property"
                }
                className={cn(
                  "p25-hit-area flex h-9 w-9 items-center justify-center rounded-full border shadow-subtle backdrop-blur-sm transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-wait",
                  effectiveSaved
                    ? "border-primary/35 bg-surface text-primary"
                    : "border-border/75 bg-surface/95 text-foreground hover:bg-surface hover:text-primary"
                )}
              >
                {publicReadOnly ? (
                  <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                ) : isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
                ) : (
                  <Heart
                    className={cn("h-4 w-4", effectiveSaved && "fill-current")}
                    aria-hidden="true"
                  />
                )}
              </button>
            ) : null}
          </div>
        </div>

        {/* Body & Warm Ivory Footer */}
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <CardContent
            className={cn(
              "flex flex-1 flex-col justify-between",
              isList
                ? "gap-3 p-4 sm:px-5 sm:py-4"
                : isCompact
                  ? "gap-3 p-3.5 sm:p-4"
                  : "gap-3.5 p-4 sm:p-5"
            )}
          >
            {isList ? (
              <div className="space-y-2">
                {/* Single-Row Category Classification & Possession Indicator */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="inline-flex min-w-0 max-w-full items-center truncate rounded-md border border-border/80 bg-secondary-subtle px-2 py-0.5 text-xs font-semibold text-slate-blue-700">
                      {purposeLabel} · {typeLabel}
                    </span>
                    <PropertyStatusBadge
                      possessionStatus={property.possessionStatus}
                      className="text-xs"
                    />
                  </div>
                  {publishedDateLabel ? (
                    <span className="hidden items-center gap-1 text-xs text-muted-foreground tabular-nums md:inline-flex">
                      <Calendar className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
                      <span>{publishedDateLabel}</span>
                    </span>
                  ) : null}
                </div>

                {/* Responsive Split Header: Mobile (Price -> Title -> Location) | Desktop (Title/Location Left | Right-Aligned Price) */}
                <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between md:gap-5">
                  <div className="shrink-0 md:order-2">
                    <PriceDisplay
                      amountInr={property.price}
                      transactionType={property.transactionType}
                      listingPurposeCode={property.listingPurposeCode}
                      pricePerSqft={property.pricePerSqft}
                      areaBasisLabel={resolveRateBasisLabel(property)}
                      maintenanceMonthly={property.maintenanceMonthly}
                      isNegotiable={property.isPriceNegotiable}
                      size="list"
                      align="responsive-right"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1 md:order-1">
                    <h3 className="line-clamp-2 font-display text-[15px] font-bold leading-snug tracking-[-0.016em] text-foreground sm:text-[17px]">
                      <Link
                        href={detailHref}
                        prefetch={false}
                        className="transition-colors duration-fast hover:text-primary focus-visible:outline-none focus-visible:underline"
                      >
                        {property.title}
                      </Link>
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <LocationDisplay location={property.location} compact />
                      {property.projectName ? (
                        <p className="flex max-w-full items-center gap-1 text-xs font-semibold text-slate-blue-700">
                          <Building2
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">{property.projectName}</span>
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className={cn(isCompact ? "space-y-2" : "space-y-2.5")}>
                {/* Single-Row Category Classification & Possession Indicator */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex min-w-0 max-w-full items-center truncate rounded-md border border-border/80 bg-secondary-subtle px-2 py-0.5 text-xs font-semibold text-slate-blue-700">
                    {purposeLabel} · {typeLabel}
                  </span>

                  <div className="flex shrink-0 items-center gap-2">
                    <PropertyStatusBadge
                      possessionStatus={property.possessionStatus}
                      className="text-xs"
                    />
                  </div>
                </div>

                {/* Price Hierarchy — pure, unobstructed numeric anchor */}
                <PriceDisplay
                  amountInr={property.price}
                  transactionType={property.transactionType}
                  listingPurposeCode={property.listingPurposeCode}
                  pricePerSqft={property.pricePerSqft}
                  areaBasisLabel={resolveRateBasisLabel(property)}
                  maintenanceMonthly={property.maintenanceMonthly}
                  isNegotiable={property.isPriceNegotiable}
                  size={isCompact ? "sm" : "md"}
                />

                {/* Property Title */}
                <h3
                  className={cn(
                    "font-display font-bold tracking-[-0.016em] text-foreground",
                    isCompact
                      ? "line-clamp-2 text-sm leading-snug sm:text-[15px]"
                      : "line-clamp-2 min-h-[2.65rem] text-[15px] leading-snug sm:text-base"
                  )}
                >
                  <Link
                    href={detailHref}
                    prefetch={false}
                    className="transition-colors duration-fast hover:text-primary focus-visible:outline-none focus-visible:underline"
                  >
                    {property.title}
                  </Link>
                </h3>

                {/* Location & Optional Project Reference */}
                <div className="flex flex-col items-start gap-1">
                  <LocationDisplay location={property.location} compact />
                  {property.projectName ? (
                    <p className="flex max-w-full items-center gap-1.5 text-xs font-semibold text-slate-blue-700">
                      <Building2
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate">{property.projectName}</span>
                    </p>
                  ) : null}
                </div>
              </div>
            )}

            {/* Ivory Creme Structured Specifications & Optional Amenities */}
            <div className="space-y-2">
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
                layout={isCompact ? "compact" : isList ? "list" : "card"}
              />

              {!isCompact &&
              ((property.amenities && property.amenities.length > 0) ||
                (!isList && publishedDateLabel) ||
                (isList && publishedDateLabel) ||
                (property.isFeatured === true &&
                  (property.reraRegistrationNo ||
                    property.isVerified === true))) ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {property.isFeatured === true &&
                    (property.reraRegistrationNo ||
                      property.isVerified === true) ? (
                      <span
                        title={
                          property.reraRegistrationNo
                            ? `RERA number disclosed by the advertiser: ${property.reraRegistrationNo}`
                            : "Verified Listing"
                        }
                        className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-slate-blue-700"
                      >
                        {property.reraRegistrationNo ? (
                          <FileText
                            className="h-3.5 w-3.5 shrink-0 text-slate-blue-700"
                            aria-hidden="true"
                          />
                        ) : (
                          <CheckCircle2
                            className="h-3.5 w-3.5 shrink-0 text-success"
                            aria-hidden="true"
                          />
                        )}
                        <span>
                          {property.reraRegistrationNo
                            ? "RERA No. Disclosed"
                            : "Verified Listing"}
                        </span>
                      </span>
                    ) : null}

                    {property.amenities && property.amenities.length > 0 ? (
                      <>
                        {property.amenities
                          .slice(0, isList ? 3 : 2)
                          .map((amenity) => (
                            <span
                              key={amenity.code}
                              className="rounded-md border border-border/65 bg-surface-muted/70 px-2 py-0.5 text-xs font-medium text-ink-slate"
                            >
                              {amenity.name}
                            </span>
                          ))}
                        {property.amenities.length > (isList ? 3 : 2) ? (
                          <span className="text-xs font-medium text-muted-foreground">
                            +{property.amenities.length - (isList ? 3 : 2)} more
                          </span>
                        ) : null}
                      </>
                    ) : null}
                  </div>

                  {publishedDateLabel ? (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums",
                        isList && "md:hidden"
                      )}
                    >
                      <Calendar className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
                      <span>{publishedDateLabel}</span>
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </CardContent>

          {/* Warm Ivory Creme Advertiser & Conversion Footer */}
          <CardFooter
            className={cn(
              "flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border/80 bg-warm/75 px-4 sm:px-5",
              isList ? "py-2.5" : "py-3"
            )}
          >
            <div className="min-w-[118px] flex-1">
              <p className="truncate text-xs font-semibold text-foreground">
                {property.listerName}
              </p>
              <p className="truncate text-xs font-medium text-slate-blue-700">
                {LISTER_TYPE_LABELS[property.listerType]}
              </p>
            </div>

            {isDemoPreview ? (
              <div className="flex shrink-0 items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setQuickViewOpen(true)}
                  className="h-8 px-2.5 text-xs text-slate-blue-700 hover:bg-surface hover:text-foreground"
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
                className="p25-hit-area inline-flex h-9 shrink-0 items-center gap-1 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-subtle transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span>View Details</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                {onToggleCompare && !isDemoPreview ? (
                  <ComparePropertyAction
                    property={property}
                    isCompared={isCompared}
                    disabled={compareDisabled}
                    onToggle={onToggleCompare}
                  />
                ) : null}
                {publicReadOnly && !availability.isUnavailable ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled
                    title="Contact actions are locked during launch"
                    className="h-8 gap-1.5 border-border bg-surface px-2.5 text-xs font-semibold text-muted-foreground"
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
                    aria-label={isList ? undefined : "Contact Advertiser"}
                    className="h-8 gap-1.5 border-slate-blue-200 bg-surface px-2.5 text-xs font-semibold text-slate-blue-800 hover:border-slate-blue-400 hover:bg-secondary-subtle hover:text-foreground"
                  >
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isList ? "Contact Advertiser" : "Enquire"}</span>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setQuickViewOpen(true)}
                    className="h-8 px-2 text-xs font-semibold text-slate-blue-700 hover:bg-surface hover:text-foreground"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Quick Specs</span>
                  </Button>
                )}
                <Link
                  href={detailHref}
                  prefetch={false}
                  aria-busy={isNavigating || undefined}
                  className={cn(
                    "p25-hit-area inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-3 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    availability.isUnavailable
                      ? "border border-border bg-surface text-muted-foreground hover:bg-surface-muted"
                      : "bg-primary text-primary-foreground shadow-subtle hover:bg-primary-hover",
                    isNavigating && "pointer-events-none opacity-85"
                  )}
                >
                  {isNavigating ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      <span>Loading…</span>
                    </>
                  ) : (
                    <>
                      <span>
                        {availability.isUnavailable ? "View Record" : "View Details"}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  )}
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
            <DialogTitle className="flex items-center gap-2 pr-6 font-display text-base font-bold text-foreground sm:text-lg">
              {isDemoPreview ? (
                <Badge variant="warning" className="shrink-0 text-xs">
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
              listingPurposeCode={property.listingPurposeCode}
              pricePerSqft={property.pricePerSqft}
              areaBasisLabel={resolveRateBasisLabel(property)}
              maintenanceMonthly={property.maintenanceMonthly}
              isNegotiable={property.isPriceNegotiable}
              size="lg"
            />

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-border/80 bg-warm/65 p-3.5 text-xs">
              {detailedSpecs.map((spec) => (
                <div key={spec.key}>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-slate-blue-700">
                    {spec.label}
                  </span>
                  <span className="font-semibold text-foreground">
                    {spec.value}
                  </span>
                </div>
              ))}
            </div>

            {isDemoPreview ? (
              <div className="flex flex-col gap-2 rounded-xl border border-warning/30 bg-warning/10 p-3.5 text-xs text-foreground">
                <p>
                  This is a deterministic design-preview fixture showing how{" "}
                  <strong>{typeLabel}</strong> specifications render. Enquiry
                  and save actions are disabled for demo fixtures.
                </p>
                <Link
                  href={detailHref}
                  prefetch={false}
                  onClick={() => setQuickViewOpen(false)}
                  className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                >
                  <span>Open Full Sample Property Detail Page</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-2 rounded-xl border border-border bg-surface-muted/60 p-3.5 text-xs text-muted-foreground">
                <p>
                  Inspect complete photos, INR breakdown, structured attributes,
                  and advertiser details on the full property page, where you
                  can send direct enquiries or schedule a site visit.
                </p>
                <Link
                  href={detailHref}
                  prefetch={false}
                  onClick={() => setQuickViewOpen(false)}
                  className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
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
