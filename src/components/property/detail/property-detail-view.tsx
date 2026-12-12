import Link from "next/link";
import * as React from "react";
import { PropertyBreadcrumbs } from "@/components/property/detail/property-breadcrumbs";
import { PropertyDetailHero } from "@/components/property/detail/property-detail-hero";
import { PropertyMediaShowcase } from "@/components/property/detail/property-media-showcase";
import {
  PropertyHighlightsGrid,
  PropertyOverviewSection,
} from "@/components/property/detail/property-highlights-and-overview";
import { PropertyPriceAreaBreakdown } from "@/components/property/detail/property-price-area-breakdown";
import {
  PropertyAmenitiesSection,
  PropertyFloorPlansSection,
  PropertySpecificationsSection,
} from "@/components/property/detail/property-specifications-section";
import { PropertyLocationSection } from "@/components/property/detail/property-location-section";
import { PropertyAdvertiserSidebar } from "@/components/property/detail/property-advertiser-sidebar";
import type { ContactViewerPrefill } from "@/components/property/detail/property-contact-modal";
import {
  PropertyFaqsAndCompliance,
  PropertyRelatedSection,
} from "@/components/property/detail/property-related-and-faq";
import type { PropertySummary } from "@/types";
import type { PropertyDetailCmsBundle, PropertyDetailDto } from "@/types/property-detail";
import {
  DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG,
  DEFAULT_CRM_PLATFORM_SETTINGS,
  type ContactAdvertiserConfigPayload,
} from "@/validations/crm";

export interface PropertyDetailViewProps {
  property: PropertyDetailDto;
  relatedProperties: readonly PropertySummary[];
  cms: PropertyDetailCmsBundle;
  contactCms?: ContactAdvertiserConfigPayload;
  viewerPrefill?: ContactViewerPrefill | null;
  allowGuestEnquiries?: boolean;
  allowGuestSiteVisits?: boolean;
  allowContactReveal?: boolean;
  consentTextVersion?: string;
  consentTextBody?: string;
}

export function PropertyDetailView({
  property,
  relatedProperties,
  cms,
  contactCms = DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG,
  viewerPrefill = null,
  allowGuestEnquiries = DEFAULT_CRM_PLATFORM_SETTINGS.allowGuestEnquiries,
  allowGuestSiteVisits = DEFAULT_CRM_PLATFORM_SETTINGS.allowGuestSiteVisits,
  allowContactReveal = DEFAULT_CRM_PLATFORM_SETTINGS.allowContactReveal,
  consentTextVersion = DEFAULT_CRM_PLATFORM_SETTINGS.consentTextVersion,
  consentTextBody = DEFAULT_CRM_PLATFORM_SETTINGS.consentTextBody,
}: PropertyDetailViewProps) {
  const { config, faqs } = cms;
  const { visibility } = config;

  const filteredRelated = relatedProperties.filter(
    (item) => item.id !== property.id && item.slug !== property.slug
  );

  const sectionNodes: Record<
    (typeof config.sectionOrder)[number],
    React.ReactNode
  > = {
    overview: visibility.showOverview ? (
      <PropertyOverviewSection key="overview" property={property} config={config} />
    ) : null,
    pricing: visibility.showPriceAreaBreakdown ? (
      <PropertyPriceAreaBreakdown key="pricing" property={property} config={config} />
    ) : null,
    specifications: visibility.showDynamicSpecifications ? (
      <PropertySpecificationsSection
        key="specifications"
        property={property}
        config={config}
      />
    ) : null,
    amenities: visibility.showAmenities ? (
      <PropertyAmenitiesSection key="amenities" property={property} config={config} />
    ) : null,
    floorPlans: visibility.showFloorPlans ? (
      <PropertyFloorPlansSection key="floorPlans" property={property} config={config} />
    ) : null,
    location: visibility.showLocationMap ? (
      <PropertyLocationSection key="location" property={property} config={config} />
    ) : null,
    related: null,
  };

  const navLinks: Array<{ href: string; label: string }> = [];
  if (visibility.showOverview) navLinks.push({ href: "#overview", label: "Overview" });
  if (visibility.showPriceAreaBreakdown) navLinks.push({ href: "#pricing", label: "Price & Area" });
  if (visibility.showDynamicSpecifications)
    navLinks.push({ href: "#specifications", label: "Specifications" });
  if (visibility.showAmenities && property.amenities.length > 0)
    navLinks.push({ href: "#amenities", label: "Amenities" });
  if (visibility.showFloorPlans && property.categorizedMedia.floorPlans.length > 0)
    navLinks.push({ href: "#floor-plans", label: "Floor Plans" });
  if (visibility.showLocationMap) navLinks.push({ href: "#location", label: "Location" });
  if (visibility.showRelatedProperties)
    navLinks.push({ href: "#related", label: "Similar Properties" });

  return (
    <article className="min-h-screen min-h-[100dvh] bg-section pb-32 pt-5 sm:pb-16 sm:pt-7">
      {property.requiresPhoneVerification && <section className="mx-4 mb-5 max-w-5xl rounded-2xl border border-primary/20 bg-surface p-6 lg:mx-auto"><h2 className="text-xl font-semibold">Explore the complete property</h2><p className="my-3 text-sm text-muted-foreground">Sign in and add your mobile number to view property photos and the exact location. Property Viewers do not need an OTP.</p><div className="flex flex-wrap gap-4">{viewerPrefill?.isAuthenticated ? <Link className="rounded-lg bg-primary px-4 py-2 text-white" href={`/complete-profile?next=${encodeURIComponent(`/property/${property.slug}`)}`}>Complete mobile details</Link> : <><Link className="rounded-lg bg-primary px-4 py-2 text-white" href={`/login?redirectTo=${encodeURIComponent(`/property/${property.slug}`)}`}>Sign In</Link><Link className="rounded-lg border px-4 py-2" href={`/register?redirectTo=${encodeURIComponent(`/property/${property.slug}`)}`}>Create Free Account</Link></>}</div></section>}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <PropertyBreadcrumbs items={property.breadcrumbs} />

        {/* Layout Variants driven cleanly by CMS */}
        {config.layoutVariant === "classic" ? (
          <div className="space-y-5">
            <PropertyDetailHero property={property} config={config} />
            {visibility.showGallery ? (
              <PropertyMediaShowcase
                title={property.title}
                categorizedMedia={property.categorizedMedia}
                mediaPolicy={config.mediaPolicy}
              />
            ) : null}
          </div>
        ) : (
          <div className="space-y-5">
            {visibility.showGallery ? (
              <PropertyMediaShowcase
                title={property.title}
                categorizedMedia={property.categorizedMedia}
                mediaPolicy={config.mediaPolicy}
              />
            ) : null}
            <PropertyDetailHero property={property} config={config} />
          </div>
        )}

        {/* Section Anchor Navigation */}
        {navLinks.length > 0 ? (
          <nav
            aria-label="Property sections"
            className="no-scrollbar sticky top-[var(--public-header-offset,68px)] z-20 -mx-4 mt-6 flex items-center gap-1 overflow-x-auto border-y border-border bg-surface/95 px-4 py-2 text-xs font-semibold text-ink-slate shadow-architectural backdrop-blur-md sm:mx-0 sm:rounded-xl sm:border sm:px-3"
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 transition-colors duration-fast hover:bg-section hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {link.label}
              </a>
            ))}
          </nav>
        ) : null}

        {/* Two-Column Main Content + Sticky Advertiser Sidebar */}
        <div className="mt-6 grid grid-cols-1 gap-7 lg:grid-cols-12">
          <div className="min-w-0 space-y-6 lg:col-span-8">
            {visibility.showHighlights ? (
              <PropertyHighlightsGrid
                highlights={property.highlights}
                heading={config.headings.highlightsHeading}
              />
            ) : null}

            {config.sectionOrder
              .filter((sectionKey) => sectionKey !== "related")
              .map((sectionKey) => sectionNodes[sectionKey])}

            <PropertyFaqsAndCompliance config={config} faqs={faqs} />
          </div>

          {visibility.showAdvertiserCard ? (
            <div className="lg:col-span-4">
              <PropertyAdvertiserSidebar
                property={property}
                config={config}
                contactCms={contactCms}
                viewerPrefill={viewerPrefill}
                allowGuestEnquiries={allowGuestEnquiries}
                allowGuestSiteVisits={allowGuestSiteVisits}
                allowContactReveal={allowContactReveal}
                consentTextVersion={consentTextVersion}
                consentTextBody={consentTextBody}
              />
            </div>
          ) : null}
        </div>

        {/* Full-Width Related Properties Section */}
        {visibility.showRelatedProperties ? (
          <div className="mt-12 border-t border-border pt-10">
            <PropertyRelatedSection
              items={filteredRelated}
              config={config}
              isDemoPreview={property.isDemoPreview}
              citySlugOrName={property.location.city}
            />
          </div>
        ) : null}
      </div>
    </article>
  );
}
