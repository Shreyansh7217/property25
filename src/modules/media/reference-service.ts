import type { MediaReferenceEntityType, Prisma } from "@/lib/db/types";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";

export interface MediaReferenceTargetInput {
  assetId: string;
  fieldKey?: string;
  label?: string | null;
  href?: string | null;
  isPublished?: boolean;
  transformationOverride?: unknown;
}

export interface MediaAssetReferenceDetail {
  id: string;
  source: "EXPLICIT_REF" | "DIRECT_FK" | "PUBLISHED_REVISION";
  entityType: string;
  entityId: string;
  fieldKey: string;
  label: string;
  href: string | null;
  isPublished: boolean;
}

/**
 * Transactionally reconciles MediaReference rows for a given consuming entity
 * (Property, CmsPage sections, EditorialArticle, BrandingConfiguration, Organization logo, User avatar).
 */
export async function syncEntityMediaReferences(
  tx: Prisma.TransactionClient,
  entityType: MediaReferenceEntityType,
  entityId: string,
  targets: MediaReferenceTargetInput[]
): Promise<void> {
  if (!tx.mediaReference || typeof tx.mediaReference.deleteMany !== "function") {
    return;
  }

  await tx.mediaReference.deleteMany({
    where: { entityType, entityId },
  });

  if (targets.length === 0) return;

  const uniqueKeys = new Set<string>();
  const deduped = targets.filter((t) => {
    const fieldKey = t.fieldKey ?? "default";
    const key = `${t.assetId}:${fieldKey}`;
    if (!t.assetId || uniqueKeys.has(key)) return false;
    uniqueKeys.add(key);
    return true;
  });

  if (deduped.length === 0) return;

  // Only link assets that actually exist in CmsAsset
  const existingAssets = await tx.cmsAsset.findMany({
    where: { id: { in: deduped.map((d) => d.assetId) }, deletedAt: null },
    select: { id: true },
  });
  const validSet = new Set(existingAssets.map((a) => a.id));

  const createPayload = deduped
    .filter((d) => validSet.has(d.assetId))
    .map((d) => ({
      assetId: d.assetId,
      entityType,
      entityId,
      fieldKey: d.fieldKey ?? "default",
      label: d.label ?? null,
      href: d.href ?? null,
      isPublished: d.isPublished ?? true,
      transformationOverride:
        d.transformationOverride !== undefined && d.transformationOverride !== null
          ? (JSON.parse(JSON.stringify(d.transformationOverride)) as Prisma.InputJsonValue)
          : undefined,
    }));

  if (createPayload.length > 0 && typeof tx.mediaReference.createMany === "function") {
    await tx.mediaReference.createMany({
      data: createPayload,
      skipDuplicates: true,
    });
  }
}

/**
 * Collects every active consuming record + retained published CMS revision snapshot referencing an asset.
 */
export async function getAssetReferencesDetailed(
  assetId: string
): Promise<{
  references: MediaAssetReferenceDetail[];
  totalCount: number;
  hasRetainedRevisionDependency: boolean;
}> {
  if (!isDatabaseConfigured()) {
    return { references: [], totalCount: 0, hasRetainedRevisionDependency: false };
  }

  const asset = await prisma.cmsAsset.findUnique({
    where: { id: assetId },
    select: { id: true, publicUrl: true },
  });
  if (!asset) {
    return { references: [], totalCount: 0, hasRetainedRevisionDependency: false };
  }

  const [
    explicitRefs,
    propertyMediaRows,
    cmsSectionRows,
    editorialRows,
    taxonomyCats,
    taxonomyTypes,
    brandingRow,
    publishedCmsPages,
    publishedRevisions,
  ] = await Promise.all([
    typeof prisma.mediaReference?.findMany === "function"
      ? prisma.mediaReference.findMany({
          where: { assetId },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
    prisma.propertyMedia.findMany({
      where: { OR: [{ assetId }, { url: asset.publicUrl }] },
      select: {
        id: true,
        propertyId: true,
        mediaType: true,
        property: { select: { title: true, slug: true, status: true, deletedAt: true } },
      },
      take: 30,
    }),
    prisma.cmsSection.findMany({
      where: { assetId },
      select: {
        id: true,
        key: true,
        heading: true,
        pageId: true,
        page: { select: { title: true, slug: true, status: true } },
      },
      take: 30,
    }),
    prisma.editorialArticle.findMany({
      where: { OR: [{ coverAssetId: assetId }, { coverImageUrl: asset.publicUrl }] },
      select: { id: true, contentType: true, title: true, slug: true, status: true },
      take: 30,
    }),
    prisma.propertyCategoryDefinition.findMany({
      where: { OR: [{ imageAssetId: assetId }, { imageUrl: asset.publicUrl }] },
      select: { id: true, name: true, slug: true },
      take: 20,
    }),
    prisma.propertyTypeDefinition.findMany({
      where: { OR: [{ imageAssetId: assetId }, { imageUrl: asset.publicUrl }] },
      select: { id: true, name: true, slug: true },
      take: 20,
    }),
    typeof prisma.brandingConfiguration?.findUnique === "function"
      ? prisma.brandingConfiguration.findUnique({ where: { id: "default" } })
      : Promise.resolve(null),
    prisma.cmsPage.findMany({
      where: { status: "PUBLISHED" },
      select: { id: true, slug: true, title: true, publishedContent: true },
      take: 100,
    }),
    prisma.cmsRevision.findMany({
      where: { event: "PUBLISHED" },
      select: { id: true, pageId: true, revisionNumber: true, snapshot: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  const results: MediaAssetReferenceDetail[] = [];
  const seenKeys = new Set<string>();

  const pushRef = (item: MediaAssetReferenceDetail) => {
    const key = `${item.entityType}:${item.entityId}:${item.fieldKey}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    results.push(item);
  };

  for (const r of explicitRefs) {
    pushRef({
      id: r.id,
      source: "EXPLICIT_REF",
      entityType: r.entityType,
      entityId: r.entityId,
      fieldKey: r.fieldKey,
      label: r.label ?? `${r.entityType} (${r.entityId})`,
      href: r.href,
      isPublished: r.isPublished,
    });
  }

  for (const pm of propertyMediaRows) {
    if (pm.property.deletedAt) continue;
    pushRef({
      id: `pm_${pm.id}`,
      source: "DIRECT_FK",
      entityType: "PROPERTY_MEDIA",
      entityId: pm.propertyId,
      fieldKey: pm.mediaType,
      label: `${pm.property.title} (${pm.mediaType})`,
      href: pm.property.status === "ACTIVE" ? `/property/${pm.property.slug}` : `/admin/properties/${pm.propertyId}`,
      isPublished: pm.property.status === "ACTIVE",
    });
  }

  for (const sec of cmsSectionRows) {
    pushRef({
      id: `sec_${sec.id}`,
      source: "DIRECT_FK",
      entityType: "CMS_SECTION",
      entityId: sec.pageId,
      fieldKey: sec.key,
      label: `CMS Page: ${sec.page.title} (${sec.heading ?? sec.key})`,
      href: `/${sec.page.slug === "home" ? "" : sec.page.slug}`,
      isPublished: sec.page.status === "PUBLISHED",
    });
  }

  for (const art of editorialRows) {
    const prefix =
      art.contentType === "GUIDE"
        ? "/guides"
        : art.contentType === "HELP"
          ? "/help"
          : "/blog";
    pushRef({
      id: `art_${art.id}`,
      source: "DIRECT_FK",
      entityType: "EDITORIAL_ARTICLE_COVER",
      entityId: art.id,
      fieldKey: "cover",
      label: `${art.contentType}: ${art.title}`,
      href: `${prefix}/${art.slug}`,
      isPublished: art.status === "PUBLISHED",
    });
  }

  for (const cat of taxonomyCats) {
    pushRef({
      id: `cat_${cat.id}`,
      source: "DIRECT_FK",
      entityType: "TAXONOMY_CATEGORY",
      entityId: cat.id,
      fieldKey: "image",
      label: `Category: ${cat.name}`,
      href: `/properties?category=${cat.slug}`,
      isPublished: true,
    });
  }

  for (const pt of taxonomyTypes) {
    pushRef({
      id: `pt_${pt.id}`,
      source: "DIRECT_FK",
      entityType: "TAXONOMY_PROPERTY_TYPE",
      entityId: pt.id,
      fieldKey: "image",
      label: `Property Type: ${pt.name}`,
      href: `/properties?propertyType=${pt.slug}`,
      isPublished: true,
    });
  }

  if (brandingRow) {
    const brandUrls = [
      brandingRow.primaryLogoAssetId,
      brandingRow.darkLogoAssetId,
      brandingRow.headerLogoAssetId,
      brandingRow.footerLogoAssetId,
      brandingRow.faviconAssetId,
      brandingRow.appleTouchIconAssetId,
      brandingRow.ogShareImageAssetId,
    ];
    const urlMatches = [
      brandingRow.primaryLogoUrl,
      brandingRow.headerLogoUrl,
      brandingRow.footerLogoUrl,
      brandingRow.faviconUrl,
      brandingRow.ogShareImageUrl,
      brandingRow.defaultPropertyCoverUrl,
    ];
    if (brandUrls.includes(assetId) || urlMatches.includes(asset.publicUrl)) {
      pushRef({
        id: "branding_default",
        source: "DIRECT_FK",
        entityType: "BRANDING_CONFIG",
        entityId: "default",
        fieldKey: "branding",
        label: "Website Branding & Icon Configuration",
        href: "/admin/website/branding",
        isPublished: true,
      });
    }
  }

  let hasRetainedRevisionDependency = false;
  for (const page of publishedCmsPages) {
    const raw = JSON.stringify(page.publishedContent ?? {});
    if (raw.includes(assetId) || raw.includes(asset.publicUrl)) {
      hasRetainedRevisionDependency = true;
      pushRef({
        id: `pub_cms_${page.id}`,
        source: "PUBLISHED_REVISION",
        entityType: "CMS_SECTION",
        entityId: page.id,
        fieldKey: "publishedContent",
        label: `Published CMS Page: ${page.title}`,
        href: `/${page.slug === "home" ? "" : page.slug}`,
        isPublished: true,
      });
    }
  }

  for (const rev of publishedRevisions) {
    const raw = JSON.stringify(rev.snapshot ?? {});
    if (raw.includes(assetId) || raw.includes(asset.publicUrl)) {
      hasRetainedRevisionDependency = true;
      pushRef({
        id: `rev_cms_${rev.id}`,
        source: "PUBLISHED_REVISION",
        entityType: "CMS_SECTION",
        entityId: rev.pageId,
        fieldKey: `revision_${rev.revisionNumber}`,
        label: `Retained Published Revision v${rev.revisionNumber}`,
        href: `/admin/website/pages/${rev.pageId}`,
        isPublished: true,
      });
    }
  }

  return {
    references: results,
    totalCount: results.length,
    hasRetainedRevisionDependency,
  };
}
