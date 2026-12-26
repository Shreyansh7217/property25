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
import {
  PropertyDeveloperInformation,
  PropertyProjectOverview,
} from "@/components/property/detail/property-project-and-developer";
import { PropertyLocationSection } from "@/components/property/detail/property-location-section";
import { PropertyListingMetadata } from "@/components/property/detail/property-listing-metadata";
import { PropertyAdvertiserSidebar } from "@/components/property/detail/property-advertiser-sidebar";
import { toCompareTrayEntry } from "@/lib/compare/tray-entry";
import { PropertyInteractionProvider } from "@/components/property/detail/property-interaction-context";
import {
  PropertySectionNavigation,
  type PropertySectionNavItem,
} from "@/components/property/detail/property-section-nav";
import { RecentlyViewedProperties } from "@/components/property/recently-viewed-properties";
import type { ContactViewerPrefill } from "@/components/property/detail/property-contact-modal";
import {
  PropertyFaqsAndCompliance,
  PropertyRelatedSection,
} from "@/components/property/detail/property-related-and-faq";
import { resolveIllustrationKind } from "@/lib/property/listing-media";
import type { LocalityPoiItemDto } from "@/lib/locality/intelligence-engine";
import type { PropertySummary } from "@/types";
import type {
  PropertyDetailCmsBundle,
  PropertyDetailDto,
  PropertyLocalityContextSummary,
} from "@/types/property-detail";
import {
  DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG,
  DEFAULT_CRM_PLATFORM_SETTINGS,
  type ContactAdvertiserConfigPayload,
} from "@/validations/crm";

export interface PropertyDetailViewProps {
  property: PropertyDetailDto;
  relatedProperties: readonly PropertySummary[];
  /** Optional streamed React Suspense slot for progressive Related Properties loading. */
  relatedSectionSlot?: React.ReactNode;
  /** Optional truthful locality context derived strictly from active published DB listings. */
  localityContext?: PropertyLocalityContextSummary | null;
  /** Optional preloaded nearby facilities (used for SSR hydration or isolated tests). */
  initialNearbyPois?: readonly LocalityPoiItemDto[];
  initialNearbyProviderStatus?: "CONFIGURED" | "UNCONFIGURED" | "PROVIDER_ERROR";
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
  relatedSectionSlot,
  localityContext = null,
  initialNearbyPois,
  initialNearbyProviderStatus,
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

  const hasProject = Boolean(property.project);
  const hasStandaloneDeveloper =
    !hasProject &&
    property.advertiser.roleType === "BUILDER" &&
    Boolean(
      property.advertiser.organizationSlug ||
        property.advertiser.logoUrl ||
        property.advertiser.headquartersCity ||
        property.advertiser.establishedYear ||
        property.advertiser.organizationDescription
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
      <React.Fragment key="floorPlans">
        <PropertyFloorPlansSection property={property} config={config} />
        {hasProject ? <PropertyProjectOverview property={property} /> : null}
        {hasStandaloneDeveloper ? (
          <section
            id="developer"
            aria-label="Developer Information"
            className="scroll-mt-32 border-t border-border pt-7"
          >
            <PropertyDeveloperInformation property={property} />
          </section>
        ) : null}
      </React.Fragment>
    ) : hasProject ? (
      <PropertyProjectOverview key="floorPlans-project" property={property} />
    ) : null,
    location: visibility.showLocationMap ? (
      <PropertyLocationSection
        key="location"
        property={property}
        config={config}
        localityContext={localityContext}
        initialNearbyPois={initialNearbyPois}
        initialNearbyProviderStatus={initialNearbyProviderStatus}
      />
    ) : null,
    related: null,
  };

  // Build dynamic anchor navigation strictly matching rendered sections & CMS order
  const navItems: PropertySectionNavItem[] = [];
  for (const key of config.sectionOrder) {
    if (key === "overview" && visibility.showOverview) {
      navItems.push({ id: "overview", href: "#overview", label: "Overview" });
    } else if (key === "pricing" && visibility.showPriceAreaBreakdown) {
      navItems.push({ id: "pricing", href: "#pricing", label: "Price & Financials" });
    } else if (key === "specifications" && visibility.showDynamicSpecifications) {
      navItems.push({ id: "specifications", href: "#specifications", label: "Details" });
    } else if (key === "amenities" && visibility.showAmenities && property.amenities.length > 0) {
      navItems.push({ id: "amenities", href: "#amenities", label: "Amenities" });
    } else if (key === "floorPlans") {
      if (visibility.showFloorPlans && property.categorizedMedia.floorPlans.length > 0) {
        navItems.push({ id: "floor-plans", href: "#floor-plans", label: "Floor Plans" });
      }
      if (hasProject) {
        navItems.push({ id: "project", href: "#project", label: "Project" });
      }
    } else if (key === "location" && visibility.showLocationMap) {
      navItems.push({ id: "location", href: "#location", label: "Location" });
    } else if (key === "related" && visibility.showRelatedProperties) {
      navItems.push({ id: "related", href: "#related", label: "Similar Properties" });
    }
  }

  const locationSummary = [property.location.locality, property.location.city]
    .filter(Boolean)
    .join(", ");

  const galleryElement = visibility.showGallery ? (
    <PropertyMediaShowcase
      title={property.title}
      categorizedMedia={property.categorizedMedia}
      mediaPolicy={config.mediaPolicy}
      requiresPhoneVerification={Boolean(property.requiresPhoneVerification)}
      isViewerAuthenticated={Boolean(viewerPrefill?.isAuthenticated)}
      propertySlug={property.slug}
      reraRegistrationNo={property.reraRegistrationNo}
      isVerified={property.isVerified}
      lockedMedia={property.lockedMedia}
      illustration={resolveIllustrationKind(property)}
    />
  ) : null;

  const isClassic = config.layoutVariant === "classic";

  return (
    <PropertyInteractionProvider
      propertyId={property.id}
      propertySlug={property.slug}
      propertyTitle={property.title}
      locationLabel={locationSummary}
      initialIsSaved={property.initialIsSaved}
      isDemoPreview={property.isDemoPreview}
      savedEntry={toCompareTrayEntry(property)}
    >
      <article className="min-h-screen min-h-[100dvh] bg-surface pb-28 pt-4 sm:pt-6 lg:pb-0">
        {/* Main Architectural Marketplace Container (1360px) */}
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
          <PropertyBreadcrumbs items={property.breadcrumbs} />

          {/* Classic CMS Layout: Identity Above Gallery | Default Gallery-Top: Photography First */}
          {isClassic ? (
            <div className="space-y-5">
              <PropertyDetailHero property={property} config={config} />
              {galleryElement}
            </div>
          ) : (
            galleryElement
          )}

          {/* Two-Column Main Workspace (~68% Left / ~32% Sticky Right Enquiry Rail) */}
          <div className="mt-6 grid grid-cols-1 gap-8 lg:mt-7 lg:grid-cols-12 lg:gap-9 xl:gap-10">
            <div
              className={
                visibility.showAdvertiserCard
                  ? "min-w-0 space-y-6 lg:col-span-8"
                  : "min-w-0 space-y-6 lg:col-span-12"
              }
            >
              {/* Default Gallery-Top renders Property Identity & Price immediately beside the Sticky Enquiry Panel */}
              {!isClassic ? (
                <PropertyDetailHero
                  property={property}
                  config={config}
                  embeddedInColumn
                />
              ) : null}

              {/* Warm Ivory Creme Category-Aware Overview Facts */}
              {visibility.showHighlights ? (
                <PropertyHighlightsGrid
                  highlights={property.highlights}
                  heading={config.headings.highlightsHeading}
                />
              ) : null}

              {/* Compact Sticky Section Anchor Navigation (scoped inside main column — zero collision with sticky rail) */}
              <PropertySectionNavigation items={navItems} />

              {/* Clean Editorial Sections Separated by Subtle Hairline Dividers */}
              <div className="space-y-7">
                {config.sectionOrder
                  .filter((sectionKey) => sectionKey !== "related")
                  .map((sectionKey) => sectionNodes[sectionKey])}

                <PropertyListingMetadata property={property} config={config} />

                <PropertyFaqsAndCompliance config={config} faqs={faqs} />
              </div>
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
        </div>

        {/* Full-Width Warm Ivory Similar Properties Band (Progressive Suspense Streaming) */}
        {visibility.showRelatedProperties ? (
          <div className="mt-12 border-t border-border bg-warm/35 py-10 sm:mt-14 sm:py-12">
            <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
              {relatedSectionSlot !== undefined ? (
                relatedSectionSlot
              ) : (
                <PropertyRelatedSection
                  items={filteredRelated}
                  config={config}
                  isDemoPreview={property.isDemoPreview}
                  citySlugOrName={property.location.city}
                />
              )}
            </div>
          </div>
        ) : null}
        {property.isDemoPreview ? null : (
          <RecentlyViewedProperties
            excludeSlug={property.slug}
            className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-8"
          />
        )}
      </article>
    </PropertyInteractionProvider>
  );
}
