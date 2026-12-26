"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Eye,
  FileText,
  Loader2,
  LockKeyhole,
  MessageSquare,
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
import { CompareAction, SaveAction, ShareAction } from "@/components/property/property-card-actions";
import {
  formatPostedDate,
  LISTER_TYPE_LABELS,
  resolveCardClassificationLabel,
  resolveCardSpecifications,
  resolveListingKind,
} from "@/lib/property/card-specs";
import { resolveIllustrationKind } from "@/lib/property/listing-media";
import type { PropertySummary } from "@/types";
import { cn } from "@/lib/utils/cn";
import { usePublicReadOnly } from "@/components/shared/public-read-only-context";
import { resolveRateBasisLabel } from "@/lib/property/rate-basis";

export interface PropertyCardProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "property"> {
  property: PropertySummary;
  variant?: "grid" | "list" | "featured" | "compact";
  isSaved?: boolean;
  onSelectProperty?: (property: PropertySummary) => void;
  onContactAdvertiser?: (property: PropertySummary) => void;
  onToggleSave?: (propertyId: string, saved: boolean) => void | Promise<void>;
  isDemoPreview?: boolean;
  priorityImage?: boolean;
}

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
 * The one property card: price, title, place, the facts that matter for this kind of property,
 * who listed it, and what the visitor can do next. Saving and comparing use the site-wide state;
 * a page passes `onToggleSave` only when it keeps its own list.
 */
export function PropertyCard({
  property,
  variant = "grid",
  isSaved: controlledSaved,
  onSelectProperty,
  onContactAdvertiser,
  onToggleSave,
  isDemoPreview = false,
  priorityImage = false,
  className,
  ...props
}: PropertyCardProps) {
  const publicReadOnly = usePublicReadOnly();
  const prefetchRoute = useSmartRoutePrefetch();
  const [isNavigating, setIsNavigating] = React.useState(false);
  const [quickViewOpen, setQuickViewOpen] = React.useState(false);
  const navResetTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (navResetTimerRef.current !== null) {
        window.clearTimeout(navResetTimerRef.current);
      }
    };
  }, []);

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

  const { purposeLabel, typeLabel } = resolveCardClassificationLabel(property);
  const postedLabel = formatPostedDate(property.publishedAt);
  const detailedSpecs = resolveCardSpecifications(property);
  const availability = getAvailabilityOverlay(property.status);

  // "Ready to move" says nothing useful about a plot, a PG bed or a lease.
  const showPossession = !resolveListingKind(property).isPlot && !resolveListingKind(property).isPg;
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
            ? "flex-col md:grid md:grid-cols-[260px_minmax(0,1fr)] lg:grid-cols-[256px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)]"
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
            illustration={resolveIllustrationKind(property)}
            className={availability.isUnavailable ? "grayscale-[35%]" : undefined}
          />

          {/* Top-left Priority Badge (Max 1 badge on photo, strictly real record flags) */}
          <div className="pointer-events-none absolute left-3 top-3 z-10 flex max-w-[calc(100%-9rem)] items-center">
            {availability.label ? (
              <Badge
                variant="destructive"
                className="bg-destructive text-xs font-semibold text-destructive-foreground shadow-subtle"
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

          {!isDemoPreview ? (
            <div className="absolute right-3 top-3 z-10 flex items-center gap-1.5">
              <ShareAction title={property.title} href={detailHref} />
              {availability.isUnavailable ? null : <CompareAction property={property} />}
              <SaveAction property={property} controlledSaved={controlledSaved} onToggleSave={onToggleSave} />
            </div>
          ) : null}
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
                    <span className="min-w-0 truncate text-xs font-semibold text-slate-blue-700">
                      {purposeLabel} · {typeLabel}
                    </span>
                    {showPossession ? (
                      <PropertyStatusBadge possessionStatus={property.possessionStatus} className="text-xs" />
                    ) : null}
                  </div>
                  {postedLabel ? (
                    <span className="hidden text-xs text-muted-foreground tabular-nums md:inline">{postedLabel}</span>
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
                  <span className="min-w-0 truncate text-xs font-semibold text-slate-blue-700">
                    {purposeLabel} · {typeLabel}
                  </span>

                  {showPossession ? (
                    <PropertyStatusBadge
                      possessionStatus={property.possessionStatus}
                      className="shrink-0 text-xs"
                    />
                  ) : null}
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
                propertyTypeName={property.propertyTypeName}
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
                postedLabel ||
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
                            
                            : "Property25 reviewed this listing. This is not a legal or title check."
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

                  {postedLabel ? (
                    <span className={cn("text-xs text-muted-foreground tabular-nums", isList && "md:hidden")}>
                      {postedLabel}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </CardContent>

          {/* Warm Ivory Creme Advertiser & Conversion Footer */}
          <CardFooter
            className={cn(
              "flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border/80 bg-warm/60 px-4 sm:px-5",
              isList ? "py-2.5" : "py-3"
            )}
          >
            <CardAdvertiser property={property} />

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
                {publicReadOnly && !availability.isUnavailable ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled
                    title="Contact actions are locked during launch"
                    className="h-9 gap-1.5 border-border bg-surface px-2.5 text-xs font-semibold text-muted-foreground"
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
                    aria-label={isList ? undefined : `Enquire: contact advertiser about ${property.title}`}
                    className="h-9 gap-1.5 border-slate-blue-200 bg-surface px-2.5 text-xs font-semibold text-slate-blue-800 hover:border-slate-blue-400 hover:bg-secondary-subtle hover:text-foreground"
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
                    className="h-9 px-2 text-xs font-semibold text-slate-blue-700 hover:bg-surface hover:text-foreground"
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
                    "p25-hit-area inline-flex h-9 shrink-0 items-center gap-1 rounded-lg px-3 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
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

/** Who listed the property. Listings without a business name say so once, not twice. */
function CardAdvertiser({ property }: { property: PropertySummary }) {
  const typeLabel = LISTER_TYPE_LABELS[property.listerType];
  if (!property.organizationName) {
    return (
      <p className="min-w-[96px] flex-1 truncate text-xs font-medium text-ink-slate">
        Listed by {typeLabel.toLowerCase()}
      </p>
    );
  }
  return (
    <div className="min-w-[118px] flex-1">
      <p className="truncate text-xs font-semibold text-foreground">
        {property.listerType === "BUILDER" && property.organizationSlug ? (
          <Link
            href={`/developers/${encodeURIComponent(property.organizationSlug)}`}
            prefetch={false}
            className="hover:text-primary hover:underline focus-visible:outline-none focus-visible:underline"
          >
            {property.organizationName}
          </Link>
        ) : (
          property.organizationName
        )}
      </p>
      <p className="truncate text-xs text-slate-blue-700">{typeLabel}</p>
    </div>
  );
}
