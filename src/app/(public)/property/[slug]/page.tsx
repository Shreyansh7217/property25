import * as React from "react";
import { cache } from "react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { after } from "next/server";
import { notFound } from "next/navigation";
import { SectionSkeleton } from "@/components/loading/property-skeletons";
import { PropertyDetailView } from "@/components/property/detail/property-detail-view";
import { PropertyRelatedSection } from "@/components/property/detail/property-related-and-faq";
import { RecentlyViewedRecorder } from "@/components/property/recently-viewed-recorder";
import { getCachedCurrentActor } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import {
  getPublishedContactAdvertiserCmsConfig,
  getPublishedPropertyDetailCmsConfig,
} from "@/modules/cms/service";
import { getCrmPlatformSettings } from "@/modules/crm/settings-service";
import { recordQualifiedPublicPropertyVisit } from "@/modules/properties/analytics-service";
import {
  getPropertyLocalityContextSummary,
  getPublicPropertyDetailBySlug,
  getRelatedPropertiesForDetail,
} from "@/modules/properties/detail-service";
import { PropertyNotFoundError } from "@/modules/properties/errors";
import { resolvePropertyDetailSeoMetadata } from "@/modules/seo/service";
import {
  buildPropertyListingJsonLd,
  serializeSafeJsonLd,
} from "@/modules/seo/structured-data";
import type {
  PropertyDetailCmsBundle,
  PropertyDetailDto,
} from "@/types/property-detail";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
};

async function fetchPublicOrAuthorizedPreview(
  slug: string,
  previewParam?: string
) {
  const allowDraftPreview = previewParam === "true";
  const actor = await getCachedCurrentActor();
  try {
    return await getPublicPropertyDetailBySlug(slug, {
      actor,
      allowDraftPreview,
    });
  } catch (error) {
    if (error instanceof PropertyNotFoundError) {
      return null;
    }
    throw error;
  }
}

const loadPublicOrAuthorizedPreview =
  typeof cache === "function"
    ? cache(fetchPublicOrAuthorizedPreview)
    : fetchPublicOrAuthorizedPreview;

const loadCachedPropertyDetailCms =
  typeof cache === "function"
    ? cache(getPublishedPropertyDetailCmsConfig)
    : getPublishedPropertyDetailCmsConfig;

const loadCachedContactAdvertiserCms =
  typeof cache === "function"
    ? cache(getPublishedContactAdvertiserCmsConfig)
    : getPublishedContactAdvertiserCmsConfig;

const loadCachedCrmSettings =
  typeof cache === "function"
    ? cache(getCrmPlatformSettings)
    : getCrmPlatformSettings;

async function AsyncRelatedPropertiesSection({
  property,
  config,
}: {
  property: PropertyDetailDto;
  config: PropertyDetailCmsBundle["config"];
}) {
  const related = await getRelatedPropertiesForDetail(
    property,
    config.relatedConfig.maxCards
  );
  const filteredRelated = related.filter(
    (item) => item.id !== property.id && item.slug !== property.slug
  );
  return (
    <PropertyRelatedSection
      items={filteredRelated}
      config={config}
      isDemoPreview={property.isDemoPreview}
      citySlugOrName={property.location.city}
    />
  );
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps): Promise<Metadata> {
  const [{ slug }, query, cms] = await Promise.all([
    params,
    searchParams,
    loadCachedPropertyDetailCms(),
  ]);

  const property = await loadPublicOrAuthorizedPreview(slug, query.preview);
  if (!property) {
    notFound();
  }

  return resolvePropertyDetailSeoMetadata({
    property,
    cmsTitleTemplate: cms.config.seoTitleTemplate,
    cmsDescriptionTemplate: cms.config.seoDescriptionTemplate,
    cmsDefaultOgImageUrl: cms.config.defaultOgImageUrl,
  });
}

export default async function PropertyDetailPage({
  params,
  searchParams,
}: PageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);

  const [property, cms, contactCmsBundle, crmSettings, actor] = await Promise.all([
    loadPublicOrAuthorizedPreview(slug, query.preview),
    loadCachedPropertyDetailCms(),
    loadCachedContactAdvertiserCms(),
    loadCachedCrmSettings(),
    getCachedCurrentActor(),
  ]);

  if (!property) {
    notFound();
  }

  // Fetch viewer profile (only if authenticated) and lightweight locality context in parallel
  const [viewerUser, localityContext] = await Promise.all([
    actor?.isAuthenticated && actor.userId && isDatabaseConfigured()
      ? prisma.user.findUnique({
          where: { id: actor.userId },
          select: { fullName: true, email: true, phone: true },
        })
      : Promise.resolve(null),
    getPropertyLocalityContextSummary(property.location),
  ]);

  if (!property.isPreviewMode && property.status === "ACTIVE") {
    const hdrs = await headers();
    const viewerIp =
      hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      hdrs.get("x-real-ip") ??
      null;
    const userAgent = hdrs.get("user-agent") ?? null;
    // Counted after the page is sent, so the visit neither delays the page nor is lost with it.
    after(() =>
      recordQualifiedPublicPropertyVisit({
        propertyId: property.id,
        isPreviewMode: property.isPreviewMode,
        actor,
        viewerKey: viewerIp,
        userAgent,
      }).catch(() => undefined)
    );
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const jsonLd = !property.isPreviewMode
    ? buildPropertyListingJsonLd({
        slug: property.slug,
        title: property.title,
        description: property.description,
        price: property.price,
        publishedAt: property.publishedAt,
        updatedAt: property.updatedAt,
        locality: property.location.locality,
        city: property.location.city,
        state: property.location.state,
        pincode: property.location.pincode,
        bedrooms: property.bedrooms,
        bathrooms: property.bathrooms,
        carpetAreaSqft: property.carpetAreaSqft,
        photoUrls: property.categorizedMedia.photos.map((p) => p.url),
        breadcrumbs: property.breadcrumbs.map((crumb) => ({
          name: crumb.label,
          href: crumb.href ?? `/property/${property.slug}`,
        })),
        baseUrl,
      })
    : null;

  const relatedSlot =
    cms.config.visibility.showRelatedProperties && !property.isPreviewMode ? (
      <React.Suspense
        fallback={
          <SectionSkeleton
            titleWidth="w-52"
            subtitleWidth="w-72"
            cardCount={4}
            columns={4}
            label="Loading similar properties..."
          />
        }
      >
        <AsyncRelatedPropertiesSection property={property} config={cms.config} />
      </React.Suspense>
    ) : null;

  return (
    <>
      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeSafeJsonLd(jsonLd),
          }}
        />
      ) : null}
      {property.isDemoPreview ? null : <RecentlyViewedRecorder slug={property.slug} />}
      <PropertyDetailView
        property={property}
        relatedProperties={[]}
        relatedSectionSlot={relatedSlot}
        localityContext={localityContext}
        cms={cms}
        contactCms={contactCmsBundle.config}
        viewerPrefill={{
          isAuthenticated: Boolean(actor?.isAuthenticated),
          fullName: viewerUser?.fullName ?? undefined,
          email: viewerUser?.email ?? undefined,
          phone: viewerUser?.phone ?? undefined,
        }}
        allowGuestEnquiries={crmSettings.allowGuestEnquiries}
        allowGuestSiteVisits={crmSettings.allowGuestSiteVisits}
        allowContactReveal={crmSettings.allowContactReveal}
        consentTextVersion={crmSettings.consentTextVersion}
        consentTextBody={crmSettings.consentTextBody}
      />
    </>
  );
}
