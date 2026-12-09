import { cache } from "react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { PropertyDetailView } from "@/components/property/detail/property-detail-view";
import { getCachedCurrentActor } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import {
  getPublishedContactAdvertiserCmsConfig,
  getPublishedPropertyDetailCmsConfig,
} from "@/modules/cms/service";
import { getCrmPlatformSettings } from "@/modules/crm/settings-service";
import { recordQualifiedPublicPropertyVisit } from "@/modules/properties/analytics-service";
import {
  getPublicPropertyDetailBySlug,
  getRelatedPropertiesForDetail,
} from "@/modules/properties/detail-service";
import { PropertyNotFoundError } from "@/modules/properties/errors";
import { resolvePropertyDetailSeoMetadata } from "@/modules/seo/service";
import { buildPropertyListingJsonLd } from "@/modules/seo/structured-data";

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

export async function generateMetadata({
  params,
  searchParams,
}: PageProps): Promise<Metadata> {
  const [{ slug }, query, cms] = await Promise.all([
    params,
    searchParams,
    getPublishedPropertyDetailCmsConfig(),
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
    getPublishedPropertyDetailCmsConfig(),
    getPublishedContactAdvertiserCmsConfig(),
    getCrmPlatformSettings(),
    getCachedCurrentActor(),
  ]);

  if (!property) {
    notFound();
  }

  const [viewerUser, related] = await Promise.all([
    actor?.isAuthenticated && actor.userId && isDatabaseConfigured()
      ? prisma.user.findUnique({
          where: { id: actor.userId },
          select: { fullName: true, email: true, phone: true },
        })
      : Promise.resolve(null),
    cms.config.visibility.showRelatedProperties && !property.isPreviewMode
      ? getRelatedPropertiesForDetail(property, cms.config.relatedConfig.maxCards)
      : Promise.resolve([]),
  ]);

  if (!property.isPreviewMode && property.status === "ACTIVE") {
    const hdrs = await headers();
    const viewerIp =
      hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      hdrs.get("x-real-ip") ??
      null;
    const userAgent = hdrs.get("user-agent") ?? null;
    void recordQualifiedPublicPropertyVisit({
      propertyId: property.id,
      isPreviewMode: property.isPreviewMode,
      actor,
      viewerKey: viewerIp,
      userAgent,
    }).catch(() => undefined);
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

  return (
    <>
      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
      ) : null}
      <PropertyDetailView
        property={property}
        relatedProperties={related}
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
