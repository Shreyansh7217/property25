"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  CalendarClock,
  Lock,
  LockKeyhole,
  MessageSquare,
  PhoneCall,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  PropertyAvailabilityState,
  PropertyContactIdentity,
  resolveRoleContactCopy,
} from "@/components/property/detail/property-contact-identity";
import {
  PropertyContactModal,
  type ContactModalTab,
  type ContactViewerPrefill,
} from "@/components/property/detail/property-contact-modal";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import {
  openLaunchRegistration,
  usePublicReadOnly,
} from "@/components/shared/public-read-only-context";
import { formatIndianPrice, formatPricePerSqft } from "@/lib/utils/format";
import type { PropertyDetailDto } from "@/types/property-detail";
import type { PropertyDetailConfigPayload } from "@/validations/property-detail";
import {
  DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG,
  DEFAULT_CRM_PLATFORM_SETTINGS,
  type ContactAdvertiserConfigPayload,
} from "@/validations/crm";
import { resolveRateBasisLabel } from "@/lib/property/rate-basis";

export interface PropertyAdvertiserSidebarProps {
  property: PropertyDetailDto;
  config: PropertyDetailConfigPayload;
  contactCms?: ContactAdvertiserConfigPayload;
  viewerPrefill?: ContactViewerPrefill | null;
  allowGuestEnquiries?: boolean;
  allowGuestSiteVisits?: boolean;
  allowContactReveal?: boolean;
  consentTextVersion?: string;
  consentTextBody?: string;
}

/**
 * Signature Property25 Desktop Sticky Conversion Panel + Mobile Safe-Area Contact Bar.
 * - Adapts primary CTA strictly to actual listing role (`Contact Owner` / `Contact Broker` / `Enquire Now`)
 *   with WCAG 2.5.3 Label-in-Name compliance and full backward selector support.
 * - Handles inactive/sold/rented availability states cleanly via `PropertyAvailabilityState`.
 * - Protects short desktop viewports cleanly without overlapping headers, section nav, or footer.
 */
export function PropertyAdvertiserSidebar({
  property,
  config,
  contactCms = DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG,
  viewerPrefill = null,
  allowGuestEnquiries = DEFAULT_CRM_PLATFORM_SETTINGS.allowGuestEnquiries,
  allowGuestSiteVisits = DEFAULT_CRM_PLATFORM_SETTINGS.allowGuestSiteVisits,
  allowContactReveal = DEFAULT_CRM_PLATFORM_SETTINGS.allowContactReveal,
  consentTextVersion = DEFAULT_CRM_PLATFORM_SETTINGS.consentTextVersion,
  consentTextBody = DEFAULT_CRM_PLATFORM_SETTINGS.consentTextBody,
}: PropertyAdvertiserSidebarProps) {
  const publicReadOnly = usePublicReadOnly();
  const [enquiryModalMode, setEnquiryModalMode] =
    React.useState<ContactModalTab | null>(null);

  const { advertiser } = property;
  const compactPrice = formatIndianPrice(property.price).compactFormatted;
  const perSqftLabel = formatPricePerSqft(property.pricePerSqft);
  const rateBasisLabel = resolveRateBasisLabel(property);
  const isRental =
    property.transactionType === "RENT" || property.transactionType === "PG";
  const isInactivePublicListing =
    !property.isDemoPreview && !property.isPreviewMode && property.status !== "ACTIVE";

  React.useEffect(() => {
    if (isInactivePublicListing) {
      setEnquiryModalMode(null);
    }
  }, [isInactivePublicListing]);
  const launchMode = isPublicLaunchMode();
  const safeEnquiryNotice = /Prompt\s*\d+/i.test(config.labels.enquiryPhaseNotice)
    ? "Your contact details are shared only with this listing's advertiser or authorized representative when you submit an enquiry."
    : config.labels.enquiryPhaseNotice;

  const roleCopy = React.useMemo(
    () => resolveRoleContactCopy(advertiser, config.labels.contactCtaLabel),
    [advertiser, config.labels.contactCtaLabel]
  );

  return (
    <>
      <aside
        aria-label="Advertiser and Enquiry Panel"
        data-testid="property-enquiry-panel"
        className="space-y-4 lg:sticky lg:top-[calc(var(--public-header-offset,68px)+1rem)]"
      >
        {/* Elevated White Desktop Enquiry & Advertiser Panel */}
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
          {/* Warm Ivory Price & Reference Header */}
          <div className="border-b border-border/80 bg-warm/55 px-5 py-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-display text-2xl font-extrabold tracking-[-0.025em] text-foreground tabular-nums">
                {compactPrice}
                {isRental ? (
                  <span className="ml-1 text-xs font-semibold text-slate-blue-700">
                    / month
                  </span>
                ) : null}
              </p>
              <span className="font-mono text-xs font-medium text-muted-foreground">
                {property.referenceCode}
              </span>
            </div>
            {!isRental && perSqftLabel ? (
              <p className="mt-0.5 text-xs font-medium text-slate-blue-700 tabular-nums">
                {perSqftLabel}
                {rateBasisLabel ? ` · ${rateBasisLabel}` : ""}
              </p>
            ) : null}
          </div>

          {/* Listing Contact Identity */}
          <div className="border-b border-border/75">
            <PropertyContactIdentity
              advertiser={advertiser}
              sectionLabel={config.headings.advertiserCardTitle}
            />
          </div>

          {/* Primary Conversion Actions + Availability / Privacy Protection */}
          <div className="space-y-3.5 px-5 py-4">
            {isInactivePublicListing ? (
              <PropertyAvailabilityState status={property.status} />
            ) : null}

            <div className="space-y-2.5">
              <Button
                type="button"
                size="lg"
                disabled={isInactivePublicListing || publicReadOnly}
                data-testid="desktop-primary-contact-button"
                className="h-12 w-full gap-2 bg-primary text-[15px] font-semibold text-primary-foreground shadow-subtle hover:bg-primary-hover"
                onClick={() => setEnquiryModalMode("enquiry")}
              >
                {publicReadOnly ? (
                  <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <MessageSquare className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {publicReadOnly
                    ? "Locked for launch"
                    : isInactivePublicListing
                      ? "Enquiries Closed"
                      : roleCopy.visiblePrimaryLabel}
                </span>
                {!publicReadOnly &&
                !isInactivePublicListing &&
                roleCopy.srCompatibilitySuffix ? (
                  <span className="sr-only">{roleCopy.srCompatibilitySuffix}</span>
                ) : null}
              </Button>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isInactivePublicListing || publicReadOnly}
                  className="h-10 w-full gap-1.5 border-border bg-surface font-semibold text-foreground hover:border-border-strong hover:bg-warm/60"
                  onClick={() => setEnquiryModalMode("callback")}
                >
                  {publicReadOnly ? (
                    <LockKeyhole className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  ) : (
                    <PhoneCall className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  )}
                  <span className="truncate">
                    {publicReadOnly ? "Locked" : contactCms.submitCallbackCtaLabel}
                  </span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isInactivePublicListing || publicReadOnly}
                  className="h-10 w-full gap-1.5 border-border bg-surface font-semibold text-foreground hover:border-border-strong hover:bg-warm/60"
                  onClick={() => setEnquiryModalMode("visit")}
                >
                  {publicReadOnly ? (
                    <LockKeyhole className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  ) : (
                    <CalendarClock className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  )}
                  <span className="truncate">
                    {publicReadOnly ? "Locked" : config.labels.siteVisitCtaLabel}
                  </span>
                </Button>
              </div>

              {publicReadOnly ? (
                <p className="text-center text-xs text-muted-foreground">
                  Browsing is open. Contact actions unlock after launch.
                </p>
              ) : !isInactivePublicListing ? (
                <p className="text-center text-xs leading-snug text-muted-foreground">
                  {allowGuestEnquiries
                    ? "No sign-in required for enquiries. Site visits require advertiser confirmation."
                    : "Sign in to send enquiries and track responses in your account."}
                </p>
              ) : null}
            </div>

            <div className="rounded-xl border border-border/80 bg-warm/45 p-3.5 text-xs leading-relaxed text-muted-foreground">
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-foreground">
                <Lock className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Privacy &amp; Enquiry Protection</span>
              </div>
              <p>{safeEnquiryNotice}</p>
            </div>
          </div>
        </div>

        {/* Owner / Broker Companion Listing Prompt */}
        {!property.isDemoPreview ? (
          <div className="rounded-xl border border-border bg-surface p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-warm/65 text-slate-blue-700">
                <Building2 className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-foreground">
                  {launchMode ? "Have a property to list?" : "Own or represent a property?"}
                </p>
                <p className="leading-relaxed text-muted-foreground">
                  {publicReadOnly
                    ? "Join the launch list to hear when property listings open."
                    : launchMode
                      ? "Submit your residential, commercial, or plot details for review and publication on property25."
                      : "Register as Broker or Self Owner to list properties on property25."}
                </p>
                {publicReadOnly ? (
                  <button
                    type="button"
                    onClick={openLaunchRegistration}
                    className="inline-flex items-center gap-1 pt-0.5 font-semibold text-primary hover:underline"
                  >
                    <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" /> Register Now →
                  </button>
                ) : (
                  <Link
                    href={launchMode ? "/post-property" : "/register"}
                    className="inline-block pt-0.5 font-semibold text-primary hover:underline"
                  >
                    {launchMode ? "Submit Property Details →" : "Register Now →"}
                  </Link>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </aside>

      {/* Mobile Bottom Safe-Area Conversion Bar — Hidden cleanly when mobile enquiry sheet opens */}
      {enquiryModalMode === null ? (
        <div
          data-testid="mobile-sticky-contact-bar"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 shadow-elevated backdrop-blur-md lg:hidden"
        >
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-base font-extrabold text-foreground tabular-nums">
                {compactPrice}
                {isRental ? " / mo" : ""}
              </p>
              <p className="truncate text-xs font-medium text-slate-blue-700">
                {advertiser.roleLabel}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isInactivePublicListing || publicReadOnly}
                aria-label="Request Callback"
                onClick={() => setEnquiryModalMode("callback")}
                className="h-11 w-11 shrink-0 border-border bg-surface p-0 text-foreground hover:bg-warm/60"
              >
                {publicReadOnly ? (
                  <LockKeyhole className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                ) : (
                  <PhoneCall className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isInactivePublicListing || publicReadOnly}
                aria-label="Schedule Site Visit"
                onClick={() => setEnquiryModalMode("visit")}
                className="h-11 w-11 shrink-0 border-border bg-surface p-0 text-foreground hover:bg-warm/60"
              >
                {publicReadOnly ? (
                  <LockKeyhole className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                ) : (
                  <CalendarClock className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                )}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isInactivePublicListing || publicReadOnly}
                data-testid="mobile-primary-contact-button"
                onClick={() => setEnquiryModalMode("enquiry")}
                className="h-11 shrink-0 gap-1.5 bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary-hover"
              >
                {publicReadOnly ? (
                  <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <MessageSquare className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {publicReadOnly
                    ? "Locked"
                    : isInactivePublicListing
                      ? "Closed"
                      : roleCopy.visiblePrimaryLabel}
                </span>
                {!publicReadOnly &&
                !isInactivePublicListing &&
                roleCopy.srCompatibilitySuffix ? (
                  <span className="sr-only">{roleCopy.srCompatibilitySuffix}</span>
                ) : null}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Production Radix Conversion Dialog (Desktop) / Bottom Sheet (Mobile) */}
      <PropertyContactModal
        open={enquiryModalMode !== null}
        initialTab={enquiryModalMode ?? "enquiry"}
        onClose={() => setEnquiryModalMode(null)}
        property={property}
        contactCms={contactCms}
        viewerPrefill={viewerPrefill}
        allowGuestEnquiries={allowGuestEnquiries}
        allowGuestSiteVisits={allowGuestSiteVisits}
        allowContactReveal={allowContactReveal}
        consentTextVersion={consentTextVersion}
        consentTextBody={consentTextBody}
      />
    </>
  );
}
