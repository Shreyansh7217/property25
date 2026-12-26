"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  Bookmark,
  Building2,
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  Eye,
  Flag,
  GitCompareArrows,
  Heart,
  Info,
  Loader2,
  LockKeyhole,
  Share2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { notifySavedPropertiesChanged } from "@/lib/properties/saved-events";
import {
  toCompareTrayEntry,
  useCompareOptional,
} from "@/components/compare/compare-context";
import { MAX_COMPARE_PROPERTIES } from "@/lib/compare/comparison-engine";
import { LocationDisplay } from "@/components/property/location-display";
import { PriceDisplay } from "@/components/property/price-display";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  resolveCardClassificationLabel,
  formatCardListingDate,
} from "@/lib/property/card-specs";
import { cn } from "@/lib/utils/cn";
import { formatIndianPrice } from "@/lib/utils/format";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { isRecurringLeaseOrRentListing } from "@/lib/marketplace/category-capabilities";
import type { PropertyDetailDto } from "@/types/property-detail";
import type { PropertyDetailConfigPayload } from "@/validations/property-detail";
import { REPORT_REASON_VALUES } from "@/validations/property-detail";
import { usePublicReadOnly } from "@/components/shared/public-read-only-context";
import { usePropertyInteractionOptional } from "@/components/property/detail/property-interaction-context";
import { resolveRateBasisLabel } from "@/lib/property/rate-basis";

const REPORT_LABELS: Record<(typeof REPORT_REASON_VALUES)[number], string> = {
  INCORRECT_PRICE: "Incorrect or outdated price details",
  ALREADY_SOLD_RENTED: "Property appears already sold or rented out",
  WRONG_LOCATION: "Misleading locality or city tagging",
  MISLEADING_PHOTOS: "Photos do not match the listed property",
  SPAM_OR_DUPLICATE: "Duplicate or suspicious promotional listing",
};

const INACTIVE_STATUS_COPY: Record<string, { title: string; description: string }> = {
  SOLD: {
    title: "This property has been marked as Sold",
    description:
      "Enquiries are closed for this listing. Explore similar active properties in the same locality below.",
  },
  RENTED: {
    title: "This property has been marked as Rented",
    description:
      "This listing is no longer accepting new enquiries. Browse comparable active rentals nearby.",
  },
  UNDER_OFFER: {
    title: "This property is currently Under Offer",
    description:
      "Availability is currently restricted while an active offer is in progress.",
  },
  EXPIRED: {
    title: "This property listing has expired",
    description:
      "Availability has not been recently confirmed by the advertiser.",
  },
  PAUSED: {
    title: "This listing is currently paused",
    description: "The advertiser has temporarily paused new enquiries for this property.",
  },
};

export interface PropertyDetailHeroProps {
  property: PropertyDetailDto;
  config: PropertyDetailConfigPayload;
  /** Compact mode when rendered directly inside the left workspace column beside the sticky enquiry rail. */
  embeddedInColumn?: boolean;
}

export function PropertyDetailHero({
  property,
  config,
  embeddedInColumn = false,
}: PropertyDetailHeroProps) {
  const router = useRouter();
  const compareCtx = useCompareOptional();
  const publicReadOnly = usePublicReadOnly();
  const sharedInteraction = usePropertyInteractionOptional();
  const [localIsSaved, setLocalIsSaved] = React.useState(property.initialIsSaved);
  const [localSaving, setLocalSaving] = React.useState(false);
  const [localSaveNotice, setLocalSaveNotice] = React.useState<string | null>(null);
  const [compareNotice, setCompareNotice] = React.useState<string | null>(null);
  const [localCopiedShare, setLocalCopiedShare] = React.useState(false);
  const [localShareNotice, setLocalShareNotice] = React.useState<string | null>(null);

  const isSaved = sharedInteraction ? sharedInteraction.isSaved : localIsSaved;
  const saving = sharedInteraction ? sharedInteraction.saving : localSaving;
  const saveNotice = sharedInteraction ? sharedInteraction.saveNotice : localSaveNotice;
  const copiedShare = sharedInteraction ? sharedInteraction.copiedShare : localCopiedShare;
  const shareNotice = sharedInteraction ? sharedInteraction.shareNotice : localShareNotice;

  const [reportOpen, setReportOpen] = React.useState(false);
  const [reportReason, setReportReason] =
    React.useState<(typeof REPORT_REASON_VALUES)[number]>("INCORRECT_PRICE");
  const [reportName, setReportName] = React.useState("");
  const [reportEmail, setReportEmail] = React.useState("");
  const [reportNotes, setReportNotes] = React.useState("");
  const [reportSubmitting, setReportSubmitting] = React.useState(false);
  const [reportError, setReportError] = React.useState<string | null>(null);
  const [reportSuccessRef, setReportSuccessRef] = React.useState<string | null>(null);

  const { purposeLabel, typeLabel } = resolveCardClassificationLabel(property);
  const formattedDate = formatCardListingDate(
    property.publishedAt ?? property.updatedAt
  );
  const isRental = isRecurringLeaseOrRentListing({
    transactionType: property.transactionType,
    listingPurposeCode: property.listingPurposeCode,
  });
  const showInactiveBanner =
    !property.isDemoPreview && !property.isPreviewMode && property.status !== "ACTIVE";
  const inactiveCopy = INACTIVE_STATUS_COPY[property.status] ?? {
    title: `Listing Status: ${property.status.replaceAll("_", " ")}`,
    description: "This property is currently unavailable for new public enquiries.",
  };

  // Prefilled public financial tool URLs (strictly public listing params)
  const toolParams = new URLSearchParams();
  if (property.referenceCode) toolParams.set("ref", property.referenceCode);
  if (property.slug) toolParams.set("slug", property.slug);
  if (property.price > 0) {
    toolParams.set(isRental ? "rent" : "price", String(Math.round(property.price)));
  }
  if (property.location.state) toolParams.set("state", property.location.state);
  const primaryToolHref = isRental
    ? `/resources/rental-yield-calculator?${toolParams.toString()}`
    : `/resources/emi-calculator?${toolParams.toString()}`;
  const secondaryToolHref = `/resources/buying-cost-calculator?${toolParams.toString()}`;

  async function handleToggleSave() {
    if (sharedInteraction) {
      await sharedInteraction.handleToggleSave();
      return;
    }
    if (publicReadOnly) return;
    if (property.isDemoPreview) {
      setLocalSaveNotice("Sample preview listings cannot be saved.");
      return;
    }

    setLocalSaving(true);
    setLocalSaveNotice(null);
    try {
      const endpoint = localIsSaved
        ? `/api/account/saved-properties/${encodeURIComponent(property.id)}`
        : "/api/account/saved-properties";
      const response = await fetch(endpoint, {
        method: localIsSaved ? "DELETE" : "POST",
        headers: localIsSaved ? undefined : { "Content-Type": "application/json" },
        body: localIsSaved ? undefined : JSON.stringify({ propertyId: property.id }),
      });

      if (response.status === 401) {
        const nextUrl = encodeURIComponent(`/property/${property.slug}`);
        router.push(`/login?redirectTo=${nextUrl}`);
        return;
      }

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        setLocalSaveNotice(err.message ?? "Unable to update saved property.");
        return;
      }

      notifySavedPropertiesChanged();
      setLocalIsSaved((prev) => !prev);
      setLocalSaveNotice(
        localIsSaved
          ? "Removed from Saved Properties."
          : "Saved to your property25 account."
      );
    } catch {
      setLocalSaveNotice("Network error while updating Saved Properties.");
    } finally {
      setLocalSaving(false);
    }
  }

  async function handleShare() {
    if (sharedInteraction) {
      await sharedInteraction.handleShare();
      return;
    }
    setLocalShareNotice(null);
    const canonicalPath = property.isDemoPreview
      ? `/property/demo/${property.slug}`
      : `/property/${property.slug}`;
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${canonicalPath}`
        : canonicalPath;

    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({
          title: property.title,
          text: `${property.title} — ${property.location.locality}, ${property.location.city}`,
          url: shareUrl,
        });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setLocalCopiedShare(true);
        setLocalShareNotice("Public listing link copied to clipboard.");
        setTimeout(() => {
          setLocalCopiedShare(false);
          setLocalShareNotice(null);
        }, 2800);
        return;
      }
      setLocalShareNotice(`Copy link: ${shareUrl}`);
    } catch {
      // User dismissed native share dialog cleanly
    }
  }

  async function handleSubmitReport(event: React.FormEvent) {
    event.preventDefault();
    if (property.isDemoPreview) return;

    setReportSubmitting(true);
    setReportError(null);
    setReportSuccessRef(null);

    const reasonText = REPORT_LABELS[reportReason];
    const trimmedNotes = reportNotes.trim();
    const compiledMessage =
      trimmedNotes.length >= 10
        ? `Reason: ${reasonText}. Details: ${trimmedNotes}`
        : `Listing report (${reasonText}) submitted for "${property.title}" (${property.referenceCode}).${trimmedNotes ? ` Notes: ${trimmedNotes}` : ""}`;

    try {
      const response = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: reportName.trim(),
          email: reportEmail.trim(),
          category: "REPORT_LISTING",
          subject: `Report Listing ${property.referenceCode}: ${reasonText}`.slice(0, 180),
          message: compiledMessage.slice(0, 3000),
          reportedPropertyRef: property.referenceCode,
          consentAccepted: true,
        }),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        setReportError(
          json?.error?.message ??
            json?.message ??
            "Unable to submit listing report. Please check your details and try again."
        );
        return;
      }
      setReportSuccessRef(json?.data?.reference ?? property.referenceCode);
      setReportNotes("");
    } catch {
      setReportError("Network error while submitting report. Please try again.");
    } finally {
      setReportSubmitting(false);
    }
  }

  return (
    <header data-testid="property-identity-header" className="space-y-3.5">
      {property.isDemoPreview ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-warning/35 bg-warm px-3.5 py-2.5 text-xs"
        >
          <div className="flex min-w-0 items-center gap-2">
            <AlertTriangle
              className="h-4 w-4 shrink-0 text-warning"
              aria-hidden="true"
            />
            <p className="font-semibold text-foreground">
              Sample / Demo Property Detail View — Illustrative Template Only
            </p>
          </div>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-7 shrink-0 border-border bg-surface px-2.5 text-xs text-foreground hover:bg-warm/60"
          >
            <Link href="/properties">Browse Live Search</Link>
          </Button>
        </div>
      ) : null}

      {property.isPreviewMode ? (
        <div
          role="status"
          className="flex flex-col justify-between gap-3 rounded-xl border border-slate-blue-700/25 bg-secondary-subtle px-4 py-3 text-sm sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5">
            <Eye
              className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-semibold text-foreground sm:text-sm">
                Authorized Draft / Moderation Preview ({property.status.replaceAll("_", " ")})
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Visible only to authorized owners, agency managers, or platform moderators until listing status becomes Active.
              </p>
            </div>
          </div>
          <Badge variant="outline" className="shrink-0 bg-surface font-mono text-xs">
            NOINDEX PREVIEW
          </Badge>
        </div>
      ) : null}

      {showInactiveBanner ? (
        <div
          role="status"
          className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-warm/70 px-4 py-3.5 text-sm sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-foreground">{inactiveCopy.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {inactiveCopy.description}
              </p>
            </div>
          </div>
          <Button asChild size="sm" className="shrink-0 bg-primary text-primary-foreground hover:bg-primary-hover">
            <Link href="/properties">Browse Active Listings</Link>
          </Button>
        </div>
      ) : null}

      {/* Clean Architectural Property Identity Composition (Zero Nested Heavy Card Borders) */}
      <div
        className={cn(
          "space-y-3.5 border-b border-border pb-5",
          !embeddedInColumn && "pt-1"
        )}
      >
        {/* Top Eyebrow + Verified Signals + Utility Actions */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.09em] text-slate-blue-700">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
                <span>
                  {purposeLabel} · {typeLabel}
                </span>
              </span>

              {showInactiveBanner ? <PropertyStatusBadge status={property.status} /> : null}

              {property.isVerified ? (
                <Badge variant="success" className="gap-1 text-xs">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  <span>{config.labels.verifiedBadgeText}</span>
                </Badge>
              ) : null}

              {property.reraRegistrationNo ? (
                <Badge
                  variant="outline"
                  className="gap-1 border-slate-blue-700/25 bg-secondary-subtle text-xs font-semibold text-slate-blue-700"
                  title={`RERA Registration: ${property.reraRegistrationNo}`}
                >
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {config.labels.reraBadgePrefix}: {property.reraRegistrationNo}
                  </span>
                </Badge>
              ) : null}

              {property.isFeatured ? (
                <Badge variant="warm" className="gap-1 text-xs text-foreground">
                  <Sparkles className="h-3 w-3 text-primary" aria-hidden="true" />
                  <span>Featured</span>
                </Badge>
              ) : null}

              <PropertyStatusBadge possessionStatus={property.possessionStatus} />
            </div>

            {/* Mobile-First Priority: Price sits cleanly right above Title on narrow screens, and below Location on desktop */}
            <div className="sm:hidden">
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
            </div>

            <h1 className="font-display text-[22px] font-extrabold leading-[1.2] tracking-[-0.024em] text-foreground sm:text-[28px] lg:text-[32px]">
              {property.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-sm text-ink-slate">
              <LocationDisplay location={property.location} showPincode />

              {property.project ? (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-warm/70 px-2.5 py-0.5 text-xs font-semibold text-foreground">
                  <Building2
                    className="h-3.5 w-3.5 text-slate-blue-700"
                    aria-hidden="true"
                  />
                  <span>{property.project.name}</span>
                </span>
              ) : null}
            </div>
          </div>

          {/* Primary Utility Action Group (Save / Share — Restrained Neutral Outlines) */}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {publicReadOnly ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled
                title="Saving properties is locked during launch"
                className="h-9 gap-1.5 border-border bg-surface text-muted-foreground"
              >
                <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Locked</span>
              </Button>
            ) : !isPublicLaunchMode() ? (
              <Button
                type="button"
                variant={isSaved ? "default" : "outline"}
                size="sm"
                onClick={handleToggleSave}
                disabled={saving}
                aria-busy={saving || undefined}
                aria-pressed={isSaved}
                className={cn(
                  "h-9 gap-1.5",
                  isSaved
                    ? "bg-primary text-primary-foreground hover:bg-primary-hover"
                    : "border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm/60"
                )}
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Heart
                    className={cn(
                      "h-3.5 w-3.5",
                      isSaved ? "fill-current" : "text-slate-blue-700"
                    )}
                    aria-hidden="true"
                  />
                )}
                <span>{isSaved ? "Saved" : config.labels.saveButtonLabel}</span>
              </Button>
            ) : null}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleShare}
              className="h-9 gap-1.5 border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm/60"
            >
              {copiedShare ? (
                <>
                  <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Share2
                    className="h-3.5 w-3.5 text-slate-blue-700"
                    aria-hidden="true"
                  />
                  <span>{config.labels.shareButtonLabel}</span>
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Desktop Prominent Price Hierarchy + Contextual Financial Tool Pills */}
        <div className="flex flex-col justify-between gap-4 pt-1 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <div className="hidden sm:block">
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
            </div>

            {property.securityDeposit ? (
              <p className="text-xs font-medium text-muted-foreground tabular-nums">
                Security Deposit:{" "}
                <span className="font-semibold text-foreground">
                  {formatIndianPrice(property.securityDeposit).fullFormatted}
                </span>
              </p>
            ) : null}
          </div>

          {/* Inline Prefilled Financial Estimators (Non-fabricated links to existing tools) */}
          {property.price > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={primaryToolHref}
                prefetch={false}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary-subtle/70 px-3 py-1.5 text-xs font-semibold text-slate-blue-700 transition-colors duration-fast hover:border-slate-blue-700/35 hover:bg-secondary-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isRental ? "Estimate Rental Yield" : "Estimate EMI"}</span>
                <ArrowUpRight className="h-3 w-3 opacity-75" aria-hidden="true" />
              </Link>
              {!isRental ? (
                <Link
                  href={secondaryToolHref}
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-warm/70 px-3 py-1.5 text-xs font-semibold text-foreground transition-colors duration-fast hover:border-border-strong hover:bg-warm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>Stamp Duty &amp; Buying Cost</span>
                  <ArrowUpRight className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Supporting Metadata Strip + Secondary Compare / Report Controls */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
            <span className="font-mono font-medium text-slate-blue-700">
              Ref: {property.referenceCode}
            </span>
            {formattedDate ? (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>
                  {property.publishedAt
                    ? `Posted on ${formattedDate}`
                    : `Updated ${formattedDate}`}
                </span>
              </span>
            ) : null}
            {property.availableFrom ? (
              <span>Available from: {property.availableFrom}</span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {compareCtx &&
            !property.isDemoPreview &&
            !property.isPreviewMode &&
            property.status === "ACTIVE" ? (
              (() => {
                const inCompare = compareCtx.isCompared(property.id);
                const limitHit =
                  !inCompare && compareCtx.items.length >= MAX_COMPARE_PROPERTIES;
                const entry = toCompareTrayEntry({
                  id: property.id,
                  slug: property.slug,
                  title: property.title,
                  price: property.price,
                  transactionType: property.transactionType,
                  listingPurposeCode: property.listingPurposeCode,
                  location: {
                    locality: property.location.locality,
                    city: property.location.city,
                  },
                  coverImageUrl: property.categorizedMedia.photos[0]?.url ?? null,
                  propertyTypeName: property.propertyTypeName,
                  propertyType: property.propertyType,
                  bedrooms: property.bedrooms,
                });

                return (
                  <>
                    <button
                      type="button"
                      disabled={limitHit}
                      aria-pressed={inCompare}
                      title={
                        limitHit
                          ? `Up to ${MAX_COMPARE_PROPERTIES} properties can be compared at once`
                          : inCompare
                            ? "Remove from property comparison"
                            : "Add to side-by-side comparison"
                      }
                      onClick={() => {
                        const res = compareCtx.toggleCompare(entry);
                        if (res.limitReached) {
                          setCompareNotice(
                            `Comparison limit of ${MAX_COMPARE_PROPERTIES} reached. Remove one from the tray below.`
                          );
                        } else {
                          setCompareNotice(
                            res.added
                              ? "Added to comparison tray."
                              : "Removed from comparison."
                          );
                        }
                      }}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                        inCompare
                          ? "bg-primary-subtle text-primary"
                          : "text-slate-blue-700 hover:bg-warm/60 hover:text-foreground"
                      )}
                    >
                      {inCompare ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {inCompare
                          ? "Added to Compare"
                          : limitHit
                            ? "Compare Full (4/4)"
                            : "Add to Compare"}
                      </span>
                    </button>

                    {isPublicLaunchMode() && !publicReadOnly ? (
                      <button
                        type="button"
                        aria-pressed={compareCtx.isShortlisted(property.id)}
                        title="Shortlist locally in this browser (no login required)"
                        onClick={() => {
                          const added = compareCtx.toggleShortlist(entry);
                          setCompareNotice(
                            added
                              ? "Shortlisted in this browser only."
                              : "Removed from browser shortlist."
                          );
                        }}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          compareCtx.isShortlisted(property.id)
                            ? "bg-primary-subtle text-primary"
                            : "text-slate-blue-700 hover:bg-warm/60 hover:text-foreground"
                        )}
                      >
                        <Bookmark
                          className={cn(
                            "h-3.5 w-3.5",
                            compareCtx.isShortlisted(property.id) && "fill-current"
                          )}
                          aria-hidden="true"
                        />
                        <span>
                          {compareCtx.isShortlisted(property.id)
                            ? "Shortlisted"
                            : "Shortlist"}
                        </span>
                      </button>
                    ) : null}
                  </>
                );
              })()
            ) : null}

            {publicReadOnly ? (
              <button
                type="button"
                disabled
                title="Listing reports are locked during launch"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground opacity-60"
              >
                <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Locked</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setReportError(null);
                  setReportSuccessRef(null);
                  setReportOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors duration-fast hover:bg-warm/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{config.labels.reportButtonLabel}</span>
              </button>
            )}
          </div>
        </div>

        {compareNotice || saveNotice || shareNotice ? (
          <p aria-live="polite" className="text-xs font-semibold text-primary">
            {compareNotice ?? saveNotice ?? shareNotice}
          </p>
        ) : null}
      </div>

      {/* Report Listing Modal — Connected to /api/support/tickets */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold text-foreground">
              Report Listing Accuracy Issue
            </DialogTitle>
            <DialogDescription>
              Flag suspected pricing errors, stale availability, or misleading details for{" "}
              <span className="font-mono font-medium text-foreground">
                {property.referenceCode}
              </span>{" "}
              to our Trust &amp; Moderation Desk.
            </DialogDescription>
          </DialogHeader>

          {reportSuccessRef ? (
            <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm">
              <div className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-foreground">
                    Report received by moderation
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Thank you for helping keep property25 accurate. Your report reference is{" "}
                    <span className="font-mono font-semibold text-foreground">
                      {reportSuccessRef}
                    </span>
                    .
                  </p>
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  className="bg-primary text-primary-foreground hover:bg-primary-hover"
                  onClick={() => setReportOpen(false)}
                >
                  Done
                </Button>
              </div>
            </div>
          ) : (
            <form className="space-y-4" onSubmit={handleSubmitReport}>
              <fieldset className="space-y-2">
                <legend className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Select Issue
                </legend>
                {REPORT_REASON_VALUES.map((reasonValue) => (
                  <label
                    key={reasonValue}
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors",
                      reportReason === reasonValue
                        ? "border-primary bg-primary-subtle/50 font-medium text-foreground"
                        : "border-border hover:bg-warm/40"
                    )}
                  >
                    <input
                      type="radio"
                      name="reportReason"
                      value={reasonValue}
                      checked={reportReason === reasonValue}
                      onChange={() => setReportReason(reasonValue)}
                      className="accent-primary"
                    />
                    <span>{REPORT_LABELS[reasonValue]}</span>
                  </label>
                ))}
              </fieldset>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="report-name"
                    className="mb-1 block text-xs font-semibold text-foreground"
                  >
                    Your Name *
                  </label>
                  <input
                    id="report-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={reportName}
                    onChange={(e) => setReportName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="report-email"
                    className="mb-1 block text-xs font-semibold text-foreground"
                  >
                    Email Address *
                  </label>
                  <input
                    id="report-email"
                    type="email"
                    required
                    value={reportEmail}
                    onChange={(e) => setReportEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="report-notes"
                  className="mb-1 block text-xs font-semibold text-foreground"
                >
                  Additional Details (Optional)
                </label>
                <textarea
                  id="report-notes"
                  rows={3}
                  maxLength={600}
                  value={reportNotes}
                  onChange={(e) => setReportNotes(e.target.value)}
                  placeholder="Share what appears inaccurate or outdated..."
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
                />
              </div>

              {reportError ? (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
                >
                  {reportError}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <Link
                  href={`/report-listing?property=${encodeURIComponent(property.referenceCode)}`}
                  className="text-xs font-medium text-slate-blue-700 hover:text-primary hover:underline"
                >
                  Open full report page
                </Link>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setReportOpen(false)}
                    className="border-border text-foreground"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={property.isDemoPreview || reportSubmitting}
                    className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover"
                  >
                    {reportSubmitting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : null}
                    <span>
                      {property.isDemoPreview ? "Disabled in Demo" : "Submit Report"}
                    </span>
                  </Button>
                </div>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </header>
  );
}
