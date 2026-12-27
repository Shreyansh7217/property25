"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  Archive,
  BarChart3,
  Building2,
  CalendarClock,
  Camera,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  Heart,
  MapPin,
  MessageSquareText,
  MoreHorizontal,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Send,
} from "lucide-react";
import {
  evaluateListingExpiry,
  getPermittedOwnerLifecycleActions,
  type OwnerActionDescriptor,
} from "@/components/owner/owner-property-lifecycle";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils/cn";
import { formatPaise, readableLabel } from "@/lib/owner/listing-state";
import { formatIndianPrice } from "@/lib/utils/format";
import { LISTING_DAYS, LISTING_FEES } from "@/modules/listing-payments/rules";
import type { ManagedPropertyRowDto } from "@/modules/properties/posting-service";
import { needsOriginalPhoto } from "@/lib/media/media-utils";

export interface OwnerPropertyCardProps {
  property: ManagedPropertyRowDto;
  /**
   * "grid" renders a vertical photography-led portfolio card.
   * "spotlight" renders a wide horizontal card tailored for single-property owners.
   */
  variant?: "grid" | "spotlight";
  /** Optional lifecycle handler wired by OwnerPropertiesWorkspace (confirmed via AlertDialog) */
  onLifecycleAction?: (
    property: ManagedPropertyRowDto,
    descriptor: OwnerActionDescriptor
  ) => void;
  /** Disables lifecycle menu buttons while a mutation for this property is in flight */
  busy?: boolean;
}

function formatPurposeLabel(purposeCode: string): string {
  switch (purposeCode) {
    case "BUY":
      return "For Sale";
    case "RENT":
      return "For Rent";
    case "LEASE":
      return "For Lease";
    case "PG":
      return "PG / Co-living";
    default:
      return purposeCode;
  }
}

function formatUpdatedDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

function LifecycleIcon({ action }: { action: OwnerActionDescriptor["action"] }) {
  switch (action) {
    case "SUBMIT":
    case "RESUBMIT":
      return <Send className="h-3.5 w-3.5" aria-hidden="true" />;
    case "PAUSE":
      return <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />;
    case "RESUME":
      return <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />;
    case "MARK_SOLD":
    case "MARK_RENTED":
      return <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />;
    case "ARCHIVE":
      return <Archive className="h-3.5 w-3.5" aria-hidden="true" />;
    default:
      return <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />;
  }
}

export function OwnerPropertyCard({
  property,
  variant = "grid",
  onLifecycleAction,
  busy = false,
}: OwnerPropertyCardProps) {
  const [menuOpen, setMenuOpen] = React.useState(false);

  const isRental =
    property.purposeCode === "RENT" || property.purposeCode === "LEASE";
  const isSpotlight = variant === "spotlight";
  const isLivePublic = property.status === "ACTIVE";
  const expiry = evaluateListingExpiry(property.expiresAt, property.status);
  const needsAttention =
    property.status === "CHANGES_REQUESTED" ||
    property.status === "REJECTED" ||
    property.mediaCount === 0;
  // Each status has one thing worth doing next.
  const primary =
    property.status === "DRAFT"
      ? { label: "Continue Draft", href: `/dashboard/owner/properties/${property.id}/edit` }
      : property.status === "PENDING_MODERATION"
        ? { label: "View Review Status", href: `/dashboard/owner/properties/${property.id}` }
        : property.status === "EXPIRED" || expiry.kind === "expired"
          ? { label: `Renew for ${formatPaise(LISTING_FEES.OWNER.renewal)}`, href: `/dashboard/owner/listing-checkout?renew=${encodeURIComponent(property.id)}` }
          : { label: "Manage Listing", href: `/dashboard/owner/properties/${property.id}` };
  const canRenew =
    property.status === "EXPIRED" ||
    (["ACTIVE", "PAUSED", "UNDER_OFFER"].includes(property.status) && Boolean(property.expiresAt));
  const lifecycleActions = React.useMemo(
    () =>
      onLifecycleAction
        ? getPermittedOwnerLifecycleActions(property.status, property.purposeCode)
        : [],
    [onLifecycleAction, property.status, property.purposeCode]
  );

  const formattedPrice =
    property.price > 0
      ? `${formatIndianPrice(property.price).compactFormatted}${isRental ? " / mo" : ""}`
      : "Price not set";

  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle transition-[border-color,box-shadow] duration-150 hover:border-primary/30 hover:shadow-card",
        isSpotlight && "md:grid md:grid-cols-[minmax(280px,42%)_minmax(0,1fr)]"
      )}
    >
      {/* LAYER 1 — PROPERTY PHOTOGRAPHY & STATUS OVERLAY */}
      <div
        className={cn(
          "relative overflow-hidden bg-background",
          isSpotlight
            ? "aspect-[16/10] w-full md:aspect-auto md:h-full md:min-h-[260px]"
            : "aspect-[16/10] w-full"
        )}
      >
        {property.coverImageUrl ? (
          <Image
            src={property.coverImageUrl}
            alt={property.title}
            fill
            unoptimized={needsOriginalPhoto(property.coverImageUrl)}
            sizes={
              isSpotlight
                ? "(max-width: 768px) 100vw, 42vw"
                : "(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            }
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transform-none"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-background via-surface-muted to-background px-4 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-slate-blue-700">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="text-xs font-medium text-muted-foreground">
              No property photos uploaded yet
            </p>
          </div>
        )}

        {/* Top-left High-Contrast Opaque Status Badges (never rely on color alone) */}
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <PropertyStatusBadge
            status={property.status}
            className="border border-white/70 bg-surface/95 font-semibold shadow-card backdrop-blur-sm"
          />
          {property.hasPendingRevision ? (
            <Badge
              variant="warning"
              className="border border-amber-300 bg-amber-50/95 text-[11px] font-semibold text-amber-950 shadow-card"
            >
              Revision Pending
            </Badge>
          ) : null}
        </div>

        {/* Bottom-right Photo Count Chip */}
        {property.mediaCount > 0 ? (
          <div className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-foreground/80 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm tabular-nums">
            <Camera className="h-3 w-3" aria-hidden="true" />
            <span>
              {property.mediaCount} {property.mediaCount === 1 ? "photo" : "photos"}
            </span>
          </div>
        ) : null}
      </div>

      {/* LAYERS 2–5 — IDENTITY, SPECS, PERFORMANCE & OWNER ACTIONS */}
      <div
        className={cn(
          "flex flex-1 flex-col justify-between gap-4",
          isSpotlight ? "p-5 sm:p-6" : "p-4 sm:p-5"
        )}
      >
        <div className="space-y-3">
          {/* LAYER 2 — PROPERTY IDENTITY & ASKING PRICE */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                <span className="rounded-md bg-background px-2 py-0.5 font-semibold text-slate-blue-700">
                  {formatPurposeLabel(property.purposeCode)}
                </span>
                <span>{readableLabel(property.propertyTypeName)}</span>
                {property.isVerified ? (
                  <span className="inline-flex items-center gap-1 font-medium text-slate-blue-700">
                    <CheckCircle2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                    Verified
                  </span>
                ) : null}
              </div>
              {property.updatedAt ? (
                <span className="text-[11px] text-muted-foreground">
                  Ref {property.referenceCode} · Updated {formatUpdatedDate(property.updatedAt)}
                </span>
              ) : null}
            </div>

            <h3 className="font-display text-[17px] font-semibold leading-snug text-foreground">
              <Link
                href={`/dashboard/owner/properties/${property.id}`}
                className="line-clamp-2 transition-colors hover:text-primary hover:underline"
              >
                {property.title}
              </Link>
            </h3>

            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
              <span className="truncate">
                {property.locality}, {property.city}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-display text-[22px] font-bold tracking-tight text-foreground tabular-nums">
              {formattedPrice}
            </p>
            <span className="text-xs text-muted-foreground">{readableLabel(property.categoryName)}</span>
          </div>

          {/* Real Expiry Visibility Note (Only when actual expiresAt or EXPIRED exists) */}
          {expiry.kind !== "none" ? (
            <p
              className={cn(
                "inline-flex items-center gap-1.5 text-[11px] font-medium",
                expiry.kind === "expired"
                  ? "text-destructive"
                  : expiry.kind === "approaching"
                    ? "text-amber-800"
                    : "text-slate-blue-700"
              )}
            >
              <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">
                {property.publishedAt ? `Published ${formatUpdatedDate(property.publishedAt)} · ` : ""}
                {expiry.label}
              </span>
            </p>
          ) : null}

          {/* LAYER 3 — HONEST ATTENTION OR COMPLETENESS HINT (ONLY WHEN REAL) */}
          {needsAttention ? (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-950">
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <p className="line-clamp-2 leading-relaxed">
                {property.moderationReason
                  ? property.moderationReason
                  : "Add at least one clear property photo to improve listing readiness."}
              </p>
            </div>
          ) : null}

          {/* LAYER 4 — REAL LISTING ENGAGEMENT METRICS */}
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-border/80 bg-background/60 px-3 py-2.5">
            <div>
              <p className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                <Eye className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Views</span>
              </p>
              <p className="mt-0.5 text-sm font-bold text-foreground tabular-nums">
                {property.viewsTotal.toLocaleString("en-IN")}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                <MessageSquareText className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Enquiries</span>
              </p>
              <p className="mt-0.5 text-sm font-bold text-foreground tabular-nums">
                {property.enquiryCount.toLocaleString("en-IN")}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                <Heart className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Saved</span>
              </p>
              <p className="mt-0.5 text-sm font-bold text-foreground tabular-nums">
                {property.favoriteCount.toLocaleString("en-IN")}
              </p>
            </div>
          </div>
        </div>

        {/* LAYER 5 — PERMITTED OWNER MANAGEMENT ACTIONS */}
        <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
          <Button
            asChild
            size="sm"
            className="h-10 flex-1 bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary-hover sm:h-9"
          >
            <Link href={primary.href}>{primary.label}</Link>
          </Button>

          <Button
            asChild
            size="sm"
            variant="outline"
            className="h-10 gap-1.5 border-border bg-surface text-xs font-medium text-foreground hover:bg-background sm:h-9"
          >
            <Link href={`/dashboard/owner/properties/${property.id}/edit`}>
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit</span>
            </Link>
          </Button>

          <Popover open={menuOpen} onOpenChange={setMenuOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                size="icon"
                variant="outline"
                disabled={busy}
                aria-label={`More actions for ${property.title}`}
                aria-expanded={menuOpen}
                className="h-10 w-10 shrink-0 border-border bg-surface text-muted-foreground hover:bg-background hover:text-foreground sm:h-9 sm:w-9"
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="property25-theme property25-owner-shell w-56 rounded-xl border border-border bg-surface p-1.5 shadow-dropdown"
            >
              <Link
                href={`/dashboard/owner/properties/${property.id}/preview`}
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[38px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-background"
              >
                <Eye className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Private Preview</span>
              </Link>

              <Link
                href={`/dashboard/owner/properties/${property.id}/analytics`}
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[38px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-background"
              >
                <BarChart3 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>View Performance</span>
              </Link>

              {isLivePublic ? (
                <Link
                  href={`/property/${property.slug}`}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-[38px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-background"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  <span>View Public Listing</span>
                </Link>
              ) : null}

              {canRenew ? (
                <Link
                  href={`/dashboard/owner/listing-checkout?renew=${encodeURIComponent(property.id)}`}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-[38px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-primary transition-colors hover:bg-primary/5"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    Renew {LISTING_DAYS} Days ({formatPaise(LISTING_FEES.OWNER.renewal)})
                  </span>
                </Link>
              ) : null}

              <Link
                href={`/dashboard/owner/enquiries?propertyId=${encodeURIComponent(property.id)}`}
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[38px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-background"
              >
                <MessageSquareText className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Property Enquiries</span>
              </Link>

              {lifecycleActions.length > 0 && onLifecycleAction ? (
                <>
                  <div className="my-1.5 h-px bg-border/80" aria-hidden="true" />
                  {lifecycleActions.map((desc) => (
                    <button
                      key={desc.action}
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setMenuOpen(false);
                        onLifecycleAction(property, desc);
                      }}
                      className={cn(
                        "flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors",
                        desc.tone === "destructive"
                          ? "text-destructive hover:bg-destructive/10"
                          : desc.tone === "primary"
                            ? "text-primary hover:bg-primary/5"
                            : "text-foreground hover:bg-background"
                      )}
                    >
                      <LifecycleIcon action={desc.action} />
                      <span>{desc.label}</span>
                    </button>
                  ))}
                </>
              ) : null}
            </PopoverContent>
          </Popover>
        </div>
      </div>
    </article>
  );
}
