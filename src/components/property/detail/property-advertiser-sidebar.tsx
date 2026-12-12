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
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  PropertyContactModal,
  type ContactModalTab,
  type ContactViewerPrefill,
} from "@/components/property/detail/property-contact-modal";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { openLaunchRegistration, usePublicReadOnly } from "@/components/shared/public-read-only-context";
import { formatIndianPrice, formatPricePerSqft } from "@/lib/utils/format";
import type { PropertyDetailDto } from "@/types/property-detail";
import type { PropertyDetailConfigPayload } from "@/validations/property-detail";
import {
  DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG,
  DEFAULT_CRM_PLATFORM_SETTINGS,
  type ContactAdvertiserConfigPayload,
} from "@/validations/crm";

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
  const isRental =
    property.transactionType === "RENT" || property.transactionType === "PG";
  const isInactivePublicListing =
    !property.isDemoPreview && !property.isPreviewMode && property.status !== "ACTIVE";
  const launchMode = isPublicLaunchMode();
  const safeEnquiryNotice = /Prompt\s*\d+/i.test(config.labels.enquiryPhaseNotice)
    ? "Your contact details are shared only with this listing's verified advertiser or authorized representative when you submit an enquiry."
    : config.labels.enquiryPhaseNotice;

  return (
    <>
      <aside
        aria-label="Advertiser and Enquiry Panel"
        className="space-y-4 lg:sticky lg:top-[calc(var(--public-header-offset,68px)+1rem)]"
      >
        <Card className="overflow-hidden border-border bg-surface shadow-elevated">
          {/* Compact Listing Price & Reference Strip */}
          <div className="border-b border-border/80 bg-section/80 px-5 py-4">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-display text-2xl font-bold tracking-tight text-primary">
                {compactPrice}
                {isRental ? (
                  <span className="ml-1 text-xs font-medium text-muted-foreground">/ month</span>
                ) : null}
              </p>
              <span className="font-mono text-[11px] font-medium text-muted-foreground">
                {property.referenceCode}
              </span>
            </div>
            {!isRental && perSqftLabel ? (
              <p className="mt-0.5 text-xs font-medium text-muted-foreground">{perSqftLabel}</p>
            ) : null}
          </div>

          <CardHeader className="border-b border-border/70 pb-4 pt-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {config.headings.advertiserCardTitle}
              </span>
              {advertiser.verificationBadgeText ? (
                <Badge variant="success" className="gap-1 text-[10px]">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  <span>{advertiser.verificationBadgeText}</span>
                </Badge>
              ) : null}
            </div>

            <div className="mt-3 flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-primary/5 font-display text-lg font-bold text-primary">
                {advertiser.displayName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <CardTitle className="truncate font-display text-lg font-bold text-foreground">
                  {advertiser.displayName}
                </CardTitle>
                <p className="mt-0.5 text-xs font-semibold text-accent">
                  {advertiser.roleLabel}
                </p>
                {advertiser.organizationName &&
                  advertiser.organizationName !== advertiser.displayName ? (
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {advertiser.organizationName}
                  </p>
                ) : null}
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 pt-4">
            <dl className="space-y-2 text-xs">
              {advertiser.headquartersCity ? (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Operating Base</dt>
                  <dd className="font-semibold text-primary">
                    {advertiser.headquartersCity}
                  </dd>
                </div>
              ) : null}

              {advertiser.establishedYear ? (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Established</dt>
                  <dd className="font-semibold text-primary">
                    {advertiser.establishedYear}
                  </dd>
                </div>
              ) : null}

              {advertiser.reraRegistrationNo ? (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Agency / Builder RERA</dt>
                  <dd className="font-mono font-semibold text-primary">
                    {advertiser.reraRegistrationNo}
                  </dd>
                </div>
              ) : null}

              {advertiser.activeListingsCount > 0 ? (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Published Active Listings</dt>
                  <dd className="font-semibold text-primary">
                    {advertiser.activeListingsCount}
                  </dd>
                </div>
              ) : null}
            </dl>

            <div className="space-y-2.5 pt-1">
              <Button
                type="button"
                variant="accent"
                size="lg"
                disabled={isInactivePublicListing || publicReadOnly}
                className="w-full gap-2 font-semibold shadow-subtle"
                onClick={() => setEnquiryModalMode("enquiry")}
              >
                {publicReadOnly ? <LockKeyhole className="h-4 w-4" aria-hidden="true" /> : <MessageSquare className="h-4 w-4" aria-hidden="true" />}
                <span>
                  {publicReadOnly ? "Locked for launch" : isInactivePublicListing ? "Enquiries Closed" : config.labels.contactCtaLabel}
                </span>
              </Button>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isInactivePublicListing || publicReadOnly}
                  className="w-full gap-1.5 font-semibold"
                  onClick={() => setEnquiryModalMode("callback")}
                >
                  {publicReadOnly ? <LockKeyhole className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" /> : <PhoneCall className="h-3.5 w-3.5 text-accent" aria-hidden="true" />}
                  <span>{publicReadOnly ? "Locked" : contactCms.submitCallbackCtaLabel}</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isInactivePublicListing || publicReadOnly}
                  className="w-full gap-1.5 font-semibold"
                  onClick={() => setEnquiryModalMode("visit")}
                >
                  {publicReadOnly ? <LockKeyhole className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" /> : <CalendarClock className="h-3.5 w-3.5 text-accent" aria-hidden="true" />}
                  <span>{publicReadOnly ? "Locked" : config.labels.siteVisitCtaLabel}</span>
                </Button>
              </div>

              {publicReadOnly ? (
                <p className="text-center text-[11px] text-muted-foreground">Browsing is open. Contact actions unlock after launch.</p>
              ) : !isInactivePublicListing ? (
                <p className="text-center text-[11px] text-muted-foreground">
                  No sign-in required. Site visits are requests pending advertiser confirmation.
                </p>
              ) : null}
            </div>

            <div className="rounded-xl border border-border/80 bg-section/70 p-3.5 text-xs leading-relaxed text-muted-foreground">
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-primary">
                <Lock className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Privacy &amp; Enquiry Protection</span>
              </div>
              <p>{safeEnquiryNotice}</p>
            </div>
          </CardContent>
        </Card>

        {!property.isDemoPreview ? (
          <Card className="border-border bg-surface p-4 shadow-subtle">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-subtle text-accent">
                <Building2 className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-primary">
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
                  <button type="button" onClick={openLaunchRegistration} className="inline-flex items-center gap-1 pt-0.5 font-semibold text-accent hover:underline">
                    <LockKeyhole className="size-3.5" aria-hidden="true" /> Register Now →
                  </button>
                ) : (
                  <Link href={launchMode ? "/post-property" : "/register"} className="inline-block pt-0.5 font-semibold text-accent hover:underline">
                    {launchMode ? "Submit Property Details →" : "Register Now →"}
                  </Link>
                )}
              </div>
            </div>
          </Card>
        ) : null}
      </aside>

      {/* Mobile Bottom Sticky Bar — Hidden when modal is open to avoid overlap */}
      {enquiryModalMode === null ? (
        <div
          data-testid="mobile-sticky-contact-bar"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-elevated backdrop-blur-sm lg:hidden"
        >
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-base font-bold text-primary">
                {compactPrice}
                {isRental ? " / mo" : ""}
              </p>
              <p className="truncate text-[11px] font-medium text-muted-foreground">
                {advertiser.displayName}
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
                className="h-11 w-11 shrink-0 p-0"
              >
                {publicReadOnly ? <LockKeyhole className="h-4 w-4" aria-hidden="true" /> : <PhoneCall className="h-4 w-4 text-accent" aria-hidden="true" />}
              </Button>
              <Button
                type="button"
                variant="accent"
                size="sm"
                disabled={isInactivePublicListing || publicReadOnly}
                onClick={() => setEnquiryModalMode("enquiry")}
                className="h-11 shrink-0 gap-1.5 px-4 font-semibold"
              >
                {publicReadOnly ? <LockKeyhole className="h-4 w-4" aria-hidden="true" /> : <MessageSquare className="h-4 w-4" aria-hidden="true" />}
                <span>
                  {publicReadOnly ? "Locked" : isInactivePublicListing ? "Closed" : config.labels.contactCtaLabel}
                </span>
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Production Contact Advertiser, Callback, Site Visit & Phone Desk Reveal Modal */}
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
