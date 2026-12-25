import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { AlertCircle, ArrowUpRight, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { shouldUseUnoptimizedImage } from "@/lib/media/media-utils";
import type { PropertyDetailDto, PublicAdvertiserSummary } from "@/types/property-detail";

export interface RoleContactCopy {
  visiblePrimaryLabel: string;
  /** Screen-reader suffix preserving legacy "Contact Advertiser" accessible semantics alongside WCAG 2.5.3 Label in Name. */
  srCompatibilitySuffix: string;
  recipientRoleSummary: string;
  modalHeadingFallback: string;
}

/**
 * Resolves honest, role-specific primary CTA copy strictly from actual advertiser role data.
 * Never labels a broker or builder as an owner, and respects explicit custom CMS labels.
 */
export function resolveRoleContactCopy(
  advertiser: Pick<PublicAdvertiserSummary, "roleType" | "roleLabel" | "displayName">,
  cmsContactCtaLabel?: string | null
): RoleContactCopy {
  const customLabel = cmsContactCtaLabel?.trim();
  const isDefaultGenericLabel =
    !customLabel || /^contact\s+advertiser$/i.test(customLabel);

  if (!isDefaultGenericLabel) {
    return {
      visiblePrimaryLabel: customLabel,
      srCompatibilitySuffix: "",
      recipientRoleSummary: advertiser.roleLabel || "Listing Representative",
      modalHeadingFallback: customLabel,
    };
  }

  if (advertiser.roleType === "OWNER") {
    return {
      visiblePrimaryLabel: "Contact Owner",
      srCompatibilitySuffix: " (Contact Advertiser)",
      recipientRoleSummary: "Property Owner",
      modalHeadingFallback: "Contact Property Owner",
    };
  }

  if (advertiser.roleType === "BROKER") {
    return {
      visiblePrimaryLabel: "Contact Broker",
      srCompatibilitySuffix: " (Contact Advertiser)",
      recipientRoleSummary: "Real Estate Broker",
      modalHeadingFallback: "Contact Listing Broker",
    };
  }

  return {
    visiblePrimaryLabel: "Enquire Now",
    srCompatibilitySuffix: " (Contact Advertiser)",
    recipientRoleSummary: "Builder / Developer",
    modalHeadingFallback: "Enquire with Builder Desk",
  };
}

export interface PropertyContactIdentityProps {
  advertiser: PublicAdvertiserSummary;
  sectionLabel: string;
  compact?: boolean;
}

/**
 * Trustworthy Listing Contact Identity component.
 * Displays actual advertiser avatar/logo (or clean initials monogram — never stock portraits),
 * verified business badges strictly when earned, actual role, company, operating base,
 * established year, agency/builder RERA ID, active listing count, and developer profile link.
 */
export function PropertyContactIdentity({
  advertiser,
  sectionLabel,
  compact = false,
}: PropertyContactIdentityProps) {
  const initials = advertiser.displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  const showDeveloperLink =
    advertiser.roleType === "BUILDER" && Boolean(advertiser.organizationSlug);

  if (compact) {
    return (
      <div
        data-testid="property-contact-identity-compact"
        className="flex items-center gap-2.5 rounded-xl border border-border/80 bg-warm/45 px-3.5 py-2.5"
      >
        {advertiser.logoUrl ? (
          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-border bg-surface p-0.5">
            <Image
              src={advertiser.logoUrl}
              alt={`${advertiser.displayName} logo`}
              fill
              sizes="36px"
              unoptimized={shouldUseUnoptimizedImage(advertiser.logoUrl)}
              className="object-contain"
            />
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface font-display text-xs font-bold text-slate-blue-700"
          >
            {initials || "P"}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-bold text-foreground">
            {advertiser.displayName}
          </p>
          <p className="truncate text-[11px] font-medium text-slate-blue-700">
            {advertiser.roleLabel}
            {advertiser.organizationName &&
            advertiser.organizationName !== advertiser.displayName
              ? ` · ${advertiser.organizationName}`
              : ""}
          </p>
        </div>
        {advertiser.verificationBadgeText ? (
          <Badge variant="success" className="shrink-0 gap-1 text-[10px]">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            <span>{advertiser.verificationBadgeText}</span>
          </Badge>
        ) : null}
      </div>
    );
  }

  return (
    <div data-testid="property-contact-identity" className="px-5 py-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-blue-700">
          {sectionLabel}
        </span>
        {advertiser.verificationBadgeText ? (
          <Badge variant="success" className="gap-1 text-[10px]">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            <span>{advertiser.verificationBadgeText}</span>
          </Badge>
        ) : null}
      </div>

      <div className="mt-3 flex items-start gap-3">
        {advertiser.logoUrl ? (
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-border bg-surface p-1">
            <Image
              src={advertiser.logoUrl}
              alt={`${advertiser.displayName} logo`}
              fill
              sizes="48px"
              unoptimized={shouldUseUnoptimizedImage(advertiser.logoUrl)}
              className="object-contain"
            />
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary-subtle font-display text-sm font-bold text-slate-blue-700"
          >
            {initials || "P"}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-base font-bold text-foreground">
            {advertiser.displayName}
          </h2>
          <p className="mt-0.5 text-xs font-semibold text-slate-blue-700">
            {advertiser.roleLabel}
          </p>
          {advertiser.organizationName &&
          advertiser.organizationName !== advertiser.displayName ? (
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {advertiser.organizationName}
            </p>
          ) : null}
          {showDeveloperLink ? (
            <Link
              href={`/developers/${encodeURIComponent(advertiser.organizationSlug as string)}`}
              className="mt-1 inline-flex items-center gap-1 text-[11.5px] font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>View Developer Profile</span>
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>

      {advertiser.headquartersCity ||
      advertiser.establishedYear ||
      advertiser.reraRegistrationNo ||
      advertiser.activeListingsCount > 0 ? (
        <dl className="mt-3.5 space-y-2 border-t border-border/70 pt-3 text-xs tabular-nums">
          {advertiser.headquartersCity ? (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-blue-700">Operating Base</dt>
              <dd className="font-semibold text-foreground">
                {advertiser.headquartersCity}
              </dd>
            </div>
          ) : null}

          {advertiser.establishedYear ? (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-blue-700">Established</dt>
              <dd className="font-semibold text-foreground">
                {advertiser.establishedYear}
              </dd>
            </div>
          ) : null}

          {advertiser.reraRegistrationNo ? (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-blue-700">Agency / Builder RERA</dt>
              <dd className="truncate font-mono font-semibold text-foreground">
                {advertiser.reraRegistrationNo}
              </dd>
            </div>
          ) : null}

          {advertiser.activeListingsCount > 0 ? (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-blue-700">Active Listings</dt>
              <dd className="font-semibold text-foreground">
                {advertiser.activeListingsCount}
              </dd>
            </div>
          ) : null}
        </dl>
      ) : null}
    </div>
  );
}

const INACTIVE_STATUS_COPY: Record<string, { title: string; detail: string }> = {
  SOLD: {
    title: "Listing Marked as Sold",
    detail: "Enquiries are closed because this property is no longer on the market.",
  },
  RENTED: {
    title: "Listing Marked as Rented",
    detail: "Enquiries are closed because this property has already been leased.",
  },
  EXPIRED: {
    title: "Listing Expired",
    detail: "This listing has expired and enquiries are currently closed.",
  },
};

/**
 * Dignified availability restriction notice rendered when a property cannot accept enquiries.
 */
export function PropertyAvailabilityState({
  status,
}: {
  status: PropertyDetailDto["status"];
}) {
  const copy = INACTIVE_STATUS_COPY[status] ?? {
    title: "Listing Currently Unavailable",
    detail: "New enquiries are temporarily unavailable for this listing.",
  };

  return (
    <div
      data-testid="property-availability-state"
      role="status"
      className="rounded-xl border border-warning/35 bg-warning/10 p-3.5 text-xs leading-relaxed"
    >
      <div className="flex items-start gap-2">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-bold text-foreground">{copy.title}</p>
          <p className="text-muted-foreground">{copy.detail}</p>
          <a
            href="#related"
            className="inline-flex items-center gap-1 pt-0.5 font-semibold text-primary hover:underline"
          >
            <span>Explore Similar Active Properties →</span>
          </a>
        </div>
      </div>
    </div>
  );
}
