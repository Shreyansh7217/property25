import type { Prisma } from "@/lib/db/types";
import { hasPermission } from "@/lib/auth/rbac";
import { AuthorizationError, assertPermission, type AuthorizationActor } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { syncEntityMediaReferences } from "@/modules/media/reference-service";
import {
  CmsConflictError,
  CmsNotFoundError,
  CmsValidationError,
  getPublishedCmsPage,
} from "@/modules/cms/service";
import {
  SEED_CMS_REDIRECTS,
  SEED_CONTENT_CATEGORIES,
  SEED_CONTENT_TAGS,
  SEED_CORPORATE_AND_POLICY_CMS_PAGES,
  SEED_EDITORIAL_ARTICLES,
  SEED_FAQ_CATEGORIES,
  SEED_FAQ_ITEMS,
} from "@/modules/website/seed-data";
import type { CmsPageInput } from "@/validations/cms";
import {
  cmsRedirectInputSchema,
  contentCategoryInputSchema,
  contentTagInputSchema,
  editorialArticleInputSchema,
  editorialListQuerySchema,
  faqCategoryInputSchema,
  faqItemInputSchema,
  type EditorialBlockInput,
  type EditorialContentTypeValue,
} from "@/validations/website-content";

function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

function requireCmsEditor(actor: AuthorizationActor | null): AuthorizationActor {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, "admin:manage_cms_content");
  return actor;
}

/**
 * Loads a published CMS page from PostgreSQL, or preview draft when requested by an authorized CMS editor.
 * If the database has no record yet for a known corporate/landing/legal slug, returns the canonical seed definition.
 * If the database record exists and is UNPUBLISHED or ARCHIVED (without preview), returns null.
 */
export async function getPublishedOrSeededCmsPage(
  slug: string,
  options?: { allowPreview?: boolean; actor?: AuthorizationActor | null }
): Promise<(CmsPageInput & { status?: string; updatedAt?: string; isPreview?: boolean }) | null> {
  const canPreview =
    Boolean(options?.allowPreview) &&
    Boolean(options?.actor?.isAuthenticated) &&
    hasPermission(options!.actor!, "admin:manage_cms_content");

  if (isDatabaseConfigured()) {
    try {
      const dbRow = await prisma.cmsPage.findFirst({
        where: { OR: [{ slug }, { publishedSlug: slug }] },
        include: { sections: { orderBy: { sortOrder: "asc" } } },
      });

      if (dbRow) {
        if (canPreview) {
          return {
            slug: dbRow.slug,
            title: dbRow.title,
            summary: dbRow.summary,
            seoTitle: dbRow.seoTitle,
            seoDescription: dbRow.seoDescription,
            canonicalUrl: dbRow.canonicalUrl,
            noIndex: dbRow.noIndex,
            sections: dbRow.sections.map((s) => ({
              key: s.key,
              type: s.type,
              heading: s.heading,
              sortOrder: s.sortOrder,
              isEnabled: s.isEnabled,
              assetId: s.assetId,
              payload: s.payload,
            })) as CmsPageInput["sections"],
            status: dbRow.status,
            updatedAt: dbRow.updatedAt.toISOString(),
            isPreview: true,
          };
        }

        if (dbRow.status !== "PUBLISHED") {
          return null;
        }

        const published = await getPublishedCmsPage(slug);
        if (published) {
          return {
            ...published,
            status: "PUBLISHED",
            updatedAt: dbRow.updatedAt.toISOString(),
            isPreview: false,
          };
        }
      }
    } catch {
      // Fallback to seed definition below when DB is unreachable
    }
  }

  const seeded = SEED_CORPORATE_AND_POLICY_CMS_PAGES.find((p) => p.slug === slug);
  if (!seeded) return null;
  return {
    ...seeded,
    status: "PUBLISHED",
    updatedAt: "2026-11-18T00:00:00.000Z",
    isPreview: false,
  };
}

// ============================================================================
// REDIRECTS
// ============================================================================

export async function resolveCmsRedirect(
  sourcePath: string
): Promise<{ destinationPath: string; statusCode: number } | null> {
  const normalized = sourcePath.trim().toLowerCase();
  if (!normalized.startsWith("/")) return null;

  if (isDatabaseConfigured()) {
    try {
      const firstHop = await prisma.cmsRedirect.findFirst({
        where: { sourcePath: normalized, isActive: true },
      });
      if (firstHop) {
        const secondHop = await prisma.cmsRedirect.findFirst({
          where: { sourcePath: firstHop.destinationPath, isActive: true },
        });
        if (secondHop && secondHop.destinationPath !== normalized) {
          return { destinationPath: secondHop.destinationPath, statusCode: firstHop.statusCode };
        }
        return { destinationPath: firstHop.destinationPath, statusCode: firstHop.statusCode };
      }
    } catch {
      // Fallback to seed redirects
    }
  }

  const fallback = SEED_CMS_REDIRECTS.find((r) => r.sourcePath === normalized);
  return fallback
    ? { destinationPath: fallback.destinationPath, statusCode: fallback.statusCode }
    : null;
}

export async function listAdminCmsRedirects(actor: AuthorizationActor | null) {
  requireCmsEditor(actor);
  if (!isDatabaseConfigured()) {
    return SEED_CMS_REDIRECTS.map((r, idx) => ({
      id: `seed_red_${idx}`,
      ...r,
      isActive: true,
      createdAt: "2026-11-18T00:00:00.000Z",
    }));
  }

  const rows = await prisma.cmsRedirect.findMany({
    orderBy: [{ createdAt: "desc" }],
  });
  return rows.map((r) => ({
    id: r.id,
    sourcePath: r.sourcePath,
    destinationPath: r.destinationPath,
    statusCode: r.statusCode,
    isActive: r.isActive,
    reason: r.reason,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function upsertAdminCmsRedirect(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  const admin = requireCmsEditor(actor);
  const input = cmsRedirectInputSchema.parse(rawInput);

  if (!isDatabaseConfigured()) {
    throw new CmsValidationError("Database connection is required to persist redirects.");
  }

  // Prevent 2-hop redirect cycle
  const targetRedirect = await prisma.cmsRedirect.findUnique({
    where: { sourcePath: input.destinationPath },
  });
  if (targetRedirect && targetRedirect.destinationPath === input.sourcePath) {
    throw new CmsValidationError(
      `Redirect cycle detected: "${input.destinationPath}" already redirects back to "${input.sourcePath}".`
    );
  }

  const saved = await prisma.$transaction(async (tx) => {
    const row = await tx.cmsRedirect.upsert({
      where: { sourcePath: input.sourcePath },
      create: {
        sourcePath: input.sourcePath,
        destinationPath: input.destinationPath,
        statusCode: input.statusCode,
        isActive: input.isActive,
        reason: input.reason ?? null,
        createdById: admin.userId,
      },
      update: {
        destinationPath: input.destinationPath,
        statusCode: input.statusCode,
        isActive: input.isActive,
        reason: input.reason ?? null,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: admin.userId,
        action: "cms.redirect.upserted",
        entityType: "CmsRedirect",
        entityId: row.id,
        nextState: toJson(input),
      },
    });
    return row;
  });

  return {
    id: saved.id,
    sourcePath: saved.sourcePath,
    destinationPath: saved.destinationPath,
    statusCode: saved.statusCode,
    isActive: saved.isActive,
    reason: saved.reason,
  };
}

export async function deleteAdminCmsRedirect(actor: AuthorizationActor | null, id: string) {
  const admin = requireCmsEditor(actor);
  if (!isDatabaseConfigured()) {
    throw new CmsValidationError("Database connection required.");
  }
  await prisma.cmsRedirect.delete({ where: { id } });
  await prisma.auditLog.create({
    data: {
      actorId: admin.userId,
      action: "cms.redirect.deleted",
      entityType: "CmsRedirect",
      entityId: id,
    },
  });
  return { deleted: true };
}

// ============================================================================
// EDITORIAL CONTENT (BLOG, GUIDES, HELP CENTER)
// ============================================================================

export interface PublicEditorialArticleSummary {
  id: string;
  contentType: EditorialContentTypeValue;
  slug: string;
  title: string;
  excerpt: string;
  summary: string | null;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  readingTimeMinutes: number;
  category: { id: string; name: string; slug: string; icon: string | null };
  tags: Array<{ id: string; name: string; slug: string }>;
  authorName: string | null;
  authorRole: string | null;
  isFeatured: boolean;
  isDemoContent: boolean;
  publishedAt: string;
  updatedAt: string;
}

export interface PublicEditorialArticleDetail extends PublicEditorialArticleSummary {
  structuredBlocks: EditorialBlockInput[];
  helpfulCount: number;
  notHelpfulCount: number;
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalUrl: string | null;
  ogImageUrl: string | null;
  noIndex: boolean;
  status: string;
  version: number;
  isPreview?: boolean;
  relatedArticles: PublicEditorialArticleSummary[];
}

function buildFallbackSeedSummaries(
  contentType?: EditorialContentTypeValue
): PublicEditorialArticleSummary[] {
  return SEED_EDITORIAL_ARTICLES.filter((a) => !contentType || a.contentType === contentType).map(
    (a, idx) => {
      const cat =
        SEED_CONTENT_CATEGORIES.find(
          (c) => c.contentType === a.contentType && c.slug === a.categorySlug
        ) ?? SEED_CONTENT_CATEGORIES[0]!;
      return {
        id: `seed_art_${idx}`,
        contentType: a.contentType,
        slug: a.slug,
        title: a.title,
        excerpt: a.excerpt,
        summary: a.summary,
        coverImageUrl: a.coverImageUrl,
        coverImageAlt: a.coverImageAlt,
        readingTimeMinutes: a.readingTimeMinutes,
        category: {
          id: `seed_cat_${cat.slug}`,
          name: cat.name,
          slug: cat.slug,
          icon: cat.icon,
        },
        tags: a.tagSlugs.map((tSlug) => {
          const t = SEED_CONTENT_TAGS.find((x) => x.slug === tSlug);
          return { id: `seed_tag_${tSlug}`, name: t?.name ?? tSlug, slug: tSlug };
        }),
        authorName: a.authorName,
        authorRole: a.authorRole,
        isFeatured: a.isFeatured,
        isDemoContent: a.isDemoContent,
        publishedAt: a.publishedAt,
        updatedAt: a.publishedAt,
      };
    }
  );
}

export async function listPublicEditorialCategories(contentType: EditorialContentTypeValue) {
  if (isDatabaseConfigured()) {
    try {
      const rows = await prisma.contentCategory.findMany({
        where: { contentType, isVisible: true },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
        include: {
          _count: {
            select: { articles: { where: { status: "PUBLISHED" } } },
          },
        },
      });
      if (rows.length > 0) {
        return rows.map((r) => ({
          id: r.id,
          name: r.name,
          slug: r.slug,
          description: r.description ?? "",
          icon: r.icon,
          articleCount: r._count.articles,
        }));
      }
    } catch {
      // Fallback below
    }
  }

  return SEED_CONTENT_CATEGORIES.filter((c) => c.contentType === contentType).map((c, idx) => ({
    id: `seed_cat_${idx}`,
    name: c.name,
    slug: c.slug,
    description: c.description,
    icon: c.icon,
    articleCount: SEED_EDITORIAL_ARTICLES.filter(
      (a) => a.contentType === contentType && a.categorySlug === c.slug
    ).length,
  }));
}

export async function listPublicEditorialArticles(rawQuery?: unknown) {
  const query = editorialListQuerySchema.parse(rawQuery ?? {});

  if (isDatabaseConfigured()) {
    try {
      const totalInDb = await prisma.editorialArticle.count({
        where: query.contentType ? { contentType: query.contentType } : undefined,
      });

      if (totalInDb > 0) {
        const where: Prisma.EditorialArticleWhereInput = {
          status: "PUBLISHED",
          ...(query.contentType ? { contentType: query.contentType } : {}),
          ...(query.featuredOnly ? { isFeatured: true } : {}),
          ...(query.categorySlug ? { category: { slug: query.categorySlug } } : {}),
          ...(query.tagSlug ? { tags: { some: { tag: { slug: query.tagSlug } } } } : {}),
          ...(query.q?.trim()
            ? {
                OR: [
                  { title: { contains: query.q.trim(), mode: "insensitive" } },
                  { excerpt: { contains: query.q.trim(), mode: "insensitive" } },
                  { summary: { contains: query.q.trim(), mode: "insensitive" } },
                ],
              }
            : {}),
        };

        const skip = (query.page - 1) * query.pageSize;
        const [rows, totalCount] = await Promise.all([
          prisma.editorialArticle.findMany({
            where,
            orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
            skip,
            take: query.pageSize,
            include: {
              category: true,
              tags: { include: { tag: true } },
            },
          }),
          prisma.editorialArticle.count({ where }),
        ]);

        return {
          items: rows.map((r) => ({
            id: r.id,
            contentType: r.contentType as EditorialContentTypeValue,
            slug: r.slug,
            title: r.title,
            excerpt: r.excerpt,
            summary: r.summary,
            coverImageUrl: r.coverImageUrl,
            coverImageAlt: r.coverImageAlt,
            readingTimeMinutes: r.readingTimeMinutes,
            category: {
              id: r.category.id,
              name: r.category.name,
              slug: r.category.slug,
              icon: r.category.icon,
            },
            tags: r.tags.map((t) => ({ id: t.tag.id, name: t.tag.name, slug: t.tag.slug })),
            authorName: r.authorName,
            authorRole: r.authorRole,
            isFeatured: r.isFeatured,
            isDemoContent: r.isDemoContent,
            publishedAt: (r.publishedAt ?? r.createdAt).toISOString(),
            updatedAt: r.updatedAt.toISOString(),
          })),
          totalCount,
          page: query.page,
          pageSize: query.pageSize,
          totalPages: Math.ceil(totalCount / query.pageSize),
        };
      }
    } catch {
      // Fallback to seed articles when DB is offline
    }
  }

  let items = buildFallbackSeedSummaries(query.contentType);
  if (query.categorySlug) {
    items = items.filter((i) => i.category.slug === query.categorySlug);
  }
  if (query.tagSlug) {
    items = items.filter((i) => i.tags.some((t) => t.slug === query.tagSlug));
  }
  if (query.featuredOnly) {
    items = items.filter((i) => i.isFeatured);
  }
  if (query.q?.trim()) {
    const qLower = query.q.trim().toLowerCase();
    items = items.filter(
      (i) =>
        i.title.toLowerCase().includes(qLower) ||
        i.excerpt.toLowerCase().includes(qLower) ||
        (i.summary ?? "").toLowerCase().includes(qLower)
    );
  }

  const totalCount = items.length;
  const start = (query.page - 1) * query.pageSize;
  return {
    items: items.slice(start, start + query.pageSize),
    totalCount,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.ceil(totalCount / query.pageSize),
  };
}

export async function getPublicEditorialArticleBySlug(
  contentType: EditorialContentTypeValue,
  slug: string,
  options?: { allowPreview?: boolean; actor?: AuthorizationActor | null }
): Promise<PublicEditorialArticleDetail | null> {
  const canPreview =
    Boolean(options?.allowPreview) &&
    Boolean(options?.actor?.isAuthenticated) &&
    hasPermission(options!.actor!, "admin:manage_cms_content");

  if (isDatabaseConfigured()) {
    try {
      const row = await prisma.editorialArticle.findFirst({
        where: {
          slug,
          contentType,
          ...(canPreview ? {} : { status: "PUBLISHED" }),
        },
        include: {
          category: true,
          tags: { include: { tag: true } },
        },
      });

      if (row) {
        const relatedRows = await prisma.editorialArticle.findMany({
          where: {
            contentType,
            status: "PUBLISHED",
            id: { not: row.id },
            categoryId: row.categoryId,
          },
          orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
          take: 3,
          include: {
            category: true,
            tags: { include: { tag: true } },
          },
        });

        return {
          id: row.id,
          contentType: row.contentType as EditorialContentTypeValue,
          slug: row.slug,
          title: row.title,
          excerpt: row.excerpt,
          summary: row.summary,
          structuredBlocks: (row.structuredBlocks as unknown as EditorialBlockInput[]) ?? [],
          coverImageUrl: row.coverImageUrl,
          coverImageAlt: row.coverImageAlt,
          readingTimeMinutes: row.readingTimeMinutes,
          category: {
            id: row.category.id,
            name: row.category.name,
            slug: row.category.slug,
            icon: row.category.icon,
          },
          tags: row.tags.map((t) => ({ id: t.tag.id, name: t.tag.name, slug: t.tag.slug })),
          authorName: row.authorName,
          authorRole: row.authorRole,
          isFeatured: row.isFeatured,
          isDemoContent: row.isDemoContent,
          helpfulCount: row.helpfulCount,
          notHelpfulCount: row.notHelpfulCount,
          seoTitle: row.seoTitle,
          seoDescription: row.seoDescription,
          canonicalUrl: row.canonicalUrl,
          ogImageUrl: row.ogImageUrl,
          noIndex: row.noIndex,
          status: row.status,
          version: row.version,
          isPreview: row.status !== "PUBLISHED",
          publishedAt: (row.publishedAt ?? row.createdAt).toISOString(),
          updatedAt: row.updatedAt.toISOString(),
          relatedArticles: relatedRows.map((r) => ({
            id: r.id,
            contentType: r.contentType as EditorialContentTypeValue,
            slug: r.slug,
            title: r.title,
            excerpt: r.excerpt,
            summary: r.summary,
            coverImageUrl: r.coverImageUrl,
            coverImageAlt: r.coverImageAlt,
            readingTimeMinutes: r.readingTimeMinutes,
            category: {
              id: r.category.id,
              name: r.category.name,
              slug: r.category.slug,
              icon: r.category.icon,
            },
            tags: r.tags.map((t) => ({ id: t.tag.id, name: t.tag.name, slug: t.tag.slug })),
            authorName: r.authorName,
            authorRole: r.authorRole,
            isFeatured: r.isFeatured,
            isDemoContent: r.isDemoContent,
            publishedAt: (r.publishedAt ?? r.createdAt).toISOString(),
            updatedAt: r.updatedAt.toISOString(),
          })),
        };
      }

      // If row exists in DB as DRAFT/ARCHIVED and caller cannot preview, return null (do NOT leak seed)
      const existsInDb = await prisma.editorialArticle.findUnique({
        where: { slug },
        select: { id: true },
      });
      if (existsInDb) return null;
    } catch {
      // Fallback below
    }
  }

  const seed = SEED_EDITORIAL_ARTICLES.find(
    (a) => a.contentType === contentType && a.slug === slug
  );
  if (!seed) return null;

  const summaries = buildFallbackSeedSummaries(contentType);
  const currentSummary = summaries.find((s) => s.slug === slug)!;
  const related = summaries
    .filter((s) => s.slug !== slug && s.category.slug === seed.categorySlug)
    .slice(0, 3);

  return {
    ...currentSummary,
    structuredBlocks: seed.structuredBlocks,
    helpfulCount: 12,
    notHelpfulCount: 1,
    seoTitle: `${seed.title} | property25`,
    seoDescription: seed.excerpt,
    canonicalUrl: null,
    ogImageUrl: seed.coverImageUrl,
    noIndex: false,
    status: "PUBLISHED",
    version: 1,
    isPreview: false,
    relatedArticles: related,
  };
}

export async function recordHelpArticleFeedback(slug: string, helpful: boolean) {
  if (!isDatabaseConfigured()) {
    return { recorded: true, helpful };
  }
  const article = await prisma.editorialArticle.findUnique({ where: { slug } });
  if (!article) {
    throw new CmsNotFoundError("Article was not found.");
  }
  const updated = await prisma.editorialArticle.update({
    where: { id: article.id },
    data: helpful
      ? { helpfulCount: { increment: 1 } }
      : { notHelpfulCount: { increment: 1 } },
    select: { helpfulCount: true, notHelpfulCount: true },
  });
  return { recorded: true, ...updated };
}

// ============================================================================
// ADMIN EDITORIAL MANAGEMENT
// ============================================================================

export async function listAdminEditorialArticles(
  actor: AuthorizationActor | null,
  rawQuery?: unknown
) {
  requireCmsEditor(actor);
  const query = editorialListQuerySchema.parse(rawQuery ?? {});

  if (!isDatabaseConfigured()) {
    return {
      items: [],
      categories: [],
      tags: [],
      totalCount: 0,
      page: 1,
      pageSize: 20,
    };
  }

  const where: Prisma.EditorialArticleWhereInput = {
    ...(query.contentType ? { contentType: query.contentType } : {}),
    ...(query.status !== "ALL" ? { status: query.status } : {}),
    ...(query.categorySlug ? { category: { slug: query.categorySlug } } : {}),
    ...(query.q?.trim()
      ? {
          OR: [
            { title: { contains: query.q.trim(), mode: "insensitive" } },
            { slug: { contains: query.q.trim(), mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const skip = (query.page - 1) * query.pageSize;
  const [rows, totalCount, categories, tags] = await Promise.all([
    prisma.editorialArticle.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }],
      skip,
      take: query.pageSize,
      include: {
        category: true,
        tags: { include: { tag: true } },
      },
    }),
    prisma.editorialArticle.count({ where }),
    prisma.contentCategory.findMany({
      orderBy: [{ contentType: "asc" }, { displayOrder: "asc" }],
    }),
    prisma.contentTag.findMany({
      orderBy: [{ name: "asc" }],
    }),
  ]);

  return {
    items: rows.map((r) => ({
      id: r.id,
      contentType: r.contentType,
      slug: r.slug,
      title: r.title,
      excerpt: r.excerpt,
      status: r.status,
      isFeatured: r.isFeatured,
      isDemoContent: r.isDemoContent,
      readingTimeMinutes: r.readingTimeMinutes,
      categoryId: r.categoryId,
      categoryName: r.category.name,
      categorySlug: r.category.slug,
      coverImageUrl: r.coverImageUrl,
      version: r.version,
      publishedAt: r.publishedAt?.toISOString() ?? null,
      updatedAt: r.updatedAt.toISOString(),
    })),
    categories: categories.map((c) => ({
      id: c.id,
      contentType: c.contentType,
      name: c.name,
      slug: c.slug,
      description: c.description,
      displayOrder: c.displayOrder,
      isVisible: c.isVisible,
    })),
    tags: tags.map((t) => ({ id: t.id, name: t.name, slug: t.slug })),
    totalCount,
    page: query.page,
    pageSize: query.pageSize,
  };
}

export async function getAdminEditorialArticleById(actor: AuthorizationActor | null, id: string) {
  requireCmsEditor(actor);
  if (!isDatabaseConfigured()) throw new CmsNotFoundError();

  const row = await prisma.editorialArticle.findUnique({
    where: { id },
    include: {
      category: true,
      tags: { include: { tag: true } },
      revisions: { orderBy: { revisionNumber: "desc" }, take: 15 },
    },
  });
  if (!row) throw new CmsNotFoundError("Editorial article not found.");

  return {
    id: row.id,
    contentType: row.contentType as EditorialContentTypeValue,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    summary: row.summary,
    structuredBlocks: (row.structuredBlocks as unknown as EditorialBlockInput[]) ?? [],
    coverImageUrl: row.coverImageUrl,
    coverImageAlt: row.coverImageAlt,
    coverAssetId: row.coverAssetId,
    readingTimeMinutes: row.readingTimeMinutes,
    categoryId: row.categoryId,
    tagIds: row.tags.map((t) => t.tagId),
    authorName: row.authorName,
    authorRole: row.authorRole,
    status: row.status,
    isFeatured: row.isFeatured,
    isDemoContent: row.isDemoContent,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    canonicalUrl: row.canonicalUrl,
    ogImageUrl: row.ogImageUrl,
    noIndex: row.noIndex,
    version: row.version,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    updatedAt: row.updatedAt.toISOString(),
    revisions: row.revisions.map((rev) => ({
      id: rev.id,
      revisionNumber: rev.revisionNumber,
      event: rev.event,
      createdAt: rev.createdAt.toISOString(),
    })),
  };
}

export async function createAdminEditorialArticle(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  const admin = requireCmsEditor(actor);
  const input = editorialArticleInputSchema.parse(rawInput);

  if (!isDatabaseConfigured()) {
    throw new CmsValidationError("Database connection is required.");
  }

  const existing = await prisma.editorialArticle.findUnique({ where: { slug: input.slug } });
  if (existing) {
    throw new CmsConflictError(`An article with slug "${input.slug}" already exists.`);
  }

  const category = await prisma.contentCategory.findUnique({ where: { id: input.categoryId } });
  if (!category || category.contentType !== input.contentType) {
    throw new CmsValidationError("Selected category does not match the article content type.");
  }

  const now = new Date();
  const created = await prisma.$transaction(async (tx) => {
    const snapshot = toJson(input);
    const article = await tx.editorialArticle.create({
      data: {
        contentType: input.contentType,
        slug: input.slug,
        title: input.title,
        excerpt: input.excerpt,
        summary: input.summary ?? null,
        structuredBlocks: toJson(input.structuredBlocks),
        coverImageUrl: input.coverImageUrl ?? null,
        coverImageAlt: input.coverImageAlt ?? null,
        coverAssetId: input.coverAssetId ?? null,
        readingTimeMinutes: input.readingTimeMinutes,
        categoryId: input.categoryId,
        authorName: input.authorName ?? "property25 Editorial Desk",
        authorRole: input.authorRole ?? "Editorial Team",
        authorId: admin.userId,
        status: input.status,
        isFeatured: input.isFeatured,
        isDemoContent: input.isDemoContent,
        seoTitle: input.seoTitle ?? null,
        seoDescription: input.seoDescription ?? null,
        canonicalUrl: input.canonicalUrl ?? null,
        ogImageUrl: input.ogImageUrl ?? null,
        noIndex: input.noIndex,
        version: 1,
        publishedAt: input.status === "PUBLISHED" ? now : null,
        tags:
          input.tagIds.length > 0
            ? { create: input.tagIds.map((tagId) => ({ tagId })) }
            : undefined,
        revisions: {
          create: {
            revisionNumber: 1,
            event: input.status === "PUBLISHED" ? "CREATED_AND_PUBLISHED" : "DRAFT_CREATED",
            snapshot,
            createdById: admin.userId,
          },
        },
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: admin.userId,
        action: "cms.editorial.created",
        entityType: "EditorialArticle",
        entityId: article.id,
        nextState: snapshot,
      },
    });

    const prefix =
      article.contentType === "GUIDE" ? "/guides" : article.contentType === "HELP" ? "/help" : "/blog";
    await syncEntityMediaReferences(
      tx,
      "EDITORIAL_ARTICLE_COVER",
      article.id,
      article.coverAssetId
        ? [
            {
              assetId: article.coverAssetId,
              fieldKey: "cover",
              label: `${article.contentType}: ${article.title}`,
              href: `${prefix}/${article.slug}`,
              isPublished: article.status === "PUBLISHED",
            },
          ]
        : []
    );

    return article;
  });

  return { id: created.id, slug: created.slug, status: created.status, version: created.version };
}

export async function updateAdminEditorialArticle(
  actor: AuthorizationActor | null,
  id: string,
  rawInput: unknown
) {
  const admin = requireCmsEditor(actor);
  const input = editorialArticleInputSchema.parse(rawInput);

  if (!isDatabaseConfigured()) {
    throw new CmsValidationError("Database connection is required.");
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.editorialArticle.findUnique({ where: { id } });
    if (!existing) throw new CmsNotFoundError("Article was not found.");

    if (input.expectedVersion !== undefined && existing.version !== input.expectedVersion) {
      throw new CmsConflictError("Article was modified in another session. Reload before saving.");
    }

    if (input.slug !== existing.slug) {
      const slugConflict = await tx.editorialArticle.findUnique({ where: { slug: input.slug } });
      if (slugConflict && slugConflict.id !== id) {
        throw new CmsConflictError(`Slug "${input.slug}" is already in use.`);
      }
      if (existing.status === "PUBLISHED") {
        // Automatically record safe redirect from old editorial path
        const prefix =
          existing.contentType === "BLOG"
            ? "/blog"
            : existing.contentType === "GUIDE"
              ? "/guides"
              : "/help";
        await tx.cmsRedirect.upsert({
          where: { sourcePath: `${prefix}/${existing.slug}` },
          create: {
            sourcePath: `${prefix}/${existing.slug}`,
            destinationPath: `${prefix}/${input.slug}`,
            statusCode: 308,
            isActive: true,
            reason: "Editorial slug updated",
            createdById: admin.userId,
          },
          update: {
            destinationPath: `${prefix}/${input.slug}`,
            isActive: true,
          },
        });
      }
    }

    const nextVersion = existing.version + 1;
    const now = new Date();
    const snapshot = toJson(input);

    await tx.editorialArticleTag.deleteMany({ where: { articleId: id } });
    if (input.tagIds.length > 0) {
      await tx.editorialArticleTag.createMany({
        data: input.tagIds.map((tagId) => ({ articleId: id, tagId })),
      });
    }

    const updated = await tx.editorialArticle.update({
      where: { id },
      data: {
        slug: input.slug,
        title: input.title,
        excerpt: input.excerpt,
        summary: input.summary ?? null,
        structuredBlocks: toJson(input.structuredBlocks),
        coverImageUrl: input.coverImageUrl ?? null,
        coverImageAlt: input.coverImageAlt ?? null,
        coverAssetId: input.coverAssetId ?? null,
        readingTimeMinutes: input.readingTimeMinutes,
        categoryId: input.categoryId,
        authorName: input.authorName ?? existing.authorName,
        authorRole: input.authorRole ?? existing.authorRole,
        status: input.status,
        isFeatured: input.isFeatured,
        isDemoContent: input.isDemoContent,
        seoTitle: input.seoTitle ?? null,
        seoDescription: input.seoDescription ?? null,
        canonicalUrl: input.canonicalUrl ?? null,
        ogImageUrl: input.ogImageUrl ?? null,
        noIndex: input.noIndex,
        version: nextVersion,
        publishedAt:
          input.status === "PUBLISHED" ? (existing.publishedAt ?? now) : existing.publishedAt,
        revisions: {
          create: {
            revisionNumber: nextVersion,
            event:
              input.status === "PUBLISHED"
                ? "PUBLISHED"
                : input.status === "ARCHIVED"
                  ? "ARCHIVED"
                  : "DRAFT_SAVED",
            snapshot,
            createdById: admin.userId,
          },
        },
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: admin.userId,
        action: `cms.editorial.${input.status.toLowerCase()}`,
        entityType: "EditorialArticle",
        entityId: updated.id,
        nextState: snapshot,
      },
    });

    const prefix =
      updated.contentType === "GUIDE" ? "/guides" : updated.contentType === "HELP" ? "/help" : "/blog";
    await syncEntityMediaReferences(
      tx,
      "EDITORIAL_ARTICLE_COVER",
      updated.id,
      updated.coverAssetId
        ? [
            {
              assetId: updated.coverAssetId,
              fieldKey: "cover",
              label: `${updated.contentType}: ${updated.title}`,
              href: `${prefix}/${updated.slug}`,
              isPublished: updated.status === "PUBLISHED",
            },
          ]
        : []
    );

    return {
      id: updated.id,
      slug: updated.slug,
      status: updated.status,
      version: updated.version,
    };
  });
}

export async function createAdminContentCategory(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  const admin = requireCmsEditor(actor);
  const input = contentCategoryInputSchema.parse(rawInput);
  if (!isDatabaseConfigured()) throw new CmsValidationError("Database connection required.");

  const row = await prisma.contentCategory.upsert({
    where: {
      contentType_slug: { contentType: input.contentType, slug: input.slug },
    },
    create: {
      contentType: input.contentType,
      name: input.name,
      slug: input.slug,
      description: input.description ?? null,
      icon: input.icon ?? null,
      displayOrder: input.displayOrder,
      isVisible: input.isVisible,
    },
    update: {
      name: input.name,
      description: input.description ?? null,
      icon: input.icon ?? null,
      displayOrder: input.displayOrder,
      isVisible: input.isVisible,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.userId,
      action: "cms.category.upserted",
      entityType: "ContentCategory",
      entityId: row.id,
      nextState: toJson(input),
    },
  });

  return row;
}

export async function createAdminContentTag(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  const admin = requireCmsEditor(actor);
  const input = contentTagInputSchema.parse(rawInput);
  if (!isDatabaseConfigured()) throw new CmsValidationError("Database connection required.");

  const row = await prisma.contentTag.upsert({
    where: { slug: input.slug },
    create: { name: input.name, slug: input.slug },
    update: { name: input.name },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.userId,
      action: "cms.tag.upserted",
      entityType: "ContentTag",
      entityId: row.id,
      nextState: toJson(input),
    },
  });

  return row;
}

// ============================================================================
// SHARED FAQ SYSTEM
// ============================================================================

export async function getPublicFaqs(options?: {
  categorySlug?: string;
  pageScope?: string;
  q?: string;
  featuredOnly?: boolean;
}) {
  if (isDatabaseConfigured()) {
    try {
      const count = await prisma.faqItem.count();
      if (count > 0) {
        const categories = await prisma.faqCategory.findMany({
          where: { isVisible: true },
          orderBy: [{ displayOrder: "asc" }],
        });
        const items = await prisma.faqItem.findMany({
          where: {
            isPublished: true,
            ...(options?.categorySlug ? { category: { slug: options.categorySlug } } : {}),
            ...(options?.pageScope ? { pageScopes: { has: options.pageScope } } : {}),
            ...(options?.featuredOnly ? { isFeatured: true } : {}),
            ...(options?.q?.trim()
              ? {
                  OR: [
                    { question: { contains: options.q.trim(), mode: "insensitive" } },
                    { answer: { contains: options.q.trim(), mode: "insensitive" } },
                  ],
                }
              : {}),
          },
          orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
          include: { category: true },
        });

        return {
          categories: categories.map((c) => ({
            id: c.id,
            slug: c.slug,
            name: c.name,
            description: c.description ?? "",
          })),
          items: items.map((i) => ({
            id: i.id,
            categoryId: i.categoryId,
            categorySlug: i.category.slug,
            categoryName: i.category.name,
            question: i.question,
            answer: i.answer,
            isFeatured: i.isFeatured,
            pageScopes: i.pageScopes,
          })),
        };
      }
    } catch {
      // Fallback below
    }
  }

  let items = SEED_FAQ_ITEMS.map((item, idx) => {
    const cat =
      SEED_FAQ_CATEGORIES.find((c) => c.slug === item.categorySlug) ?? SEED_FAQ_CATEGORIES[0]!;
    return {
      id: `seed_faq_${idx}`,
      categoryId: `seed_fcat_${cat.slug}`,
      categorySlug: cat.slug,
      categoryName: cat.name,
      question: item.question,
      answer: item.answer,
      isFeatured: item.isFeatured,
      pageScopes: item.pageScopes,
    };
  });

  if (options?.categorySlug) {
    items = items.filter((i) => i.categorySlug === options.categorySlug);
  }
  if (options?.pageScope) {
    items = items.filter((i) => i.pageScopes.includes(options.pageScope!));
  }
  if (options?.featuredOnly) {
    items = items.filter((i) => i.isFeatured);
  }
  if (options?.q?.trim()) {
    const qLower = options.q.trim().toLowerCase();
    items = items.filter(
      (i) => i.question.toLowerCase().includes(qLower) || i.answer.toLowerCase().includes(qLower)
    );
  }

  return {
    categories: SEED_FAQ_CATEGORIES.map((c) => ({
      id: `seed_fcat_${c.slug}`,
      slug: c.slug,
      name: c.name,
      description: c.description,
    })),
    items,
  };
}

export async function listAdminFaqs(actor: AuthorizationActor | null) {
  requireCmsEditor(actor);
  if (!isDatabaseConfigured()) {
    return { categories: [], items: [] };
  }
  const [categories, items] = await Promise.all([
    prisma.faqCategory.findMany({ orderBy: [{ displayOrder: "asc" }] }),
    prisma.faqItem.findMany({
      orderBy: [{ category: { displayOrder: "asc" } }, { displayOrder: "asc" }],
      include: { category: true },
    }),
  ]);
  return {
    categories: categories.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description,
      displayOrder: c.displayOrder,
      isVisible: c.isVisible,
    })),
    items: items.map((i) => ({
      id: i.id,
      categoryId: i.categoryId,
      categoryName: i.category.name,
      question: i.question,
      answer: i.answer,
      displayOrder: i.displayOrder,
      isPublished: i.isPublished,
      isFeatured: i.isFeatured,
      pageScopes: i.pageScopes,
    })),
  };
}

export async function createAdminFaqCategory(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  const admin = requireCmsEditor(actor);
  const input = faqCategoryInputSchema.parse(rawInput);
  if (!isDatabaseConfigured()) throw new CmsValidationError("Database connection required.");

  const row = await prisma.faqCategory.upsert({
    where: { slug: input.slug },
    create: {
      slug: input.slug,
      name: input.name,
      description: input.description ?? null,
      displayOrder: input.displayOrder,
      isVisible: input.isVisible,
    },
    update: {
      name: input.name,
      description: input.description ?? null,
      displayOrder: input.displayOrder,
      isVisible: input.isVisible,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.userId,
      action: "cms.faq_category.upserted",
      entityType: "FaqCategory",
      entityId: row.id,
      nextState: toJson(input),
    },
  });
  return row;
}

export async function createAdminFaqItem(actor: AuthorizationActor | null, rawInput: unknown) {
  const admin = requireCmsEditor(actor);
  const input = faqItemInputSchema.parse(rawInput);
  if (!isDatabaseConfigured()) throw new CmsValidationError("Database connection required.");

  const row = await prisma.faqItem.create({
    data: {
      categoryId: input.categoryId,
      question: input.question,
      answer: input.answer,
      displayOrder: input.displayOrder,
      isPublished: input.isPublished,
      isFeatured: input.isFeatured,
      pageScopes: input.pageScopes,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.userId,
      action: "cms.faq_item.created",
      entityType: "FaqItem",
      entityId: row.id,
      nextState: toJson(input),
    },
  });
  return row;
}

export async function updateAdminFaqItem(
  actor: AuthorizationActor | null,
  id: string,
  rawInput: unknown
) {
  const admin = requireCmsEditor(actor);
  const input = faqItemInputSchema.parse(rawInput);
  if (!isDatabaseConfigured()) throw new CmsValidationError("Database connection required.");

  const row = await prisma.faqItem.update({
    where: { id },
    data: {
      categoryId: input.categoryId,
      question: input.question,
      answer: input.answer,
      displayOrder: input.displayOrder,
      isPublished: input.isPublished,
      isFeatured: input.isFeatured,
      pageScopes: input.pageScopes,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.userId,
      action: "cms.faq_item.updated",
      entityType: "FaqItem",
      entityId: row.id,
      nextState: toJson(input),
    },
  });
  return row;
}

export async function deleteAdminFaqItem(actor: AuthorizationActor | null, id: string) {
  const admin = requireCmsEditor(actor);
  if (!isDatabaseConfigured()) throw new CmsValidationError("Database connection required.");

  await prisma.faqItem.delete({ where: { id } });
  await prisma.auditLog.create({
    data: {
      actorId: admin.userId,
      action: "cms.faq_item.deleted",
      entityType: "FaqItem",
      entityId: id,
    },
  });
  return { deleted: true };
}
