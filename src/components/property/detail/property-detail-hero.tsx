"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bookmark,
  Building2,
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
import { resolveCardClassificationLabel, formatCardListingDate } from "@/lib/property/card-specs";
import { cn } from "@/lib/utils/cn";
import { formatIndianPrice } from "@/lib/utils/format";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import type { PropertyDetailDto } from "@/types/property-detail";
import type { PropertyDetailConfigPayload } from "@/validations/property-detail";
import { REPORT_REASON_VALUES } from "@/validations/property-detail";
import { usePublicReadOnly } from "@/components/shared/public-read-only-context";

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
}

export function PropertyDetailHero({ property, config }: PropertyDetailHeroProps) {
  const router = useRouter();
  const compareCtx = useCompareOptional();
  const publicReadOnly = usePublicReadOnly();
  const [isSaved, setIsSaved] = React.useState(property.initialIsSaved);
  const [saving, setSaving] = React.useState(false);
  const [saveNotice, setSaveNotice] = React.useState<string | null>(null);
  const [compareNotice, setCompareNotice] = React.useState<string | null>(null);
  const [copiedShare, setCopiedShare] = React.useState(false);
  const [shareNotice, setShareNotice] = React.useState<string | null>(null);

  const [reportOpen, setReportOpen] = React.useState(false);
  const [reportReason, setReportReason] = React.useState<(typeof REPORT_REASON_VALUES)[number]>(
    "INCORRECT_PRICE"
  );
  const [reportName, setReportName] = React.useState("");
  const [reportEmail, setReportEmail] = React.useState("");
  const [reportNotes, setReportNotes] = React.useState("");
  const [reportSubmitting, setReportSubmitting] = React.useState(false);
  const [reportError, setReportError] = React.useState<string | null>(null);
  const [reportSuccessRef, setReportSuccessRef] = React.useState<string | null>(null);

  const { purposeLabel, typeLabel } = resolveCardClassificationLabel(property);
  const formattedDate = formatCardListingDate(property.publishedAt ?? property.updatedAt);
  const showInactiveBanner =
    !property.isDemoPreview && !property.isPreviewMode && property.status !== "ACTIVE";
  const inactiveCopy = INACTIVE_STATUS_COPY[property.status] ?? {
    title: `Listing Status: ${property.status.replaceAll("_", " ")}`,
    description: "This property is currently unavailable for new public enquiries.",
  };

  async function handleToggleSave() {
    if (publicReadOnly) return;
    if (property.isDemoPreview) {
      setSaveNotice("Sample preview listings cannot be saved.");
      return;
    }

    setSaving(true);
    setSaveNotice(null);
    try {
      const endpoint = isSaved
        ? `/api/account/saved-properties/${encodeURIComponent(property.id)}`
        : "/api/account/saved-properties";
      const response = await fetch(endpoint, {
        method: isSaved ? "DELETE" : "POST",
        headers: isSaved ? undefined : { "Content-Type": "application/json" },
        body: isSaved ? undefined : JSON.stringify({ propertyId: property.id }),
      });

      if (response.status === 401) {
        const nextUrl = encodeURIComponent(`/property/${property.slug}`);
        router.push(`/login?redirectTo=${nextUrl}`);
        return;
      }

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        setSaveNotice(err.message ?? "Unable to update saved property.");
        return;
      }

      setIsSaved((prev) => !prev);
      setSaveNotice(
        isSaved ? "Removed from Saved Properties." : "Saved to your property25 account."
      );
    } catch {
      setSaveNotice("Network error while updating Saved Properties.");
    } finally {
      setSaving(false);
    }
  }

  async function handleShare() {
    setShareNotice(null);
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
        setCopiedShare(true);
        setShareNotice("Public listing link copied to clipboard.");
        setTimeout(() => {
          setCopiedShare(false);
          setShareNotice(null);
        }, 2800);
        return;
      }
      setShareNotice(`Copy link: ${shareUrl}`);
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
    <header className="space-y-4">
      {property.isDemoPreview ? (
        <div
          role="status"
          className="flex flex-col justify-between gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
            <div>
              <p className="font-semibold text-foreground">
                Sample / Demo Property Detail View — Illustrative Template Only
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                This route demonstrates category-aware layout, architectural media gallery, INR breakdown, and public advertiser presentation without mixing sample data into live marketplace inventory.
              </p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="shrink-0 bg-surface">
            <Link href="/properties">Browse Live Search</Link>
          </Button>
        </div>
      ) : null}

      {property.isPreviewMode ? (
        <div
          role="status"
          className="flex flex-col justify-between gap-3 rounded-xl border border-accent/35 bg-accent-subtle p-4 text-sm sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <Eye className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
            <div>
              <p className="font-semibold text-foreground">
                Authorized Draft / Moderation Preview ({property.status.replaceAll("_", " ")})
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Visible only to authorized owners, agency managers, or platform moderators. Public visitors see a 404 until listing status becomes Active.
              </p>
            </div>
          </div>
          <Badge variant="outline" className="shrink-0 bg-surface font-mono text-[11px]">
            NOINDEX PREVIEW
          </Badge>
        </div>
      ) : null}

      {showInactiveBanner ? (
        <div
          role="status"
          className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface-muted p-4 text-sm sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="font-semibold text-foreground">{inactiveCopy.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{inactiveCopy.description}</p>
            </div>
          </div>
          <Button asChild variant="accent" size="sm" className="shrink-0">
            <Link href="/properties">Browse Active Listings</Link>
          </Button>
        </div>
      ) : null}

      {/* Main Architectural Header Card */}
      <div className="lsf-surface-architectural p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
          {/* Left: Classification Eyebrow, Title, Location, Semantic Trust Signals & Freshness */}
          <div className="min-w-0 flex-1 space-y-3.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="lsf-eyebrow-rule">
                {purposeLabel} · {typeLabel}
              </span>

              <div className="flex flex-wrap items-center gap-1.5">
                {showInactiveBanner ? <PropertyStatusBadge status={property.status} /> : null}

                {property.isVerified ? (
                  <Badge variant="success" className="gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{config.labels.verifiedBadgeText}</span>
                  </Badge>
                ) : null}

                {property.reraRegistrationNo ? (
                  <Badge
                    variant="accent"
                    className="gap-1"
                    title={`RERA Registration: ${property.reraRegistrationNo}`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {config.labels.reraBadgePrefix}: {property.reraRegistrationNo}
                    </span>
                  </Badge>
                ) : null}

                {property.isFeatured ? (
                  <Badge variant="warm" className="gap-1">
                    <Sparkles className="h-3 w-3 text-accent" aria-hidden="true" />
                    <span>Featured</span>
                  </Badge>
                ) : null}

                <PropertyStatusBadge possessionStatus={property.possessionStatus} />
              </div>
            </div>

            <h1 className="font-display text-2xl font-extrabold tracking-[-0.024em] text-foreground sm:text-[1.95rem] sm:leading-[1.18]">
              {property.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-slate">
              <LocationDisplay location={property.location} showPincode />

              {property.project ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-warm/80 px-2.5 py-0.5 text-xs font-semibold text-primary">
                  <Building2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>Project: {property.project.name}</span>
                </span>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-border/80 pt-3 text-xs text-muted-foreground tabular-nums">
              <span className="font-mono font-medium text-primary/80">
                Ref: {property.referenceCode}
              </span>
              {formattedDate ? (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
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
          </div>

          {/* Right: Price Summary & Quick Actions */}
          <div className="flex shrink-0 flex-col items-start gap-3.5 border-t border-border pt-4 lg:min-w-[270px] lg:items-end lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
            <PriceDisplay
              amountInr={property.price}
              transactionType={property.transactionType}
              pricePerSqft={property.pricePerSqft}
              maintenanceMonthly={property.maintenanceMonthly}
              isNegotiable={property.isPriceNegotiable}
              size="lg"
              className="lg:items-end"
            />

            {property.securityDeposit ? (
              <p className="text-xs font-medium text-muted-foreground">
                Security Deposit: {formatIndianPrice(property.securityDeposit).fullFormatted}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {compareCtx &&
              !property.isDemoPreview &&
              !property.isPreviewMode &&
              property.status === "ACTIVE" ? (
                (() => {
                  const inCompare = compareCtx.isCompared(property.id);
                  const limitHit =
                    !inCompare &&
                    compareCtx.items.length >= MAX_COMPARE_PROPERTIES;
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
                    coverImageUrl:
                      property.categorizedMedia.photos[0]?.url ?? null,
                    propertyTypeName: property.propertyTypeName,
                    propertyType: property.propertyType,
                    bedrooms: property.bedrooms,
                  });

                  return (
                    <>
                      <Button
                        type="button"
                        variant={inCompare ? "accent" : "outline"}
                        size="sm"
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
                        className="gap-1.5"
                      >
                        {inCompare ? (
                          <Check className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
                        )}
                        <span>
                          {inCompare
                            ? "Added to Compare"
                            : limitHit
                              ? "Compare Full (4/4)"
                              : "Add to Compare"}
                        </span>
                      </Button>

                      {isPublicLaunchMode() && !publicReadOnly ? (
                        <Button
                          type="button"
                          variant={
                            compareCtx.isShortlisted(property.id)
                              ? "secondary"
                              : "outline"
                          }
                          size="sm"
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
                          className="gap-1.5"
                        >
                          <Bookmark
                            className={cn(
                              "h-4 w-4",
                              compareCtx.isShortlisted(property.id) &&
                                "fill-current text-accent"
                            )}
                            aria-hidden="true"
                          />
                          <span>
                            {compareCtx.isShortlisted(property.id)
                              ? "Shortlisted"
                              : "Shortlist"}
                          </span>
                        </Button>
                      ) : null}
                    </>
                  );
                })()
              ) : null}

              {publicReadOnly ? (
                <Button type="button" variant="outline" size="sm" disabled title="Saving properties is locked during launch" className="gap-1.5">
                  <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                  <span>Locked</span>
                </Button>
              ) : !isPublicLaunchMode() ? (
                <Button
                  type="button"
                  variant={isSaved ? "accent" : "outline"}
                  size="sm"
                  onClick={handleToggleSave}
                  disabled={saving}
                  aria-pressed={isSaved}
                  className="gap-1.5"
                >
                  <Heart
                    className={cn("h-4 w-4", isSaved ? "fill-current" : "")}
                    aria-hidden="true"
                  />
                  <span>{isSaved ? "Saved" : config.labels.saveButtonLabel}</span>
                </Button>
              ) : null}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleShare}
                className="gap-1.5"
              >
                {copiedShare ? (
                  <>
                    <Check className="h-4 w-4 text-success" aria-hidden="true" />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    <span>{config.labels.shareButtonLabel}</span>
                  </>
                )}
              </Button>

              {publicReadOnly ? (
                <Button type="button" variant="ghost" size="sm" disabled title="Listing reports are locked during launch" className="gap-1.5 text-muted-foreground">
                  <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                  <span>Locked</span>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setReportError(null);
                    setReportSuccessRef(null);
                    setReportOpen(true);
                  }}
                  className="gap-1.5 text-muted-foreground hover:text-foreground"
                >
                  <Flag className="h-4 w-4" aria-hidden="true" />
                  <span>{config.labels.reportButtonLabel}</span>
                </Button>
              )}
            </div>

            {compareNotice || saveNotice || shareNotice ? (
              <p aria-live="polite" className="text-xs font-medium text-accent">
                {compareNotice ?? saveNotice ?? shareNotice}
              </p>
            ) : null}
          </div>
        </div>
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
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-foreground">Report received by moderation</p>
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
                <Button type="button" size="sm" variant="accent" onClick={() => setReportOpen(false)}>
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
                        ? "border-accent bg-accent-subtle/50 font-medium text-foreground"
                        : "border-border hover:bg-section"
                    )}
                  >
                    <input
                      type="radio"
                      name="reportReason"
                      value={reasonValue}
                      checked={reportReason === reasonValue}
                      onChange={() => setReportReason(reasonValue)}
                      className="accent-accent"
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
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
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
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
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
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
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
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Open full report page
                </Link>
                <div className="flex items-center gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setReportOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="accent"
                    size="sm"
                    disabled={property.isDemoPreview || reportSubmitting}
                    className="gap-1.5"
                  >
                    {reportSubmitting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : null}
                    <span>{property.isDemoPreview ? "Disabled in Demo" : "Submit Report"}</span>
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
