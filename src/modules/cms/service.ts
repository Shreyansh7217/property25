import { cache } from "react";
import { Prisma, type CmsPageStatus, type CmsMenuPlacement } from "@/lib/db/types";
import { prisma, isDatabaseConfigured } from "@/lib/db/client";
import { assertPermission, type AuthorizationActor, AuthorizationError } from "@/lib/auth/session";
import {
  createPublicCachedLoader,
  invalidatePublicMarketplaceCache,
  PUBLIC_CACHE_TAGS,
} from "@/lib/cache/public-cache";
import { syncEntityMediaReferences } from "@/modules/media/reference-service";
import {
  cmsAuditQuerySchema,
  cmsNavigationSchema,
  cmsPageInputSchema,
  cmsPageListQuerySchema,
  cmsSettingsSchema,
  type CmsNavigationInput,
  type CmsPageInput,
  type CmsSettingsInput,
} from "@/validations/cms";
import type { PropertyDetailCmsBundle } from "@/types/property-detail";
import { DEFAULT_PROPERTY_DETAIL_CMS_CONFIG } from "@/validations/property-detail";
import {
  DEFAULT_POST_PROPERTY_CMS_CONFIG,
  type PostPropertyConfigPayload,
} from "@/validations/property-posting";
import {
  DEFAULT_OWNER_DASHBOARD_CMS_CONFIG,
  type OwnerDashboardConfigPayload,
} from "@/validations/owner-dashboard";
import {
  DEFAULT_BROKER_DASHBOARD_CMS_CONFIG,
  type BrokerDashboardConfigPayload,
} from "@/validations/broker-dashboard";
import {
  DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG,
  DEFAULT_CRM_PORTALS_CMS_CONFIG,
  type ContactAdvertiserConfigPayload,
  type CrmPortalsConfigPayload,
} from "@/validations/crm";

export class CmsConflictError extends Error {
  readonly code = "VERSION_CONFLICT";
  constructor(message = "This content changed since it was loaded. Refresh and try again.") {
    super(message);
    this.name = "CmsConflictError";
  }
}

export class CmsNotFoundError extends Error {
  readonly code = "NOT_FOUND";
  constructor(message = "CMS record was not found.") {
    super(message);
    this.name = "CmsNotFoundError";
  }
}

export class CmsValidationError extends Error {
  readonly code = "CMS_VALIDATION_ERROR";
  constructor(message: string) {
    super(message);
    this.name = "CmsValidationError";
  }
}

async function validateShowcaseSectionReferences(
  tx: Prisma.TransactionClient,
  sections: CmsPageInput["sections"]
) {
  const categoryShowcase = sections.filter(
    (s): s is Extract<CmsPageInput["sections"][number], { type: "CATEGORY_SHOWCASE" }> =>
      s.type === "CATEGORY_SHOWCASE"
  );
  const locationShowcase = sections.filter(
    (s): s is Extract<CmsPageInput["sections"][number], { type: "LOCATION_SHOWCASE" }> =>
      s.type === "LOCATION_SHOWCASE"
  );

  if (categoryShowcase.length > 0) {
    const categoryCodes = new Set<string>();
    const typeCodes = new Set<string>();
    for (const sec of categoryShowcase) {
      for (const card of sec.payload.cards) {
        if (card.targetType === "CATEGORY") categoryCodes.add(card.targetCode);
        else typeCodes.add(card.targetCode);
      }
    }

    if (categoryCodes.size > 0) {
      const foundCats = await tx.propertyCategoryDefinition.findMany({
        where: { code: { in: Array.from(categoryCodes) } },
        select: { code: true },
      });
      const foundSet = new Set(foundCats.map((c) => c.code));
      for (const code of categoryCodes) {
        if (!foundSet.has(code)) {
          throw new CmsValidationError(`Referenced PropertyCategory "${code}" does not exist.`);
        }
      }
    }

    if (typeCodes.size > 0) {
      const foundTypes = await tx.propertyTypeDefinition.findMany({
        where: { code: { in: Array.from(typeCodes) } },
        select: { code: true },
      });
      const foundSet = new Set(foundTypes.map((t) => t.code));
      for (const code of typeCodes) {
        if (!foundSet.has(code)) {
          throw new CmsValidationError(`Referenced PropertyType "${code}" does not exist.`);
        }
      }
    }
  }

  if (locationShowcase.length > 0) {
    const citySlugs = new Set<string>();
    const regionSlugs = new Set<string>();
    for (const sec of locationShowcase) {
      for (const card of sec.payload.cards) {
        if (card.targetType === "CITY") citySlugs.add(card.targetSlug);
        else regionSlugs.add(card.targetSlug);
      }
    }

    if (citySlugs.size > 0) {
      const foundCities = await tx.city.findMany({
        where: { slug: { in: Array.from(citySlugs) } },
        select: { slug: true },
      });
      const foundSet = new Set(foundCities.map((c) => c.slug));
      for (const slug of citySlugs) {
        if (!foundSet.has(slug)) {
          throw new CmsValidationError(`Referenced City "${slug}" does not exist.`);
        }
      }
    }

    if (regionSlugs.size > 0) {
      const foundRegions = await tx.searchRegion.findMany({
        where: { slug: { in: Array.from(regionSlugs) } },
        select: { slug: true },
      });
      const foundSet = new Set(foundRegions.map((r) => r.slug));
      for (const slug of regionSlugs) {
        if (!foundSet.has(slug)) {
          throw new CmsValidationError(`Referenced SearchRegion "${slug}" does not exist.`);
        }
      }
    }
  }
}

function requireCmsPermission(actor: AuthorizationActor, permission: "admin:manage_cms_content" | "admin:manage_cms_settings" | "admin:manage_cms_media" | "admin:view_audit_logs") {
  assertPermission(actor, permission);
}

function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

type PageSnapshot = {
  slug: string;
  title: string;
  summary: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalUrl: string | null;
  noIndex: boolean;
  sections: Array<{
    key: string;
    type: string;
    heading: string | null;
    payload: unknown;
    sortOrder: number;
    isEnabled: boolean;
    assetId: string | null;
  }>;
};

function makeSnapshot(page: CmsPageInput): PageSnapshot {
  return {
    slug: page.slug,
    title: page.title,
    summary: page.summary ?? null,
    seoTitle: page.seoTitle ?? null,
    seoDescription: page.seoDescription ?? null,
    canonicalUrl: page.canonicalUrl ?? null,
    noIndex: page.noIndex,
    sections: page.sections.map((section) => ({
      key: section.key,
      type: section.type,
      heading: section.heading ?? null,
      payload: toJson(section.payload),
      sortOrder: section.sortOrder,
      isEnabled: section.isEnabled,
      assetId: section.assetId ?? null,
    })).sort((a, b) => a.sortOrder - b.sortOrder),
  };
}

function pageInputFromRow(page: {
  slug: string;
  title: string;
  summary: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalUrl: string | null;
  noIndex: boolean;
  sections: Array<{ key: string; type: string; heading: string | null; payload: Prisma.JsonValue; sortOrder: number; isEnabled: boolean; assetId: string | null }>;
}): CmsPageInput {
  return cmsPageInputSchema.parse({
    slug: page.slug,
    title: page.title,
    summary: page.summary,
    seoTitle: page.seoTitle,
    seoDescription: page.seoDescription,
    canonicalUrl: page.canonicalUrl,
    noIndex: page.noIndex,
    sections: page.sections.map((section) => ({
      key: section.key,
      type: section.type,
      heading: section.heading,
      payload: section.payload,
      sortOrder: section.sortOrder,
      isEnabled: section.isEnabled,
      assetId: section.assetId,
    })),
  });
}

async function writeAudit(
  tx: Prisma.TransactionClient,
  actor: AuthorizationActor,
  action: string,
  entityType: string,
  entityId: string,
  previousState: unknown,
  nextState: unknown
) {
  await tx.auditLog.create({
    data: {
      actorId: actor.userId,
      action,
      entityType,
      entityId,
      previousState: previousState === null ? Prisma.DbNull : toJson(previousState),
      nextState: nextState === null ? Prisma.DbNull : toJson(nextState),
    },
  });
}

async function createRevision(
  tx: Prisma.TransactionClient,
  pageId: string,
  actor: AuthorizationActor,
  event: string,
  snapshot: unknown
) {
  const aggregate = await tx.cmsRevision.aggregate({ where: { pageId }, _max: { revisionNumber: true } });
  return tx.cmsRevision.create({
    data: {
      pageId,
      revisionNumber: (aggregate._max.revisionNumber ?? 0) + 1,
      event,
      snapshot: toJson(snapshot),
      createdById: actor.userId,
    },
  });
}

export async function listCmsPages(rawQuery: unknown, actor: AuthorizationActor) {
  requireCmsPermission(actor, "admin:manage_cms_content");
  const query = cmsPageListQuerySchema.parse(rawQuery);
  if (!isDatabaseConfigured()) return { items: [], total: 0, page: query.page, pageSize: query.pageSize };
  const where: Prisma.CmsPageWhereInput = {
    ...(query.status ? { status: query.status as CmsPageStatus } : {}),
    ...(query.query ? { OR: [{ title: { contains: query.query, mode: "insensitive" } }, { slug: { contains: query.query, mode: "insensitive" } }] } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.cmsPage.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      select: { id: true, slug: true, publishedSlug: true, title: true, status: true, draftVersion: true, publishedVersion: true, updatedAt: true, publishedAt: true },
    }),
    prisma.cmsPage.count({ where }),
  ]);
  return { items, total, page: query.page, pageSize: query.pageSize };
}

export async function getCmsPageEditor(pageId: string, actor: AuthorizationActor) {
  requireCmsPermission(actor, "admin:manage_cms_content");
  const page = await prisma.cmsPage.findUnique({
    where: { id: pageId },
    include: {
      sections: { orderBy: [{ sortOrder: "asc" }, { key: "asc" }] },
      revisions: { orderBy: { revisionNumber: "desc" }, take: 30, select: { id: true, revisionNumber: true, event: true, createdById: true, createdAt: true } },
    },
  });
  if (!page) throw new CmsNotFoundError("CMS page was not found.");
  return page;
}

export async function listCmsPageRevisions(pageId: string, actor: AuthorizationActor) {
  requireCmsPermission(actor, "admin:manage_cms_content");
  const page = await prisma.cmsPage.findUnique({ where: { id: pageId }, select: { id: true } });
  if (!page) throw new CmsNotFoundError("CMS page was not found.");
  return prisma.cmsRevision.findMany({
    where: { pageId },
    orderBy: { revisionNumber: "desc" },
    take: 100,
    select: { id: true, revisionNumber: true, event: true, createdById: true, createdAt: true, snapshot: true },
  });
}

export async function getCmsSettingsDraft(actor: AuthorizationActor) {
  requireCmsPermission(actor, "admin:manage_cms_settings");
  return prisma.cmsSiteSettings.findUnique({ where: { id: "default" } });
}

export async function getCmsNavigationDraft(placement: CmsMenuPlacement, actor: AuthorizationActor) {
  requireCmsPermission(actor, "admin:manage_cms_settings");
  return prisma.cmsNavigationMenu.findUnique({ where: { placement } });
}

export async function createCmsPage(input: CmsPageInput, actor: AuthorizationActor) {
  requireCmsPermission(actor, "admin:manage_cms_content");
  const valid = cmsPageInputSchema.parse(input);
  return prisma.$transaction(async (tx) => {
    await validateShowcaseSectionReferences(tx, valid.sections);
    const page = await tx.cmsPage.create({
      data: {
        slug: valid.slug,
        title: valid.title,
        summary: valid.summary ?? null,
        seoTitle: valid.seoTitle ?? null,
        seoDescription: valid.seoDescription ?? null,
        canonicalUrl: valid.canonicalUrl ?? null,
        noIndex: valid.noIndex,
        createdById: actor.userId,
        updatedById: actor.userId,
        sections: { create: valid.sections.map((section) => ({ ...section, payload: toJson(section.payload) })) },
      },
      include: { sections: { orderBy: { sortOrder: "asc" } } },
    });
    const snapshot = makeSnapshot(valid);
    await createRevision(tx, page.id, actor, "CREATED", snapshot);
    await writeAudit(tx, actor, "cms.page.create", "CmsPage", page.id, null, snapshot);
    return page;
  });
}

export async function updateCmsPageDraft(pageId: string, expectedVersion: number, input: CmsPageInput, actor: AuthorizationActor) {
  requireCmsPermission(actor, "admin:manage_cms_content");
  const valid = cmsPageInputSchema.parse(input);
  return prisma.$transaction(async (tx) => {
    const current = await tx.cmsPage.findUnique({ where: { id: pageId }, include: { sections: { orderBy: { sortOrder: "asc" } } } });
    if (!current) throw new CmsNotFoundError("CMS page was not found.");
    if (current.draftVersion !== expectedVersion) throw new CmsConflictError();
    await validateShowcaseSectionReferences(tx, valid.sections);
    const nextVersion = expectedVersion + 1;
    const updated = await tx.cmsPage.updateMany({
      where: { id: pageId, draftVersion: expectedVersion },
      data: {
        slug: valid.slug,
        title: valid.title,
        summary: valid.summary ?? null,
        seoTitle: valid.seoTitle ?? null,
        seoDescription: valid.seoDescription ?? null,
        canonicalUrl: valid.canonicalUrl ?? null,
        noIndex: valid.noIndex,
        status: current.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
        draftVersion: nextVersion,
        updatedById: actor.userId,
      },
    });
    if (updated.count !== 1) throw new CmsConflictError();
    await tx.cmsSection.deleteMany({ where: { pageId } });
    if (valid.sections.length) {
      await tx.cmsSection.createMany({ data: valid.sections.map((section) => ({ pageId, ...section, payload: toJson(section.payload) })) });
    }
    const sectionRefs = valid.sections
      .filter((s) => Boolean(s.assetId))
      .map((s) => ({
        assetId: s.assetId!,
        fieldKey: s.key,
        label: `CMS Page: ${valid.title} (${s.heading ?? s.key})`,
        href: valid.slug === "home" ? "/" : `/${valid.slug}`,
        isPublished: current.status === "PUBLISHED",
      }));
    await syncEntityMediaReferences(tx, "CMS_SECTION", pageId, sectionRefs);
    const snapshot = makeSnapshot(valid);
    await createRevision(tx, pageId, actor, "DRAFT_SAVED", snapshot);
    await writeAudit(tx, actor, "cms.page.draft.update", "CmsPage", pageId, { version: expectedVersion }, { version: nextVersion, slug: valid.slug });
    return tx.cmsPage.findUniqueOrThrow({ where: { id: pageId }, include: { sections: { orderBy: { sortOrder: "asc" } } } });
  });
}

export async function publishCmsPage(pageId: string, expectedVersion: number, actor: AuthorizationActor) {
  requireCmsPermission(actor, "admin:manage_cms_content");
  return prisma.$transaction(async (tx) => {
    const page = await tx.cmsPage.findUnique({ where: { id: pageId }, include: { sections: { orderBy: [{ sortOrder: "asc" }, { key: "asc" }] } } });
    if (!page) throw new CmsNotFoundError("CMS page was not found.");
    if (page.draftVersion !== expectedVersion) throw new CmsConflictError();
    const parsed = pageInputFromRow(page);
    await validateShowcaseSectionReferences(tx, parsed.sections);
    const snapshot = makeSnapshot(parsed);
    const changed = await tx.cmsPage.updateMany({
      where: { id: pageId, draftVersion: expectedVersion },
      data: {
        publishedSlug: page.slug,
        publishedVersion: expectedVersion,
        publishedContent: toJson(snapshot),
        publishedAt: new Date(),
        status: "PUBLISHED",
        updatedById: actor.userId,
      },
    });
    if (changed.count !== 1) throw new CmsConflictError();
    const pubRefs = parsed.sections
      .filter((s) => Boolean(s.assetId))
      .map((s) => ({
        assetId: s.assetId!,
        fieldKey: s.key,
        label: `CMS Page: ${parsed.title} (${s.heading ?? s.key})`,
        href: page.slug === "home" ? "/" : `/${page.slug}`,
        isPublished: true,
      }));
    await syncEntityMediaReferences(tx, "CMS_SECTION", pageId, pubRefs);
    await createRevision(tx, pageId, actor, "PUBLISHED", snapshot);
    await writeAudit(tx, actor, "cms.page.publish", "CmsPage", pageId, { status: page.status, publishedVersion: page.publishedVersion }, { status: "PUBLISHED", publishedVersion: expectedVersion });
    invalidatePublicMarketplaceCache({
      tags: [PUBLIC_CACHE_TAGS.CMS_PAGES, PUBLIC_CACHE_TAGS.SEO_CONFIG],
      paths: [page.slug === "home" ? "/" : `/${page.slug}`, "/sitemap.xml"],
    });
    return { id: pageId, slug: page.slug, version: expectedVersion, publishedAt: new Date() };
  });
}

export async function unpublishCmsPage(pageId: string, expectedVersion: number, actor: AuthorizationActor) {
  requireCmsPermission(actor, "admin:manage_cms_content");
  return prisma.$transaction(async (tx) => {
    const page = await tx.cmsPage.findUnique({ where: { id: pageId } });
    if (!page) throw new CmsNotFoundError("CMS page was not found.");
    if (page.draftVersion !== expectedVersion) throw new CmsConflictError();
    const changed = await tx.cmsPage.updateMany({ where: { id: pageId, draftVersion: expectedVersion }, data: { status: "UNPUBLISHED", updatedById: actor.userId } });
    if (changed.count !== 1) throw new CmsConflictError();
    await createRevision(tx, pageId, actor, "UNPUBLISHED", page.publishedContent ?? {
      slug: page.slug,
      title: page.title,
      summary: page.summary,
      seoTitle: page.seoTitle,
      seoDescription: page.seoDescription,
      canonicalUrl: page.canonicalUrl,
      noIndex: page.noIndex,
      sections: [],
    });
    await writeAudit(tx, actor, "cms.page.unpublish", "CmsPage", pageId, { status: page.status }, { status: "UNPUBLISHED" });
    invalidatePublicMarketplaceCache({
      tags: [PUBLIC_CACHE_TAGS.CMS_PAGES],
      paths: [page.slug === "home" ? "/" : `/${page.slug}`, "/sitemap.xml"],
    });
    return { id: pageId, status: "UNPUBLISHED" as const };
  });
}

export async function restoreCmsRevision(pageId: string, revisionId: string, expectedVersion: number, actor: AuthorizationActor) {
  requireCmsPermission(actor, "admin:manage_cms_content");
  return prisma.$transaction(async (tx) => {
    const [page, revision] = await Promise.all([
      tx.cmsPage.findUnique({ where: { id: pageId }, select: { id: true, draftVersion: true, status: true } }),
      tx.cmsRevision.findFirst({ where: { id: revisionId, pageId } }),
    ]);
    if (!page || !revision) throw new CmsNotFoundError("CMS page or revision was not found.");
    if (page.draftVersion !== expectedVersion) throw new CmsConflictError();
    const restored = cmsPageInputSchema.parse(revision.snapshot);
    const nextVersion = expectedVersion + 1;
    const changed = await tx.cmsPage.updateMany({
      where: { id: pageId, draftVersion: expectedVersion },
      data: {
        slug: restored.slug,
        title: restored.title,
        summary: restored.summary ?? null,
        seoTitle: restored.seoTitle ?? null,
        seoDescription: restored.seoDescription ?? null,
        canonicalUrl: restored.canonicalUrl ?? null,
        noIndex: restored.noIndex,
        draftVersion: nextVersion,
        updatedById: actor.userId,
        status: page.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
      },
    });
    if (changed.count !== 1) throw new CmsConflictError();
    await tx.cmsSection.deleteMany({ where: { pageId } });
    if (restored.sections.length) await tx.cmsSection.createMany({ data: restored.sections.map((section) => ({ pageId, ...section, payload: toJson(section.payload) })) });
    const snapshot = makeSnapshot(restored);
    await createRevision(tx, pageId, actor, `RESTORED_FROM_${revision.revisionNumber}`, snapshot);
    await writeAudit(tx, actor, "cms.page.revision.restore", "CmsPage", pageId, { version: expectedVersion }, { version: nextVersion, revisionId });
    return tx.cmsPage.findUniqueOrThrow({ where: { id: pageId }, include: { sections: { orderBy: { sortOrder: "asc" } } } });
  });
}

export async function getPublishedCmsPage(slug: string) {
  if (!isDatabaseConfigured()) return null;
  try {
    const page = await prisma.cmsPage.findFirst({ where: { publishedSlug: slug, status: "PUBLISHED", publishedContent: { not: Prisma.DbNull } }, select: { publishedContent: true, publishedVersion: true, publishedAt: true } });
    if (!page || !page.publishedContent || typeof page.publishedContent !== "object" || Array.isArray(page.publishedContent)) return null;
    const content = cmsPageInputSchema.safeParse(page.publishedContent);
    if (!content.success) return null;
    return { ...content.data, publishedVersion: page.publishedVersion, publishedAt: page.publishedAt };
  } catch {
    return null;
  }
}

export async function listPublishedCmsSlugs() {
  if (!isDatabaseConfigured()) return [];
  try {
    const rows = await prisma.cmsPage.findMany({
      where: { status: "PUBLISHED", noIndex: false, publishedSlug: { not: null } },
      select: { publishedSlug: true, publishedAt: true, updatedAt: true },
      orderBy: { publishedAt: "desc" },
      take: 500,
    });
    return rows.flatMap((row) => row.publishedSlug ? [{ slug: row.publishedSlug, updatedAt: row.publishedAt ?? row.updatedAt }] : []);
  } catch { return []; }
}

export async function getPublishedNavigation(placement: "HEADER" | "FOOTER") {
  if (!isDatabaseConfigured()) return null;
  try {
    const menu = await prisma.cmsNavigationMenu.findUnique({ where: { placement: placement as CmsMenuPlacement }, select: { publishedItems: true } });
    if (!menu?.publishedItems) return null;
    const parsed = cmsNavigationSchema.safeParse({ placement, ...menu.publishedItems as object });
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}

export async function getPublishedSiteSettings() {
  if (!isDatabaseConfigured()) return null;
  try {
    const settings = await prisma.cmsSiteSettings.findUnique({ where: { id: "default" }, select: { publishedSettings: true } });
    if (!settings?.publishedSettings) return null;
    const parsed = cmsSettingsSchema.safeParse(settings.publishedSettings);
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}

const requestCache =
  typeof cache === "function"
    ? cache
    : <T extends (...args: never[]) => unknown>(fn: T) => fn;

export const getCachedPublishedNavigation = requestCache(
  createPublicCachedLoader(getPublishedNavigation, ["cms:navigation:v1"], {
    tags: [PUBLIC_CACHE_TAGS.CMS_NAVIGATION],
    revalidateSeconds: 180,
  })
);
export const getCachedPublishedSiteSettings = requestCache(
  createPublicCachedLoader(getPublishedSiteSettings, ["cms:site-settings:v1"], {
    tags: [PUBLIC_CACHE_TAGS.CMS_SETTINGS],
    revalidateSeconds: 180,
  })
);
export const getCachedPublishedCmsPage = requestCache(
  createPublicCachedLoader(getPublishedCmsPage, ["cms:published-page:v1"], {
    tags: [PUBLIC_CACHE_TAGS.CMS_PAGES],
    revalidateSeconds: 120,
  })
);

export async function saveCmsSettings(input: CmsSettingsInput, expectedVersion: number, actor: AuthorizationActor) {
  requireCmsPermission(actor, "admin:manage_cms_settings");
  const settings = cmsSettingsSchema.parse(input);
  return prisma.$transaction(async (tx) => {
    const current = await tx.cmsSiteSettings.findUnique({ where: { id: "default" } });
    if (!current) {
      if (expectedVersion !== 0) throw new CmsConflictError("CMS settings were initialized elsewhere. Reload and try again.");
      const created = await tx.cmsSiteSettings.create({ data: { id: "default", draftSettings: toJson(settings), updatedById: actor.userId } });
      await writeAudit(tx, actor, "cms.settings.draft.update", "CmsSiteSettings", "default", null, { version: created.version });
      return created;
    }
    if (current.version !== expectedVersion) throw new CmsConflictError();
    const changed = await tx.cmsSiteSettings.updateMany({ where: { id: "default", version: expectedVersion }, data: { draftSettings: toJson(settings), version: { increment: 1 }, updatedById: actor.userId } });
    if (changed.count !== 1) throw new CmsConflictError();
    await writeAudit(tx, actor, "cms.settings.draft.update", "CmsSiteSettings", "default", { version: expectedVersion }, { version: expectedVersion + 1 });
    return tx.cmsSiteSettings.findUniqueOrThrow({ where: { id: "default" } });
  });
}

export async function publishCmsSettings(expectedVersion: number, actor: AuthorizationActor) {
  requireCmsPermission(actor, "admin:manage_cms_settings");
  return prisma.$transaction(async (tx) => {
    const current = await tx.cmsSiteSettings.findUnique({ where: { id: "default" } });
    if (!current) throw new CmsNotFoundError("Site settings have not been initialized.");
    if (current.version !== expectedVersion) throw new CmsConflictError();
    const valid = cmsSettingsSchema.parse(current.draftSettings);
    const changed = await tx.cmsSiteSettings.updateMany({ where: { id: "default", version: expectedVersion }, data: { publishedSettings: toJson(valid), publishedVersion: expectedVersion, publishedAt: new Date(), updatedById: actor.userId } });
    if (changed.count !== 1) throw new CmsConflictError();
    await writeAudit(tx, actor, "cms.settings.publish", "CmsSiteSettings", "default", { publishedVersion: current.publishedVersion }, { publishedVersion: expectedVersion });
    invalidatePublicMarketplaceCache({
      tags: [PUBLIC_CACHE_TAGS.CMS_SETTINGS, PUBLIC_CACHE_TAGS.SEO_CONFIG],
      paths: ["/"],
    });
    return { version: expectedVersion, publishedAt: new Date() };
  });
}

export async function saveCmsNavigation(input: CmsNavigationInput, expectedVersion: number, actor: AuthorizationActor) {
  requireCmsPermission(actor, "admin:manage_cms_settings");
  const valid = cmsNavigationSchema.parse(input);
  const placement = valid.placement;
  const items = placement === "HEADER" ? { items: valid.items } : { columns: valid.columns };
  return prisma.$transaction(async (tx) => {
    const current = await tx.cmsNavigationMenu.findUnique({ where: { placement } });
    if (!current) {
      if (expectedVersion !== 0) throw new CmsConflictError("This menu was initialized elsewhere. Reload and try again.");
      const created = await tx.cmsNavigationMenu.create({ data: { placement, draftItems: toJson(items), updatedById: actor.userId } });
      await writeAudit(tx, actor, "cms.navigation.draft.update", "CmsNavigationMenu", created.id, null, { placement, version: created.version });
      return created;
    }
    if (current.version !== expectedVersion) throw new CmsConflictError();
    const changed = await tx.cmsNavigationMenu.updateMany({ where: { placement, version: expectedVersion }, data: { draftItems: toJson(items), version: { increment: 1 }, updatedById: actor.userId } });
    if (changed.count !== 1) throw new CmsConflictError();
    await writeAudit(tx, actor, "cms.navigation.draft.update", "CmsNavigationMenu", current.id, { version: expectedVersion }, { version: expectedVersion + 1 });
    return tx.cmsNavigationMenu.findUniqueOrThrow({ where: { placement } });
  });
}

export async function publishCmsNavigation(placement: CmsMenuPlacement, expectedVersion: number, actor: AuthorizationActor) {
  requireCmsPermission(actor, "admin:manage_cms_settings");
  return prisma.$transaction(async (tx) => {
    const current = await tx.cmsNavigationMenu.findUnique({ where: { placement } });
    if (!current) throw new CmsNotFoundError("Navigation menu has not been initialized.");
    if (current.version !== expectedVersion) throw new CmsConflictError();
    const payload = placement === "HEADER" ? { placement, ...current.draftItems as { items: unknown[] } } : { placement, ...current.draftItems as { columns: unknown[] } };
    const valid = cmsNavigationSchema.parse(payload);
    const items = valid.placement === "HEADER" ? { items: valid.items } : { columns: valid.columns };
    const changed = await tx.cmsNavigationMenu.updateMany({ where: { placement, version: expectedVersion }, data: { publishedItems: toJson(items), publishedVersion: expectedVersion, publishedAt: new Date(), updatedById: actor.userId } });
    if (changed.count !== 1) throw new CmsConflictError();
    await writeAudit(tx, actor, "cms.navigation.publish", "CmsNavigationMenu", current.id, { publishedVersion: current.publishedVersion }, { publishedVersion: expectedVersion });
    invalidatePublicMarketplaceCache({
      tags: [PUBLIC_CACHE_TAGS.CMS_NAVIGATION],
      paths: ["/"],
    });
    return { placement, version: expectedVersion, publishedAt: new Date() };
  });
}

export async function listCmsAssets(actor: AuthorizationActor) {
  requireCmsPermission(actor, "admin:manage_cms_media");
  const assets = await prisma.cmsAsset.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return assets.map((asset) => ({ ...asset, sizeBytes: asset.sizeBytes.toString() }));
}

export async function getCmsAuditLogs(rawQuery: unknown, actor: AuthorizationActor) {
  requireCmsPermission(actor, "admin:view_audit_logs");
  const query = cmsAuditQuerySchema.parse(rawQuery);
  const endOfToDate = query.to ? new Date(query.to) : undefined;
  if (endOfToDate) endOfToDate.setHours(23, 59, 59, 999);
  const where: Prisma.AuditLogWhereInput = {
    action: query.action ? { contains: query.action, mode: "insensitive" } : undefined,
    entityType: query.entityType ? { contains: query.entityType, mode: "insensitive" } : undefined,
    actorId: query.actorId || undefined,
    createdAt: query.from || endOfToDate ? { gte: query.from, lte: endOfToDate } : undefined,
    OR: [
      { action: { startsWith: "cms." } },
      { action: { startsWith: "taxonomy." } },
      { action: { startsWith: "location." } },
      { action: { startsWith: "search." } },
      { action: { startsWith: "admin." } },
      { action: { startsWith: "property." } },
      { action: { startsWith: "seo." } },
      { action: { startsWith: "media." } },
      { action: { startsWith: "notification." } },
    ],
  };
  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (query.page - 1) * query.pageSize, take: query.pageSize, include: { actor: { select: { id: true, fullName: true, email: true } } } }),
    prisma.auditLog.count({ where }),
  ]);
  return { items, total, page: query.page, pageSize: query.pageSize };
}

export function cmsAuthorizationError() {
  return new AuthorizationError("CMS access is restricted to authenticated administrators.", 401, "UNAUTHENTICATED");
}

export interface ResolvedShowcaseCategoryCard {
  id: string;
  targetType: "CATEGORY" | "PROPERTY_TYPE";
  targetCode: string;
  title: string;
  subtitle: string;
  icon: string | null;
  imageUrl: string | null;
  ctaLabel: string;
  ctaHref: string;
  displayOrder: number;
}

export interface ResolvedShowcaseLocationCard {
  id: string;
  targetType: "CITY" | "SEARCH_REGION";
  targetSlug: string;
  title: string;
  subtitleTag: string;
  supportingText: string;
  imageUrl: string | null;
  href: string;
  displayOrder: number;
}

export interface ResolvedHomepageShowcases {
  categoryShowcase: {
    eyebrow: string;
    heading: string;
    description: string;
    isEnabled: boolean;
    cards: ResolvedShowcaseCategoryCard[];
  } | null;
  locationShowcase: {
    eyebrow: string;
    heading: string;
    description: string;
    isEnabled: boolean;
    cards: ResolvedShowcaseLocationCard[];
  } | null;
}

/**
 * Resolves published Homepage Category & Location CMS showcase sections against
 * live active PostgreSQL taxonomy and location records.
 * Disabled or archived categories, property types, cities, or regions are never surfaced publicly.
 */
export async function resolveHomepageShowcases(
  publishedHome: Awaited<ReturnType<typeof getPublishedCmsPage>>
): Promise<ResolvedHomepageShowcases> {
  if (!publishedHome || !isDatabaseConfigured()) {
    return { categoryShowcase: null, locationShowcase: null };
  }

  const catSection = publishedHome.sections.find(
    (s): s is Extract<CmsPageInput["sections"][number], { type: "CATEGORY_SHOWCASE" }> =>
      s.type === "CATEGORY_SHOWCASE"
  );
  const locSection = publishedHome.sections.find(
    (s): s is Extract<CmsPageInput["sections"][number], { type: "LOCATION_SHOWCASE" }> =>
      s.type === "LOCATION_SHOWCASE"
  );

  let categoryShowcase: ResolvedHomepageShowcases["categoryShowcase"] = null;
  let locationShowcase: ResolvedHomepageShowcases["locationShowcase"] = null;

  try {
    if (catSection) {
      if (!catSection.isEnabled) {
        categoryShowcase = {
          eyebrow: catSection.payload.eyebrow ?? "Browse by Asset Class",
          heading: catSection.heading ?? "Explore By Property Category",
          description: catSection.payload.description ?? "",
          isEnabled: false,
          cards: [],
        };
      } else {
        const visibleCards = [...catSection.payload.cards]
          .filter((c) => c.isVisible)
          .sort((a, b) => a.displayOrder - b.displayOrder);

        const catCodes = visibleCards.filter((c) => c.targetType === "CATEGORY").map((c) => c.targetCode);
        const typeCodes = visibleCards.filter((c) => c.targetType === "PROPERTY_TYPE").map((c) => c.targetCode);

        const [dbCats, dbTypes] = await Promise.all([
          catCodes.length
            ? prisma.propertyCategoryDefinition.findMany({
              where: { code: { in: catCodes }, status: "ACTIVE", isVisible: true },
              include: { imageAsset: { select: { publicUrl: true } } },
            })
            : Promise.resolve([]),
          typeCodes.length
            ? prisma.propertyTypeDefinition.findMany({
              where: {
                code: { in: typeCodes },
                status: "ACTIVE",
                isVisible: true,
                category: { status: "ACTIVE", isVisible: true },
              },
              include: {
                category: { select: { slug: true } },
                imageAsset: { select: { publicUrl: true } },
              },
            })
            : Promise.resolve([]),
        ]);

        const catMap = new Map(dbCats.map((c) => [c.code, c]));
        const typeMap = new Map(dbTypes.map((t) => [t.code, t]));

        const resolvedCards: ResolvedShowcaseCategoryCard[] = [];
        for (const card of visibleCards) {
          if (card.targetType === "CATEGORY") {
            const cat = catMap.get(card.targetCode);
            if (!cat) continue;
            resolvedCards.push({
              id: card.id,
              targetType: "CATEGORY",
              targetCode: cat.code,
              title: card.titleOverride || cat.name,
              subtitle: card.subtitleOverride || cat.description || "",
              icon: cat.icon,
              imageUrl: card.imageUrl ?? cat.imageAsset?.publicUrl ?? cat.imageUrl ?? null,
              ctaLabel: card.ctaLabel || "Explore",
              ctaHref: card.ctaHref || `/properties?category=${encodeURIComponent(cat.slug)}`,
              displayOrder: card.displayOrder,
            });
          } else {
            const pt = typeMap.get(card.targetCode);
            if (!pt) continue;
            resolvedCards.push({
              id: card.id,
              targetType: "PROPERTY_TYPE",
              targetCode: pt.code,
              title: card.titleOverride || pt.name,
              subtitle: card.subtitleOverride || pt.description || "",
              icon: pt.icon,
              imageUrl: card.imageUrl ?? pt.imageAsset?.publicUrl ?? pt.imageUrl ?? null,
              ctaLabel: card.ctaLabel || "Explore",
              ctaHref:
                card.ctaHref ||
                `/properties?category=${encodeURIComponent(pt.category.slug)}&type=${encodeURIComponent(pt.slug)}`,
              displayOrder: card.displayOrder,
            });
          }
        }

        categoryShowcase = {
          eyebrow: catSection.payload.eyebrow ?? "Browse by Asset Class",
          heading: catSection.heading ?? "Explore By Property Category",
          description:
            catSection.payload.description ??
            "Select a residential, commercial, land, coworking, industrial, or co-living asset class.",
          isEnabled: true,
          cards: resolvedCards,
        };
      }
    }

    if (locSection) {
      if (!locSection.isEnabled) {
        locationShowcase = {
          eyebrow: locSection.payload.eyebrow ?? "City & Region Directory",
          heading: locSection.heading ?? "Explore Popular Locations",
          description: locSection.payload.description ?? "",
          isEnabled: false,
          cards: [],
        };
      } else {
        const visibleCards = [...locSection.payload.cards]
          .filter((c) => c.isVisible)
          .sort((a, b) => a.displayOrder - b.displayOrder);

        const citySlugs = visibleCards.filter((c) => c.targetType === "CITY").map((c) => c.targetSlug);
        const regionSlugs = visibleCards.filter((c) => c.targetType === "SEARCH_REGION").map((c) => c.targetSlug);

        const [dbCities, dbRegions] = await Promise.all([
          citySlugs.length
            ? prisma.city.findMany({
              where: { slug: { in: citySlugs }, isActive: true, state: { isActive: true } },
              include: { state: true },
            })
            : Promise.resolve([]),
          regionSlugs.length
            ? prisma.searchRegion.findMany({
              where: { slug: { in: regionSlugs }, isActive: true },
              include: { country: true },
            })
            : Promise.resolve([]),
        ]);

        const cityMap = new Map(dbCities.map((c) => [c.slug, c]));
        const regionMap = new Map(dbRegions.map((r) => [r.slug, r]));

        const resolvedCards: ResolvedShowcaseLocationCard[] = [];
        for (const card of visibleCards) {
          if (card.targetType === "CITY") {
            const city = cityMap.get(card.targetSlug);
            if (!city) continue;
            resolvedCards.push({
              id: card.id,
              targetType: "CITY",
              targetSlug: city.slug,
              title: card.titleOverride || city.name,
              subtitleTag: city.state.name,
              supportingText:
                card.supportingText ||
                (city.administrativeDistrict
                  ? `${city.administrativeDistrict} district • Explore active corridors`
                  : `Explore residential and commercial localities in ${city.name}`),
              imageUrl: card.imageUrl ?? null,
              href: `/properties?city=${encodeURIComponent(city.slug)}`,
              displayOrder: card.displayOrder,
            });
          } else {
            const region = regionMap.get(card.targetSlug);
            if (!region) continue;
            resolvedCards.push({
              id: card.id,
              targetType: "SEARCH_REGION",
              targetSlug: region.slug,
              title: card.titleOverride || region.name,
              subtitleTag: "Search Region",
              supportingText:
                card.supportingText ||
                region.description ||
                `Explore cities across ${region.name}`,
              imageUrl: card.imageUrl ?? null,
              href: `/properties?region=${encodeURIComponent(region.slug)}`,
              displayOrder: card.displayOrder,
            });
          }
        }

        locationShowcase = {
          eyebrow: locSection.payload.eyebrow ?? "City & Region Directory",
          heading: locSection.heading ?? "Explore Popular Locations",
          description:
            locSection.payload.description ??
            "Select an Indian metropolitan market or region to explore localities and property configurations.",
          isEnabled: true,
          cards: resolvedCards,
        };
      }
    }
  } catch {
    return { categoryShowcase: null, locationShowcase: null };
  }

  return { categoryShowcase, locationShowcase };
}

export async function getPublishedCategoryBrowseConfig() {
  const page = await getCachedPublishedCmsPage("properties-browse");
  if (!page) return null;
  const configSection = page.sections.find(
    (s): s is Extract<CmsPageInput["sections"][number], { type: "CATEGORY_BROWSE_CONFIG" }> =>
      s.type === "CATEGORY_BROWSE_CONFIG" && s.isEnabled
  );
  const faqSections = page.sections.filter((s) => s.type === "FAQ" && s.isEnabled);
  const textSections = page.sections.filter((s) => s.type === "TEXT" && s.isEnabled);

  return {
    title: page.title,
    summary: page.summary,
    seoTitle: page.seoTitle,
    seoDescription: page.seoDescription,
    config: configSection?.payload ?? null,
    faqSections,
    textSections,
  };
}

export async function getPublishedSearchPageConfig() {
  const searchPage = await getCachedPublishedCmsPage("search-page");
  if (searchPage) {
    const configSection = searchPage.sections.find(
      (s): s is Extract<CmsPageInput["sections"][number], { type: "SEARCH_PAGE_CONFIG" }> =>
        s.type === "SEARCH_PAGE_CONFIG" && s.isEnabled
    );
    const faqSections = searchPage.sections.filter((s) => s.type === "FAQ" && s.isEnabled);
    const textSections = searchPage.sections.filter((s) => s.type === "TEXT" && s.isEnabled);
    if (configSection) {
      return {
        title: searchPage.title,
        summary: searchPage.summary,
        seoTitle: searchPage.seoTitle,
        seoDescription: searchPage.seoDescription,
        config: configSection.payload,
        faqSections,
        textSections,
      };
    }
  }

  // Fallback gracefully to published properties-browse config if search-page is not yet seeded
  const browseFallback = await getPublishedCategoryBrowseConfig();
  if (!browseFallback?.config) return null;

  return {
    title: browseFallback.title,
    summary: browseFallback.summary,
    seoTitle: browseFallback.seoTitle,
    seoDescription: browseFallback.seoDescription,
    config: {
      headingTemplate: browseFallback.config.headingTemplate,
      introText: browseFallback.config.introText,
      bannerImageUrl: "/images/hero/luxury-living-interior.jpg",
      bannerImageAlt: "Contemporary Indian urban apartments and residential architecture",
      helpTitle: browseFallback.config.helpTitle,
      helpBody: browseFallback.config.helpBody,
      emptyStateTitle: "No live published listings match these exact filters yet",
      emptyStateBody:
        "Adjust budget, BHK, location, or category criteria—or preview illustrative sample cards to explore how verified property results appear.",
      ctaTitle: browseFallback.config.editorialBannerTitle ?? "List Your Property Directly on property25",
      ctaBody:
        browseFallback.config.editorialBannerBody ??
        "Explore verified developments or connect with owners, brokers, and RERA-registered builders.",
      ctaButtonLabel: browseFallback.config.editorialBannerCtaLabel ?? "Explore New Projects",
      ctaButtonHref: browseFallback.config.editorialBannerHref ?? "/search?intent=projects",
      seoTitleTemplate: "{purpose} {type} in {location} | property25",
      seoDescriptionTemplate:
        "Search {purpose} {type} properties in {location} with dynamic category-aware filters on property25.",
      ogImageUrl: "/images/hero/luxury-living-interior.jpg",
      showBanner: browseFallback.config.showEditorialBanner,
      showFieldReadinessPanel: browseFallback.config.showFieldReadinessPanel,
      showHelpSection: browseFallback.config.showHelpSection,
      showCta: browseFallback.config.showEditorialBanner,
      categoryDescriptions: browseFallback.config.categoryDescriptions,
      locationHeadings: undefined,
    },
    faqSections: browseFallback.faqSections,
    textSections: browseFallback.textSections,
  };
}

export async function getPublishedPropertyDetailCmsConfig(): Promise<PropertyDetailCmsBundle> {
  const page = await getCachedPublishedCmsPage("property-details");
  if (!page) {
    return {
      config: DEFAULT_PROPERTY_DETAIL_CMS_CONFIG,
      faqs: [],
      editorialTitle: null,
      seoTitle: null,
      seoDescription: null,
    };
  }

  const configSection = page.sections.find(
    (s): s is Extract<CmsPageInput["sections"][number], { type: "PROPERTY_DETAIL_CONFIG" }> =>
      s.type === "PROPERTY_DETAIL_CONFIG" && s.isEnabled
  );
  const faqItems = page.sections
    .filter((s): s is Extract<CmsPageInput["sections"][number], { type: "FAQ" }> =>
      s.type === "FAQ" && s.isEnabled
    )
    .flatMap((section) => section.payload.items);

  const raw = configSection?.payload;
  const merged = raw
    ? {
      ...DEFAULT_PROPERTY_DETAIL_CMS_CONFIG,
      ...raw,
      visibility: {
        ...DEFAULT_PROPERTY_DETAIL_CMS_CONFIG.visibility,
        ...raw.visibility,
      },
      headings: {
        ...DEFAULT_PROPERTY_DETAIL_CMS_CONFIG.headings,
        ...raw.headings,
      },
      labels: {
        ...DEFAULT_PROPERTY_DETAIL_CMS_CONFIG.labels,
        ...raw.labels,
      },
      mediaPolicy: {
        ...DEFAULT_PROPERTY_DETAIL_CMS_CONFIG.mediaPolicy,
        ...raw.mediaPolicy,
      },
      relatedConfig: {
        ...DEFAULT_PROPERTY_DETAIL_CMS_CONFIG.relatedConfig,
        ...raw.relatedConfig,
      },
    }
    : DEFAULT_PROPERTY_DETAIL_CMS_CONFIG;

  return {
    config: merged,
    faqs: faqItems,
    editorialTitle: page.title,
    seoTitle: page.seoTitle,
    seoDescription: page.seoDescription,
  };
}

export async function getPublishedPostPropertyCmsConfig(): Promise<{
  config: PostPropertyConfigPayload;
  faqs: Array<{ question: string; answer: string }>;
  seoTitle?: string | null;
  seoDescription?: string | null;
}> {
  const page = await getCachedPublishedCmsPage("post-property-guide");
  if (!page) {
    return {
      config: DEFAULT_POST_PROPERTY_CMS_CONFIG,
      faqs: [],
      seoTitle: DEFAULT_POST_PROPERTY_CMS_CONFIG.seoTitle,
      seoDescription: DEFAULT_POST_PROPERTY_CMS_CONFIG.seoDescription,
    };
  }

  const configSection = page.sections.find(
    (s): s is Extract<CmsPageInput["sections"][number], { type: "POST_PROPERTY_CONFIG" }> =>
      s.type === "POST_PROPERTY_CONFIG" && s.isEnabled
  );
  const faqItems = page.sections
    .filter((s): s is Extract<CmsPageInput["sections"][number], { type: "FAQ" }> =>
      s.type === "FAQ" && s.isEnabled
    )
    .flatMap((section) => section.payload.items);

  const raw = configSection?.payload;
  const merged: PostPropertyConfigPayload = raw
    ? {
      ...DEFAULT_POST_PROPERTY_CMS_CONFIG,
      ...raw,
      stepGuidance: {
        ...DEFAULT_POST_PROPERTY_CMS_CONFIG.stepGuidance,
        ...raw.stepGuidance,
      },
      propertyTypeHints: {
        ...DEFAULT_POST_PROPERTY_CMS_CONFIG.propertyTypeHints,
        ...raw.propertyTypeHints,
      },
    }
    : DEFAULT_POST_PROPERTY_CMS_CONFIG;

  return {
    config: merged,
    faqs: faqItems,
    seoTitle: page.seoTitle ?? merged.seoTitle,
    seoDescription: page.seoDescription ?? merged.seoDescription,
  };
}

export async function getPublishedBrokerDashboardCmsConfig(): Promise<{
  config: BrokerDashboardConfigPayload;
  faqs: Array<{ question: string; answer: string }>;
  seoTitle?: string | null;
  seoDescription?: string | null;
}> {
  const page = await getCachedPublishedCmsPage("broker-dashboard");
  if (!page) {
    return {
      config: DEFAULT_BROKER_DASHBOARD_CMS_CONFIG,
      faqs: [],
      seoTitle: DEFAULT_BROKER_DASHBOARD_CMS_CONFIG.seoTitle,
      seoDescription: DEFAULT_BROKER_DASHBOARD_CMS_CONFIG.seoDescription,
    };
  }

  const configSection = page.sections.find(
    (s): s is Extract<CmsPageInput["sections"][number], { type: "BROKER_DASHBOARD_CONFIG" }> =>
      s.type === "BROKER_DASHBOARD_CONFIG" && s.isEnabled
  );
  const faqItems = page.sections
    .filter(
      (s): s is Extract<CmsPageInput["sections"][number], { type: "FAQ" }> =>
        s.type === "FAQ" && s.isEnabled
    )
    .flatMap((section) => section.payload.items);

  const raw = configSection?.payload;
  const merged: BrokerDashboardConfigPayload = raw
    ? {
      ...DEFAULT_BROKER_DASHBOARD_CMS_CONFIG,
      ...raw,
    }
    : DEFAULT_BROKER_DASHBOARD_CMS_CONFIG;

  return {
    config: merged,
    faqs: faqItems,
    seoTitle: page.seoTitle ?? merged.seoTitle,
    seoDescription: page.seoDescription ?? merged.seoDescription,
  };
}

export async function getPublishedOwnerDashboardCmsConfig(): Promise<{
  config: OwnerDashboardConfigPayload;
  faqs: Array<{ question: string; answer: string }>;
  seoTitle?: string | null;
  seoDescription?: string | null;
}> {
  const page = await getCachedPublishedCmsPage("owner-dashboard");
  if (!page) {
    return {
      config: DEFAULT_OWNER_DASHBOARD_CMS_CONFIG,
      faqs: [],
      seoTitle: DEFAULT_OWNER_DASHBOARD_CMS_CONFIG.seoTitle,
      seoDescription: DEFAULT_OWNER_DASHBOARD_CMS_CONFIG.seoDescription,
    };
  }

  const configSection = page.sections.find(
    (s): s is Extract<CmsPageInput["sections"][number], { type: "OWNER_DASHBOARD_CONFIG" }> =>
      s.type === "OWNER_DASHBOARD_CONFIG" && s.isEnabled
  );
  const faqItems = page.sections
    .filter(
      (s): s is Extract<CmsPageInput["sections"][number], { type: "FAQ" }> =>
        s.type === "FAQ" && s.isEnabled
    )
    .flatMap((section) => section.payload.items);

  const raw = configSection?.payload;
  const merged: OwnerDashboardConfigPayload = raw
    ? {
      ...DEFAULT_OWNER_DASHBOARD_CMS_CONFIG,
      ...raw,
    }
    : DEFAULT_OWNER_DASHBOARD_CMS_CONFIG;

  return {
    config: merged,
    faqs: faqItems,
    seoTitle: page.seoTitle ?? merged.seoTitle,
    seoDescription: page.seoDescription ?? merged.seoDescription,
  };
}

export async function getPublishedContactAdvertiserCmsConfig(): Promise<{
  config: ContactAdvertiserConfigPayload;
  faqs: Array<{ question: string; answer: string }>;
  seoTitle?: string | null;
  seoDescription?: string | null;
}> {
  const page = await getCachedPublishedCmsPage("contact-advertiser");
  if (!page) {
    return {
      config: DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG,
      faqs: [],
      seoTitle: DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG.seoTitle,
      seoDescription: DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG.seoDescription,
    };
  }

  const configSection = page.sections.find(
    (s): s is Extract<CmsPageInput["sections"][number], { type: "CONTACT_ADVERTISER_CONFIG" }> =>
      s.type === "CONTACT_ADVERTISER_CONFIG" && s.isEnabled
  );
  const faqItems = page.sections
    .filter(
      (s): s is Extract<CmsPageInput["sections"][number], { type: "FAQ" }> =>
        s.type === "FAQ" && s.isEnabled
    )
    .flatMap((section) => section.payload.items);

  const raw = configSection?.payload;
  const merged: ContactAdvertiserConfigPayload = raw
    ? { ...DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG, ...raw }
    : DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG;

  return {
    config: merged,
    faqs: faqItems,
    seoTitle: page.seoTitle ?? merged.seoTitle,
    seoDescription: page.seoDescription ?? merged.seoDescription,
  };
}

export async function getPublishedCrmPortalsCmsConfig(): Promise<{
  config: CrmPortalsConfigPayload;
  faqs: Array<{ question: string; answer: string }>;
  seoTitle?: string | null;
  seoDescription?: string | null;
}> {
  const page = await getCachedPublishedCmsPage("crm-portals");
  if (!page) {
    return {
      config: DEFAULT_CRM_PORTALS_CMS_CONFIG,
      faqs: [],
      seoTitle: DEFAULT_CRM_PORTALS_CMS_CONFIG.seoTitle,
      seoDescription: DEFAULT_CRM_PORTALS_CMS_CONFIG.seoDescription,
    };
  }

  const configSection = page.sections.find(
    (s): s is Extract<CmsPageInput["sections"][number], { type: "CRM_PORTALS_CONFIG" }> =>
      s.type === "CRM_PORTALS_CONFIG" && s.isEnabled
  );
  const faqItems = page.sections
    .filter(
      (s): s is Extract<CmsPageInput["sections"][number], { type: "FAQ" }> =>
        s.type === "FAQ" && s.isEnabled
    )
    .flatMap((section) => section.payload.items);

  const raw = configSection?.payload;
  const merged: CrmPortalsConfigPayload = raw
    ? { ...DEFAULT_CRM_PORTALS_CMS_CONFIG, ...raw }
    : DEFAULT_CRM_PORTALS_CMS_CONFIG;

  return {
    config: merged,
    faqs: faqItems,
    seoTitle: page.seoTitle ?? merged.seoTitle,
    seoDescription: page.seoDescription ?? merged.seoDescription,
  };
}
